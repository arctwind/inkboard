import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import { apply } from '../index.js';
import { normalizeBoard } from '../board.js';
import { renderBoardPointer, renderBoardText } from '../text.js';
import { renderBoardSvg } from '../view.js';

function plainText(svg) {
  return svg.replaceAll(/<[^>]*>/g, '');
}

function fakeContext(directory, { attachments, llm } = {}) {
  const provided = {};
  const tools = [];
  let context;
  const ctx = {
    get: (name) => {
      if (name === 'profileContext') return { dir: directory };
      if (name === 'attachments') return attachments;
      if (name === 'llm') return llm;
      return undefined;
    },
    provide: (name, service) => {
      provided[name] = service;
    },
    effect: (effect) => effect(),
    systemPrompt: {
      context: (value) => {
        context = value;
        return () => {};
      },
    },
    tools: {
      register: (tool) => {
        tools.push(tool);
      },
    },
  };
  apply(ctx);
  return { service: provided.inkboard, context, tools };
}

function session(id, origin = 'user', project = '/work/project') {
  return { id, header: { origin, cwd: project } };
}

function execFor(id, project) {
  return { agent: { session: session(id, 'user', project), options: { provider: 'test', model: 'test' } } };
}

async function boardDirectory(t) {
  const directory = await mkdtemp(join(tmpdir(), 'inkboard-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

function sampleBoard() {
  return {
    version: 2,
    blocks: [
      { id: 'b', kind: 'decision', x: 200, y: 40, w: 200, text: 'Is the input valid?' },
      { id: 'a', kind: 'process', x: 20, y: 20, w: 200, text: 'Receive request' },
    ],
    links: [{ id: 'e1', from: 'a', to: 'b' }],
    codes: [{
      id: 'c1',
      x: 20,
      y: 200,
      w: 300,
      blocks: [{
        id: 'b1',
        type: 'if',
        cond: 'valid',
        then: [{ id: 'b2', type: 'action', text: 'ship it' }],
        else: [{ id: 'b3', type: 'action', text: 'reject' }],
      }],
    }],
    strokes: [{ id: 's1', points: [0, 0, 40, 10, 80, 0], width: 2.5 }],
  };
}

describe('board normalization', () => {
  it('clamps blocks, codes, and strokes and drops invalid links', () => {
    const board = normalizeBoard({
      blocks: [
        { id: 'n1', kind: 'decision', x: 999999, y: -999999, w: 9999, text: 'a'.repeat(5000) },
        { id: 'n1', kind: 'note', x: 0, y: 0, w: 180, text: 'duplicate' },
        { id: 'n2', kind: 'unknown', x: 'bad', y: 4, w: 10, text: 5 },
        { id: '', kind: 'note' },
        null,
      ],
      links: [
        { id: 'e1', from: 'n1', to: 'n2' },
        { id: 'e1', from: 'n2', to: 'n1' },
        { from: 'n1', to: 'n2' },
        { id: 'e3', from: 'n2', to: 'n2' },
        { id: 'e4', from: 'n1', to: 'missing' },
      ],
      codes: [{ id: 'c1', x: 0, y: 0, w: 9999, text: 'x'.repeat(9000), kind: 'note' }],
      strokes: [
        { id: 's1', points: [0, 0, 10, 'bad', 20, 20], width: 999 },
        { id: 's2', points: [0, 0], width: 2 },
        { id: 's1', points: [1, 1, 2, 2], width: 2 },
      ],
    });

    assert.equal(board.version, 2);
    assert.deepEqual(board.blocks.map((block) => block.id), ['n1', 'n2']);
    assert.equal(board.blocks[0].x, 1024);
    assert.equal(board.blocks[0].y, -1024);
    assert.equal(board.blocks[0].w, 480);
    assert.equal(board.blocks[0].text.length, 4000);
    assert.equal(board.blocks[1].kind, 'process');
    assert.equal(board.blocks[1].w, 120);
    assert.deepEqual(
      board.links.map((link) => [link.from, link.to]),
      [['n1', 'n2'], ['n2', 'n1']],
    );
    assert.equal(new Set(board.links.map((link) => link.id)).size, board.links.length);
    assert.equal(board.codes[0].w, 640);
    assert.equal(board.codes[0].blocks.length, 1);
    assert.equal(board.codes[0].blocks[0].type, 'action');
    assert.equal(board.codes[0].blocks[0].text.length, 500);
    assert.deepEqual(board.strokes, [{ id: 's1', points: [0, 0, 20, 20], width: 24 }]);
  });

  it('clamps the code block tree and keeps else optional', () => {
    const board = normalizeBoard({
      codes: [{
        id: 'c1',
        blocks: [
          { id: 'b1', type: 'action', text: 'x'.repeat(600) },
          { id: 'b2', type: 'if', cond: 'ok', then: [{ id: 'b3', type: 'action', text: 'go' }], else: 'bad' },
          { id: 'b4', type: 'unknown' },
          { id: 'b2', type: 'loop', cond: 'dup', body: [] },
        ],
      }],
    });
    const blocks = board.codes[0].blocks;
    assert.deepEqual(blocks.map((block) => block.id), ['b1', 'b2']);
    assert.equal(blocks[0].text.length, 500);
    assert.equal(blocks[1].else, null);
    assert.equal(blocks[1].then[0].text, 'go');
  });

  it('keeps a function block with its signature and body', () => {
    const board = normalizeBoard({
      codes: [{
        id: 'c1',
        blocks: [{
          id: 'f1',
          type: 'function',
          name: 'main()',
          body: [
            { id: 'a1', type: 'action', text: 'A = 1' },
            { id: 'f2', type: 'function', name: 'inner()', body: [] },
          ],
        }],
      }],
    });
    assert.deepEqual(board.codes[0].blocks[0], {
      id: 'f1',
      type: 'function',
      name: 'main()',
      body: [
        { id: 'a1', type: 'action', text: 'A = 1' },
        { id: 'f2', type: 'function', name: 'inner()', body: [] },
      ],
    });
  });

  it('migrates version 1 nodes and edges to blocks and links', () => {
    const board = normalizeBoard({
      version: 1,
      nodes: [
        { id: 'n1', kind: 'process', x: 0, y: 0, w: 200, text: 'Start' },
        { id: 'n2', kind: 'note', x: 0, y: 120, w: 180, text: 'End' },
      ],
      edges: [{ id: 'e1', from: 'n1', to: 'n2' }],
    });
    assert.equal(board.version, 2);
    assert.deepEqual(board.blocks.map((block) => block.id), ['n1', 'n2']);
    assert.deepEqual(board.links, [{ id: 'e1', from: 'n1', to: 'n2' }]);
    assert.deepEqual(board.codes, []);
    assert.deepEqual(board.strokes, []);
  });
});

describe('board summary text', () => {
  it('emits YAML blocks, links, and pseudocode, and points strokes at the view tool', () => {
    const text = renderBoardText(normalizeBoard(sampleBoard()));
    assert.match(text, /^Thinking board: 2 blocks, 1 link, 1 pseudocode block, 1 pen stroke\./);
    assert.ok(text.includes('call inkboard_view'));
    assert.ok(text.includes('blocks:\n  - id: "a"\n    kind: process\n    text: "Receive request"'));
    assert.ok(text.includes('links:\n  - from: "a"\n    to: "b"'));
    assert.ok(text.includes('code:\n  - id: "c1"\n    text: |-\n      IF valid THEN\n        ship it\n      ELSE\n        reject\n      END'));
    assert.equal(renderBoardText(normalizeBoard({})), 'The board is empty.');
  });

  it('writes a function as a named container', () => {
    const text = renderBoardText(normalizeBoard({
      codes: [{
        id: 'c1',
        blocks: [{
          id: 'f1',
          type: 'function',
          name: 'main()',
          body: [{ id: 'a1', type: 'action', text: 'A = 1' }],
        }],
      }],
    }));
    assert.ok(text.includes('code:\n  - id: "c1"\n    text: |-\n      FUNCTION main()\n        A = 1\n      END'));
  });

  it('writes a loop as a while and keeps a count for its condition', () => {
    const text = renderBoardText(normalizeBoard({
      codes: [{
        id: 'c1',
        blocks: [{
          id: 'l1',
          type: 'loop',
          cond: '3 times',
          body: [{ id: 'a1', type: 'action', text: 'A = 1' }],
        }],
      }],
    }));
    assert.ok(text.includes('WHILE 3 times\n        A = 1\n      END'));
  });

  it('summarizes the board pointer without its content', () => {
    const pointer = renderBoardPointer(normalizeBoard(sampleBoard()));
    assert.ok(pointer.includes('2 blocks'));
    assert.ok(pointer.includes('inkboard_read'));
    assert.ok(pointer.includes('inkboard_view'));
    assert.ok(!pointer.includes('Receive request'));
    assert.equal(renderBoardPointer(normalizeBoard({})), '');
  });
});

describe('board svg rendering', () => {
  it('draws cards, links, and strokes', () => {
    const board = normalizeBoard(sampleBoard());
    board.blocks.push({ id: 'x', kind: 'note', x: 0, y: 400, w: 200, text: 'a < b & c' });
    const svg = renderBoardSvg(board);
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.includes('Receive request'));
    assert.ok(plainText(svg).includes('IF valid THEN'));
    assert.ok(svg.includes('<polyline points="0,0 40,10 80,0"'));
    assert.ok(svg.includes('marker-end="url(#ib-arrow)"'));
    assert.ok(svg.includes('a &lt; b &amp; c'));
    assert.ok(!plainText(svg).includes('ACTION '), 'action lines read as plain statements');
    assert.ok(!svg.includes('+ ELSE'), 'editor-only add affordances stay out of the model image');
  });

  it('draws a function block as a container', () => {
    const board = normalizeBoard({
      codes: [{
        id: 'c1',
        blocks: [{
          id: 'f1',
          type: 'function',
          name: 'main()',
          body: [{ id: 'a1', type: 'action', text: 'A = 1' }],
        }],
      }],
    });
    const svg = renderBoardSvg(board);
    assert.ok(plainText(svg).includes('FUNCTION main()'));
    assert.ok(svg.includes('#8ce99a'));
    assert.ok(svg.includes('A = 1'));
  });

  it('draws a loop block as a while', () => {
    const board = normalizeBoard({
      codes: [{
        id: 'c1',
        blocks: [{
          id: 'l1',
          type: 'loop',
          cond: '3 times',
          body: [{ id: 'a1', type: 'action', text: 'A = 1' }],
        }],
      }],
    });
    const svg = renderBoardSvg(board);
    assert.ok(plainText(svg).includes('WHILE 3 times'));
  });

  it('paints each nested code block with its own paper', () => {
    const board = normalizeBoard({
      codes: [{
        id: 'c1',
        blocks: [{
          id: 'i1',
          type: 'if',
          cond: 'ok',
          then: [{
            id: 'l1',
            type: 'loop',
            cond: 'twice',
            body: [{ id: 'a1', type: 'action', text: 'step' }],
          }],
          else: null,
        }],
      }],
    });
    const svg = renderBoardSvg(board);
    for (const paper of ['#ffc078', '#d0bfff', '#74c0fc']) {
      assert.ok(svg.includes(`fill="${paper}"`), `nested card is missing ${paper}`);
    }
  });

  it('always frames the fixed sheet', () => {
    const board = normalizeBoard({
      blocks: [{ id: 'a', kind: 'process', x: 0, y: 0, w: 200, text: 'A' }],
      strokes: [{ id: 's', points: [500, 500, 510, 510], width: 2 }],
    });
    const svg = renderBoardSvg(board);
    assert.match(svg, /width="2048" height="2048"/);
    assert.match(svg, /viewBox="-1024 -1024 2048 2048"/);
  });

  it('draws an empty board as a blank sheet', () => {
    const svg = renderBoardSvg(normalizeBoard({}));
    assert.match(svg, /viewBox="-1024 -1024 2048 2048"/);
    assert.ok(svg.includes('<rect x="-1024" y="-1024" width="2048" height="2048" fill="#ffffff"/>'));
  });
});

describe('board storage', () => {
  it('keeps one board per project', async (t) => {
    const directory = await boardDirectory(t);
    const { service } = fakeContext(directory);
    const saved = await service.save(session('one'), null, sampleBoard());
    const loaded = await service.load(session('two'));

    assert.deepEqual(loaded.board, saved.board);
    assert.equal(loaded.board.blocks.length, 2);
    assert.equal(loaded.board.strokes.length, 1);
    assert.deepEqual((await service.load(session('three', 'user', '/work/other'))).board.blocks, []);
  });

  it('shares one fallback board between sessions without a project', async (t) => {
    const directory = await boardDirectory(t);
    const { service } = fakeContext(directory);
    const bare = (id) => ({ id, header: { origin: 'user' } });
    const saved = await service.save(bare('one'), null, sampleBoard());

    assert.deepEqual((await service.load(bare('two'))).board, saved.board);
  });

  it('carries the project board in the context pointer', async (t) => {
    const directory = await boardDirectory(t);
    const { service, context } = fakeContext(directory);

    assert.equal(context.name, 'inkboard:board');
    assert.equal(context.interpolate, false);
    assert.equal(context.text({ agent: { session: session('one') } }), '');

    await service.save(session('one'), null, sampleBoard());
    assert.ok(context.text({ agent: { session: session('two') } }).includes('inkboard_read'));
    assert.equal(context.text({ agent: { session: session('other', 'user', '/work/other') } }), '');
    assert.equal(context.text({ agent: { session: session('one', 'subagent') } }), '');
    assert.equal(context.text({}), '');
  });
});

describe('read tool', () => {
  it('returns the structured board of the running project', async (t) => {
    const directory = await boardDirectory(t);
    const { service, tools } = fakeContext(directory);
    const read = tools.find((tool) => tool.name === 'inkboard_read');
    assert.ok(read);

    assert.equal((await read.execute({}, execFor('one'))).text, 'The board is empty.');
    await service.save(session('one'), null, sampleBoard());
    const result = await read.execute({}, execFor('two'));
    assert.ok(result.text.includes('Receive request'));
    assert.ok(result.text.includes('IF valid THEN'));
    assert.equal((await read.execute({}, execFor('three', '/work/other'))).text, 'The board is empty.');
    assert.deepEqual(read.output.render({}, result), [{ type: 'text', text: result.text }]);
  });
});

describe('view tool', () => {
  it('renders the board to a PNG attachment', async (t) => {
    const directory = await boardDirectory(t);
    const savedImages = [];
    const attachments = {
      async saveImage(input) {
        savedImages.push(input);
        const metadata = await sharp(input.data).metadata();
        return {
          attachmentId: 'a1',
          mediaType: input.mediaType,
          bytes: input.data.length,
          width: metadata.width,
          height: metadata.height,
          name: input.name,
        };
      },
    };
    const { service, tools } = fakeContext(directory, { attachments });
    const view = tools.find((tool) => tool.name === 'inkboard_view');
    assert.ok(view);

    assert.equal((await view.execute({}, execFor('one'))).text, 'The board is empty.');
    assert.equal(savedImages.length, 0);

    await service.save(session('one'), null, sampleBoard());
    const result = await view.execute({}, execFor('one'));
    assert.equal(savedImages.length, 1);
    assert.equal(savedImages[0].mediaType, 'image/png');
    assert.equal(savedImages[0].data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.ok(result.image.width > 0 && result.image.height > 0);
    assert.deepEqual(view.output.render({}, result), [
      { type: 'text', text: result.text },
      { type: 'image', attachment: result.image },
    ]);

    const { data: pixels } = await sharp(savedImages[0].data).raw().toBuffer({ resolveWithObject: true });
    let inked = 0;
    for (let index = 0; index + 2 < pixels.length; index += 3) {
      if (pixels[index] < 240 || pixels[index + 1] < 240 || pixels[index + 2] < 240) inked += 1;
    }
    assert.ok(inked > 200, `expected visible drawing, found ${inked} inked pixels`);
  });

  it('refuses models without image input', async (t) => {
    const directory = await boardDirectory(t);
    const llm = { resolveModelInfo: async () => ({ inputModalities: ['text'] }) };
    const attachments = { saveImage: async () => assert.fail('must not save an image for a text-only model') };
    const { service, tools } = fakeContext(directory, { attachments, llm });
    await service.save(session('one'), null, sampleBoard());
    const view = tools.find((tool) => tool.name === 'inkboard_view');
    await assert.rejects(() => view.execute({}, execFor('one')), /does not declare image input/);
  });
});

describe('edit tool', () => {
  it('changes the shared project board for every session', async (t) => {
    const directory = await boardDirectory(t);
    const { service, context, tools } = fakeContext(directory);
    const edit = tools.find((tool) => tool.name === 'inkboard_edit');
    assert.ok(edit);

    const result = await edit.execute({
      ops: [
        { op: 'add_block', id: 'n1', kind: 'process', x: 0, y: 0, text: 'Receive request' },
        { op: 'add_block', id: 'n2', kind: 'decision', x: 0, y: 120, text: 'Valid?' },
        { op: 'add_link', from: 'n1', to: 'n2' },
      ],
    }, execFor('one'));
    assert.match(result.text, /^Applied 3 board operations\./);
    assert.ok(result.text.includes('Board now: 2 blocks, 1 links'));
    assert.deepEqual(edit.output.render({}, result), [{ type: 'text', text: result.text }]);

    const read = tools.find((tool) => tool.name === 'inkboard_read');
    const fromOtherSession = await read.execute({}, execFor('two'));
    assert.ok(fromOtherSession.text.includes('Receive request'));
    assert.ok(context.text({ agent: { session: session('two') } }).includes('2 blocks'));

    const loaded = await service.load(session('two'));
    assert.equal(loaded.board.links.length, 1);
    assert.ok(loaded.rev > 0);
  });

  it('rejects a call that names a missing block', async (t) => {
    const directory = await boardDirectory(t);
    const { tools } = fakeContext(directory);
    const edit = tools.find((tool) => tool.name === 'inkboard_edit');

    await assert.rejects(
      () => edit.execute({
        ops: [
          { op: 'add_block', kind: 'process', text: 'ok' },
          { op: 'delete_block', id: 'missing' },
        ],
      }, execFor('one')),
      /delete_block.*does not exist/,
    );

    const read = tools.find((tool) => tool.name === 'inkboard_read');
    assert.equal((await read.execute({}, execFor('one'))).text, 'The board is empty.');
  });

  it('fills in ids for pseudocode blocks left anonymous', async (t) => {
    const directory = await boardDirectory(t);
    const { tools } = fakeContext(directory);
    const edit = tools.find((tool) => tool.name === 'inkboard_edit');
    const read = tools.find((tool) => tool.name === 'inkboard_read');

    await edit.execute({
      ops: [{
        op: 'add_code',
        x: 0,
        y: 0,
        blocks: [{
          type: 'function',
          name: 'main()',
          body: [{ type: 'action', text: 'A = 1' }],
        }],
      }],
    }, execFor('one'));

    const text = (await read.execute({}, execFor('one'))).text;
    assert.match(text, /FUNCTION main\(\)/);
    assert.match(text, /A = 1/);
  });
});

describe('saving from the client', () => {
  it("keeps an edit the model made from another session", async (t) => {
    const directory = await boardDirectory(t);
    const { service, tools } = fakeContext(directory);
    const base = normalizeBoard(sampleBoard());
    await service.save(session('one'), null, base);

    const edit = tools.find((tool) => tool.name === 'inkboard_edit');
    await edit.execute({
      ops: [{ op: 'add_block', id: 'm1', kind: 'note', x: 0, y: 500, text: 'Model note' }],
    }, execFor('two'));

    const next = normalizeBoard({
      ...sampleBoard(),
      blocks: [...sampleBoard().blocks, { id: 'mine', kind: 'process', x: 0, y: 600, w: 200, text: 'Mine' }],
    });
    const saved = await service.save(session('one'), JSON.stringify(base), next);

    const ids = saved.board.blocks.map((block) => block.id).sort();
    assert.deepEqual(ids, ['a', 'b', 'm1', 'mine']);
    assert.deepEqual(saved.board.links, base.links);
  });

  it('replaces the board when the client sends no edit base', async (t) => {
    const directory = await boardDirectory(t);
    const { service } = fakeContext(directory);
    const saved = await service.save(session('one'), sampleBoard());

    assert.equal(saved.board.blocks.length, 2);
    assert.equal((await service.load(session('one'))).board.strokes.length, 1);
  });
});
