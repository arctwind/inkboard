import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { boardIsEmpty, normalizeBoard, readId } from './board.js';
import { applyOps, diffBoards, newBoardId } from './ops.js';
import { createBoardState } from './state.js';
import { renderBoardPointer, renderBoardText } from './text.js';
import { rasterizeBoard } from './view.js';

const SERVICE = 'inkboard';
const REMOTE_MARKER = '@deepseek-ai/dsh-typert-protocol/remote-methods';
const BOARD_DIR = 'inkboard';
const NO_PROJECT = 'no-project';
const FILE_SLUG_LIMIT = 60;
const FILE_DIGEST_LENGTH = 8;
const CONTEXT_ORDER = 300;
const READ_TOOL = 'inkboard_read';
const VIEW_TOOL = 'inkboard_view';
const EDIT_TOOL = 'inkboard_edit';
const IMAGE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['attachmentId', 'mediaType', 'bytes', 'width', 'height'],
  properties: {
    attachmentId: { type: 'string' },
    mediaType: { type: 'string', enum: ['image/png'] },
    bytes: { type: 'integer' },
    width: { type: 'integer' },
    height: { type: 'integer' },
    name: { type: 'string' },
  },
};
const EDIT_OPS_SCHEMA = {
  type: 'array',
  minItems: 1,
  maxItems: 50,
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['op'],
    properties: {
      op: {
        type: 'string',
        enum: [
          'add_block', 'update_block', 'delete_block',
          'add_link', 'delete_link',
          'add_code', 'replace_code', 'delete_code',
          'add_stroke', 'delete_stroke',
        ],
      },
      id: { type: 'string' },
      kind: { type: 'string', enum: ['process', 'decision', 'note'] },
      x: { type: 'number' },
      y: { type: 'number' },
      w: { type: 'number' },
      text: { type: 'string' },
      from: { type: 'string' },
      to: { type: 'string' },
      blocks: { type: 'array', items: { type: 'object' } },
      points: { type: 'array', items: { type: 'number' } },
      width: { type: 'number' },
    },
  },
};

export const inject = ['systemPrompt', 'tools'];

export function apply(ctx) {
  const directory = boardDirectory(ctx);
  const state = createBoardState({
    read: readBoard,
    write: writeBoard,
  });
  ctx.effect(() => () => state.dispose(), 'inkboard: flush boards');

  ctx.effect(
    () =>
      ctx.systemPrompt.context({
        name: 'inkboard:board',
        order: CONTEXT_ORDER,
        interpolate: false,
        text: (context) => {
          const session = context.agent?.session;
          if (session === undefined || session.header.origin === 'subagent') return '';
          return renderBoardPointer(state.get(boardFile(directory, session)).board);
        },
      }),
    'inkboard: board context',
  );

  ctx.provide(SERVICE, createService(directory, state));
  registerReadTool(ctx, directory, state);
  registerViewTool(ctx, directory, state);
  registerEditTool(ctx, directory, state);
}

function boardDirectory(ctx) {
  const profile = ctx.get('profileContext')?.dir;
  return join(profile ?? join(homedir(), '.dsh'), BOARD_DIR);
}

function projectOf(session) {
  const cwd = session.header.cwd;
  return typeof cwd === 'string' && cwd !== '' ? cwd : NO_PROJECT;
}

function boardFile(directory, session) {
  const project = projectOf(session);
  const digest = createHash('sha256').update(project).digest('hex').slice(0, FILE_DIGEST_LENGTH);
  const slug = project.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(-FILE_SLUG_LIMIT);
  return join(directory, slug === '' ? `${digest}.json` : `${slug}-${digest}.json`);
}

function isBoardValue(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && Array.isArray(value.blocks);
}

function createService(directory, state) {
  const methods = {
    async load(session, signal) {
      signal?.throwIfAborted();
      const entry = state.get(boardFile(directory, session));
      return { board: entry.board, rev: entry.rev };
    },
    async save(session, base, board, signal) {
      signal?.throwIfAborted();
      const file = boardFile(directory, session);
      if (!isBoardValue(board) && isBoardValue(base)) {
        const applied = state.apply(file, () => normalizeBoard(base));
        return { board: applied.board, rev: applied.rev };
      }
      const next = normalizeBoard(board);
      if (base === null || base === undefined || base === '') {
        const applied = state.apply(file, () => next);
        return { board: applied.board, rev: applied.rev };
      }
      const previous = normalizeBoard(JSON.parse(base));
      const merged = applyOps(state.get(file).board, diffBoards(previous, next)).board;
      const applied = state.apply(file, () => merged);
      return { board: applied.board, rev: applied.rev };
    },
  };
  Object.defineProperty(methods, REMOTE_MARKER, {
    value: Object.freeze({
      version: 1,
      methods: Object.freeze([
        Object.freeze({ method: 'load', invocation: Object.freeze({ kind: 'direct' }) }),
        Object.freeze({ method: 'save', invocation: Object.freeze({ kind: 'direct' }) }),
      ]),
    }),
  });
  const service = Object.create(methods);
  Object.defineProperty(service, 'typertRemote', {
    enumerable: true,
    value: Object.freeze({ service, serviceKey: SERVICE, namespace: SERVICE }),
  });
  return service;
}

function sessionOf(exec, tool) {
  const session = exec.agent?.session;
  if (session === undefined) throw new Error(`${tool} requires an agent session`);
  return session;
}

function registerReadTool(ctx, directory, state) {
  ctx.tools.register({
    name: READ_TOOL,
    description: 'Read the user\'s thinking board in the right sidebar as text: flowchart and mind-map blocks '
      + 'with their links (YAML), and pseudocode blocks. The board carries the user\'s own plan and intent. '
      + 'Pen strokes are freehand drawings; use inkboard_view to see them.',
    parameters: { type: 'object', additionalProperties: false, properties: {} },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['text'],
        properties: { text: { type: 'string' } },
      },
      render: (_args, value) => [{ type: 'text', text: value.text }],
    },
    async execute(_args, exec) {
      const session = sessionOf(exec, READ_TOOL);
      exec.signal?.throwIfAborted();
      return { text: renderBoardText(state.get(boardFile(directory, session)).board) };
    },
  });
}

function registerViewTool(ctx, directory, state) {
  ctx.tools.register({
    name: VIEW_TOOL,
    description: 'Render the user\'s thinking board in the right sidebar to an image and return it: blocks, '
      + 'pseudocode cards, and freehand pen strokes together on one canvas. Use it to see the user\'s drawings; '
      + 'the structured content is also available as text through inkboard_read.',
    parameters: { type: 'object', additionalProperties: false, properties: {} },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['text'],
        properties: { text: { type: 'string' }, image: IMAGE_SCHEMA },
      },
      render: (_args, value) => [
        { type: 'text', text: value.text },
        ...(value.image === undefined ? [] : [{ type: 'image', attachment: value.image }]),
      ],
    },
    async execute(_args, exec) {
      const session = sessionOf(exec, VIEW_TOOL);
      exec.signal?.throwIfAborted();
      const board = state.get(boardFile(directory, session)).board;
      if (board === null || boardIsEmpty(board)) return { text: 'The board is empty.' };
      await assertImageInput(ctx, exec);
      const attachments = ctx.get('attachments');
      if (attachments === undefined) throw new Error(`${VIEW_TOOL} needs the attachment service to hand the image to the model`);
      const { data, width, height } = await rasterizeBoard(board);
      const ref = await attachments.saveImage({ data, mediaType: 'image/png', name: 'inkboard.png' });
      const { attachmentId, mediaType, bytes, name } = ref;
      return {
        text: `Thinking board rendered: ${board.blocks.length} blocks, ${board.codes.length} pseudocode blocks, `
          + `${board.strokes.length} pen strokes.`,
        image: { attachmentId, mediaType, bytes, width, height, ...(name === undefined ? {} : { name }) },
      };
    },
  });
}

function registerEditTool(ctx, directory, state) {
  ctx.tools.register({
    name: EDIT_TOOL,
    description: 'Edit the user\'s thinking board in the right sidebar. Read it first with inkboard_read. '
      + 'The board is a shared surface the user draws on; make changes they asked for and keep their work. '
      + 'The board is a fixed 2048x2048 sheet with the origin at its center; x grows right, y grows down, '
      + 'and coordinates stay within -1024..1024. A block is about 200 wide and 44 or more tall, so space new '
      + 'rows roughly 120 apart. Operations run in order and are atomic: one invalid operation '
      + 'rejects the whole call. '
      + 'add_block {kind: process|decision|note, x, y, w?, text, id?}; '
      + 'update_block {id, kind?, x?, y?, w?, text?}; '
      + 'delete_block {id} (links touching it are deleted too); '
      + 'add_link {from, to, id?}; delete_link {id}; '
      + 'add_code {x, y, w?, blocks, id?} where blocks is a pseudocode tree of action/if/loop/function; '
      + 'a function block is {type: "function", name: "main()", body: [...]}; '
      + 'replace_code {id, x?, y?, w?, blocks?}; delete_code {id}; '
      + 'add_stroke {points, width?, id?} with points as a flat [x, y, x, y, ...] list; delete_stroke {id}. '
      + 'Missing ids are generated and returned in the result.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['ops'],
      properties: { ops: EDIT_OPS_SCHEMA },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['text'],
        properties: { text: { type: 'string' } },
      },
      render: (_args, value) => [{ type: 'text', text: value.text }],
    },
    async execute(args, exec) {
      const session = sessionOf(exec, EDIT_TOOL);
      exec.signal?.throwIfAborted();
      const ops = Array.isArray(args?.ops) ? args.ops : [];
      if (ops.length === 0) throw new Error(`${EDIT_TOOL} needs at least one operation`);
      const prepared = ops.map(withGeneratedId);
      const file = boardFile(directory, session);
      const { board: next, problems } = applyOps(state.get(file).board, prepared);
      if (problems.length > 0) throw new Error(`${EDIT_TOOL} rejected the edit: ${problems.join('; ')}`);
      const applied = state.apply(file, () => next);
      return { text: describeEdit(prepared, applied.board) };
    },
  });
}

const ADD_ID_PREFIX = { add_block: 'n', add_link: 'e', add_code: 'c', add_stroke: 's' };

function withGeneratedId(op) {
  if (op === null || typeof op !== 'object') return op;
  const prefix = ADD_ID_PREFIX[op.op];
  const prepared = typeof op.id === 'string' && op.id !== ''
    ? op
    : prefix === undefined ? op : { ...op, id: newBoardId(prefix) };
  if ((prepared.op === 'add_code' || prepared.op === 'replace_code') && Array.isArray(prepared.blocks)) {
    return { ...prepared, blocks: withCodeBlockIds(prepared.blocks) };
  }
  return prepared;
}

function withCodeBlockIds(blocks) {
  return blocks.map((block) => {
    if (block === null || typeof block !== 'object' || Array.isArray(block)) return block;
    const id = readId(block.id) ?? newBoardId('b');
    if (block.type === 'if') {
      const next = { ...block, id };
      if (Array.isArray(block.then)) next.then = withCodeBlockIds(block.then);
      if (Array.isArray(block.else)) next.else = withCodeBlockIds(block.else);
      return next;
    }
    if (block.type === 'loop' || block.type === 'function') {
      return Array.isArray(block.body) ? { ...block, id, body: withCodeBlockIds(block.body) } : { ...block, id };
    }
    return { ...block, id };
  });
}

function describeEdit(ops, board) {
  const created = ops
    .filter((op) => typeof op.id === 'string' && ADD_ID_PREFIX[op.op] !== undefined)
    .map((op) => `${op.op} ${op.id}`);
  return `Applied ${ops.length} board operation${ops.length === 1 ? '' : 's'}.`
    + (created.length === 0 ? '' : ` New ids: ${created.join(', ')}.`)
    + ` Board now: ${board.blocks.length} blocks, ${board.links.length} links, `
    + `${board.codes.length} pseudocode blocks, ${board.strokes.length} pen strokes.`;
}

async function assertImageInput(ctx, exec) {
  const llm = ctx.get('llm');
  const provider = exec.agent?.options?.provider;
  const model = exec.agent?.options?.model;
  if (llm === undefined || provider === undefined || model === undefined) return;
  const info = await llm.resolveModelInfo(provider, model, exec.signal);
  if (info.inputModalities === undefined || !info.inputModalities.includes('image')) {
    throw new Error(`cannot return the board image to model "${model}": it does not declare image input. `
      + 'Switch to an image-capable model, or read the structured content with inkboard_read.');
  }
}

function readBoard(file) {
  if (!existsSync(file)) return null;
  try {
    return normalizeBoard(JSON.parse(readFileSync(file, 'utf8')));
  } catch {
    return null;
  }
}

function writeBoard(file, board) {
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, `${JSON.stringify(board, null, 2)}\n`, { mode: 0o600 });
    renameSync(temporary, file);
  } catch (error) {
    try {
      unlinkSync(temporary);
    } catch {}
    throw error;
  }
}
