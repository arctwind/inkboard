import {
  BLOCK_KINDS,
  DEFAULT_CODE_WIDTH,
  DEFAULT_STROKE_WIDTH,
  DEFAULT_WIDTH,
  MAX_STROKE_POINTS,
  MAX_TOTAL_POINTS,
  readId,
} from './board.js';
import { randomUUID } from 'node:crypto';

const BLOCK_FIELDS = ['kind', 'x', 'y', 'w', 'text'];
const CODE_FIELDS = ['x', 'y', 'w', 'blocks'];

export function diffBoards(base, next) {
  const ops = [];
  const baseBlocks = new Map(base.blocks.map((block) => [block.id, block]));
  for (const block of next.blocks) {
    const previous = baseBlocks.get(block.id);
    if (previous === undefined) {
      ops.push({ op: 'add_block', ...block });
      continue;
    }
    const changed = {};
    for (const field of BLOCK_FIELDS) {
      if (previous[field] !== block[field]) changed[field] = block[field];
    }
    if (Object.keys(changed).length > 0) ops.push({ op: 'update_block', id: block.id, ...changed });
  }
  const nextBlocks = new Set(next.blocks.map((block) => block.id));
  for (const block of base.blocks) {
    if (!nextBlocks.has(block.id)) ops.push({ op: 'delete_block', id: block.id });
  }

  const baseLinks = new Map(base.links.map((link) => [link.id, link]));
  for (const link of next.links) {
    if (!baseLinks.has(link.id)) ops.push({ op: 'add_link', ...link });
  }
  const nextLinks = new Set(next.links.map((link) => link.id));
  for (const link of base.links) {
    if (!nextLinks.has(link.id)) ops.push({ op: 'delete_link', id: link.id });
  }

  const baseCodes = new Map(base.codes.map((code) => [code.id, code]));
  for (const code of next.codes) {
    const previous = baseCodes.get(code.id);
    if (previous === undefined) {
      ops.push({ op: 'add_code', ...code });
      continue;
    }
    const changed = {};
    for (const field of CODE_FIELDS) {
      if (JSON.stringify(previous[field]) !== JSON.stringify(code[field])) changed[field] = code[field];
    }
    if (Object.keys(changed).length > 0) ops.push({ op: 'replace_code', id: code.id, ...changed });
  }
  const nextCodes = new Set(next.codes.map((code) => code.id));
  for (const code of base.codes) {
    if (!nextCodes.has(code.id)) ops.push({ op: 'delete_code', id: code.id });
  }

  const baseStrokes = new Map(base.strokes.map((stroke) => [stroke.id, stroke]));
  for (const stroke of next.strokes) {
    if (!baseStrokes.has(stroke.id)) ops.push({ op: 'add_stroke', ...stroke });
  }
  const nextStrokes = new Set(next.strokes.map((stroke) => stroke.id));
  for (const stroke of base.strokes) {
    if (!nextStrokes.has(stroke.id)) ops.push({ op: 'delete_stroke', id: stroke.id });
  }
  return ops;
}

export function newBoardId(prefix) {
  return `${prefix}${randomUUID().replaceAll('-', '').slice(0, 10)}`;
}

function numberValue(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function textValue(value, limit) {
  return typeof value === 'string' ? value.slice(0, limit) : null;
}

function readPoints(points) {
  if (!Array.isArray(points)) return null;
  if (points.length < 4 || points.length % 2 !== 0) return null;
  if (points.length > MAX_STROKE_POINTS * 2) return null;
  return points.every((value) => typeof value === 'number' && Number.isFinite(value)) ? [...points] : null;
}

export function applyOps(board, ops) {
  const problems = [];
  const blocks = new Map(board.blocks.map((block) => [block.id, { ...block }]));
  const links = new Map(board.links.map((link) => [link.id, { ...link }]));
  const codes = new Map(board.codes.map((code) => [code.id, { ...code }]));
  const strokes = new Map(board.strokes.map((stroke) => [stroke.id, { ...stroke }]));
  let addedPoints = 0;

  for (const [index, op] of ops.entries()) {
    const fail = (message) => problems.push(`operation ${index + 1} (${String(op?.op)}): ${message}`);
    if (op === null || typeof op !== 'object') {
      fail('not an object');
      continue;
    }
    const id = readId(op.id);
    switch (op.op) {
      case 'add_block': {
        if (!BLOCK_KINDS.has(op.kind)) {
          fail('kind must be process, decision, or note');
          break;
        }
        const kind = op.kind;
        const text = textValue(op.text, 4000);
        if (text === null) {
          fail('text must be a string');
          break;
        }
        const blockId = id ?? newBoardId('n');
        if (blocks.has(blockId)) {
          fail(`block "${blockId}" already exists`);
          break;
        }
        const x = numberValue(op.x) ?? 0;
        const y = numberValue(op.y) ?? 0;
        const w = numberValue(op.w) ?? DEFAULT_WIDTH;
        blocks.set(blockId, { id: blockId, kind, x, y, w, text });
        break;
      }
      case 'update_block': {
        const block = id === null ? undefined : blocks.get(id);
        if (block === undefined) {
          fail(`block "${String(op.id)}" does not exist`);
          break;
        }
        if (op.kind !== undefined) {
          if (!BLOCK_KINDS.has(op.kind)) {
            fail('kind must be process, decision, or note');
            break;
          }
          block.kind = op.kind;
        }
        for (const field of ['x', 'y', 'w']) {
          if (op[field] === undefined) continue;
          const value = numberValue(op[field]);
          if (value === null) {
            fail(`${field} must be a number`);
          } else {
            block[field] = value;
          }
        }
        if (op.text !== undefined) {
          const text = textValue(op.text, 4000);
          if (text === null) fail('text must be a string');
          else block.text = text;
        }
        break;
      }
      case 'delete_block': {
        if (id === null || !blocks.has(id)) {
          fail(`block "${String(op.id)}" does not exist`);
          break;
        }
        blocks.delete(id);
        for (const [linkId, link] of links) {
          if (link.from === id || link.to === id) links.delete(linkId);
        }
        break;
      }
      case 'add_link': {
        const from = readId(op.from);
        const to = readId(op.to);
        if (from === null || to === null || from === to) {
          fail('from and to must name two different blocks');
          break;
        }
        if (!blocks.has(from) || !blocks.has(to)) {
          fail(`link endpoints must exist: "${from}" and "${to}"`);
          break;
        }
        if ([...links.values()].some((link) => link.from === from && link.to === to)) {
          fail('that link already exists');
          break;
        }
        const linkId = id ?? newBoardId('e');
        if (links.has(linkId)) {
          fail(`link "${linkId}" already exists`);
          break;
        }
        links.set(linkId, { id: linkId, from, to });
        break;
      }
      case 'delete_link': {
        if (id === null || !links.has(id)) {
          fail(`link "${String(op.id)}" does not exist`);
          break;
        }
        links.delete(id);
        break;
      }
      case 'add_code': {
        const blocksList = Array.isArray(op.blocks) ? op.blocks : null;
        if (blocksList === null) {
          fail('blocks must be an array');
          break;
        }
        const codeId = id ?? newBoardId('c');
        if (codes.has(codeId)) {
          fail(`card "${codeId}" already exists`);
          break;
        }
        codes.set(codeId, {
          id: codeId,
          x: numberValue(op.x) ?? 0,
          y: numberValue(op.y) ?? 0,
          w: numberValue(op.w) ?? DEFAULT_CODE_WIDTH,
          blocks: blocksList,
        });
        break;
      }
      case 'replace_code': {
        const code = id === null ? undefined : codes.get(id);
        if (code === undefined) {
          fail(`card "${String(op.id)}" does not exist`);
          break;
        }
        for (const field of ['x', 'y', 'w']) {
          if (op[field] === undefined) continue;
          const value = numberValue(op[field]);
          if (value === null) fail(`${field} must be a number`);
          else code[field] = value;
        }
        if (op.blocks !== undefined) {
          if (!Array.isArray(op.blocks)) fail('blocks must be an array');
          else code.blocks = op.blocks;
        }
        break;
      }
      case 'delete_code': {
        if (id === null || !codes.has(id)) {
          fail(`card "${String(op.id)}" does not exist`);
          break;
        }
        codes.delete(id);
        break;
      }
      case 'add_stroke': {
        const points = readPoints(op.points);
        if (points === null) {
          fail('points must be a flat list of coordinates');
          break;
        }
        if (addedPoints + points.length / 2 > MAX_TOTAL_POINTS) {
          fail('the board holds too many stroke points');
          break;
        }
        addedPoints += points.length / 2;
        const strokeId = id ?? newBoardId('s');
        if (strokes.has(strokeId)) {
          fail(`stroke "${strokeId}" already exists`);
          break;
        }
        strokes.set(strokeId, {
          id: strokeId,
          points,
          width: numberValue(op.width) ?? DEFAULT_STROKE_WIDTH,
        });
        break;
      }
      case 'delete_stroke': {
        if (id === null || !strokes.has(id)) {
          fail(`stroke "${String(op.id)}" does not exist`);
          break;
        }
        strokes.delete(id);
        break;
      }
      default:
        fail('unknown op');
    }
  }

  return {
    board: {
      version: board.version,
      blocks: [...blocks.values()],
      links: [...links.values()],
      codes: [...codes.values()],
      strokes: [...strokes.values()],
    },
    problems,
  };
}
