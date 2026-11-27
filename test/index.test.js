import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import { apply } from '../index.js';
import { normalizeBoard } from '../board.js';
import { sampleBoard } from './sample-board.js';

function fakeContext(directory, { attachments, llm } = {}) {
  const provided = {};
  const tools = [];
  const effects = [];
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
    effect: (effect) => {
      const cleanup = effect();
      effects.push(cleanup);
      return cleanup;
    },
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
  return {
    service: provided.inkboard,
    context,
    tools,
    dispose() {
      for (const cleanup of effects.reverse()) cleanup();
    },
  };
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

async function boardFiles(directory) {
  return readdir(join(directory, 'inkboard'));
}

describe('board storage', () => {
  it('keeps one board per project', async (t) => {
    const directory = await boardDirectory(t);
    const { service, dispose } = fakeContext(directory);
    const saved = await service.save(session('one'), null, sampleBoard());
    const loaded = await service.load(session('two'));

    assert.deepEqual(loaded.board, saved.board);
    assert.equal(loaded.board.blocks.length, 2);
    assert.equal(loaded.board.strokes.length, 1);
    assert.deepEqual((await service.load(session('three', 'user', '/work/other'))).board.blocks, []);
    dispose();
  });

  it('shares one fallback board between sessions without a project', async (t) => {
    const directory = await boardDirectory(t);
    const { service, dispose } = fakeContext(directory);
    const bare = (id) => ({ id, header: { origin: 'user' } });
    const saved = await service.save(bare('one'), null, sampleBoard());

    assert.deepEqual((await service.load(bare('two'))).board, saved.board);
    dispose();
  });

  it('carries the project board in the context pointer', async (t) => {
    const directory = await boardDirectory(t);
    const { service, context, dispose } = fakeContext(directory);

    assert.equal(context.name, 'inkboard:board');
    assert.equal(context.interpolate, false);
    assert.equal(context.text({ agent: { session: session('one') } }), '');

    await service.save(session('one'), null, sampleBoard());
    assert.ok(context.text({ agent: { session: session('two') } }).includes('inkboard_read'));
    assert.equal(context.text({ agent: { session: session('other', 'user', '/work/other') } }), '');
    assert.equal(context.text({ agent: { session: session('one', 'subagent') } }), '');
    assert.equal(context.text({}), '');
    dispose();
  });

  it('writes the board to disk when the plugin stops and reloads it', async (t) => {
    const directory = await boardDirectory(t);
    const first = fakeContext(directory);
    const edit = first.tools.find((tool) => tool.name === 'inkboard_edit');
    await edit.execute({
      ops: [{ op: 'add_block', id: 'n1', kind: 'process', x: 0, y: 0, text: 'Persisted' }],
    }, execFor('one'));
    first.dispose();

    assert.equal((await boardFiles(directory)).length, 1);

    const second = fakeContext(directory);
    const read = second.tools.find((tool) => tool.name === 'inkboard_read');
    const result = await read.execute({}, execFor('one'));
    assert.ok(result.text.includes('Persisted'));
    second.dispose();
  });

  it('starts empty when the board file is unreadable', async (t) => {
    const directory = await boardDirectory(t);
    const first = fakeContext(directory);
    await first.service.save(session('one'), null, sampleBoard());
    first.dispose();

    const [file] = await boardFiles(directory);
    await writeFile(join(directory, 'inkboard', file), '{not json');

    const second = fakeContext(directory);
    const loaded = await second.service.load(session('one'));
    assert.equal(loaded.board.version, 2);
    assert.deepEqual(loaded.board.blocks, []);
    second.dispose();
  });

  it('removes the temporary file when the write fails', async (t) => {
    const directory = await boardDirectory(t);
    const first = fakeContext(directory);
    await first.service.save(session('one'), null, sampleBoard());
    first.dispose();

    const boardPath = join(directory, 'inkboard');
    const [file] = await boardFiles(directory);
    await rm(join(boardPath, file));
    await mkdir(join(boardPath, file));

    const second = fakeContext(directory);
    const edit = second.tools.find((tool) => tool.name === 'inkboard_edit');
    await edit.execute({ ops: [{ op: 'add_block', kind: 'process', text: 'pending' }] }, execFor('one'));
    assert.throws(() => second.dispose());

    const leftovers = (await boardFiles(directory)).filter((name) => name.endsWith('.tmp'));
    assert.deepEqual(leftovers, []);
  });
});

describe('read tool', () => {
  it('returns the structured board of the running project', async (t) => {
    const directory = await boardDirectory(t);
    const { service, tools, dispose } = fakeContext(directory);
    const read = tools.find((tool) => tool.name === 'inkboard_read');
    assert.ok(read);

    assert.equal((await read.execute({}, execFor('one'))).text, 'The board is empty.');
    await service.save(session('one'), null, sampleBoard());
    const result = await read.execute({}, execFor('two'));
    assert.ok(result.text.includes('Receive request'));
    assert.ok(result.text.includes('IF valid THEN'));
    assert.equal((await read.execute({}, execFor('three', '/work/other'))).text, 'The board is empty.');
    assert.deepEqual(read.output.render({}, result), [{ type: 'text', text: result.text }]);
    dispose();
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
    const { service, tools, dispose } = fakeContext(directory, { attachments });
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
    dispose();
  });

  it('refuses models without image input', async (t) => {
    const directory = await boardDirectory(t);
    const llm = { resolveModelInfo: async () => ({ inputModalities: ['text'] }) };
    const attachments = { saveImage: async () => assert.fail('must not save an image for a text-only model') };
    const { service, tools, dispose } = fakeContext(directory, { attachments, llm });
    await service.save(session('one'), null, sampleBoard());
    const view = tools.find((tool) => tool.name === 'inkboard_view');
    await assert.rejects(() => view.execute({}, execFor('one')), /does not declare image input/);
    dispose();
  });

  it('needs the attachment service to return the image', async (t) => {
    const directory = await boardDirectory(t);
    const { service, tools, dispose } = fakeContext(directory);
    await service.save(session('one'), null, sampleBoard());
    const view = tools.find((tool) => tool.name === 'inkboard_view');
    await assert.rejects(() => view.execute({}, execFor('one')), /needs the attachment service/);
    dispose();
  });
});

describe('edit tool', () => {
  it('changes the shared project board for every session', async (t) => {
    const directory = await boardDirectory(t);
    const { service, context, tools, dispose } = fakeContext(directory);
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
    dispose();
  });

  it('rejects a call that names a missing block', async (t) => {
    const directory = await boardDirectory(t);
    const { tools, dispose } = fakeContext(directory);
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
    dispose();
  });

  it('fills in ids for pseudocode blocks left anonymous', async (t) => {
    const directory = await boardDirectory(t);
    const { tools, dispose } = fakeContext(directory);
    const edit = tools.find((tool) => tool.name === 'inkboard_edit');
    const read = tools.find((tool) => tool.name === 'inkboard_read');

    await edit.execute({
      ops: [{
        op: 'add_code',
        x: 0,
        y: 0,
        blocks: [
          { type: 'function', name: 'main()', body: [{ type: 'action', text: 'A = 1' }] },
          { type: 'if', cond: 'ok', then: [{ type: 'action', text: 'ship' }], else: [{ type: 'action', text: 'reject' }] },
          { type: 'loop', cond: 'twice', body: [{ type: 'action', text: 'again' }] },
        ],
      }],
    }, execFor('one'));

    const text = (await read.execute({}, execFor('one'))).text;
    assert.match(text, /FUNCTION main\(\)/);
    assert.match(text, /IF ok THEN/);
    assert.match(text, /ELSE/);
    assert.match(text, /WHILE twice/);
    assert.match(text, /A = 1/);
    assert.match(text, /again/);
    dispose();
  });
});

describe('saving from the client', () => {
  it("keeps an edit the model made from another session", async (t) => {
    const directory = await boardDirectory(t);
    const { service, tools, dispose } = fakeContext(directory);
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
    dispose();
  });

  it('replaces the board when the client sends no edit base', async (t) => {
    const directory = await boardDirectory(t);
    const { service, dispose } = fakeContext(directory);
    const saved = await service.save(session('one'), sampleBoard());

    assert.equal(saved.board.blocks.length, 2);
    assert.equal((await service.load(session('one'))).board.strokes.length, 1);
    dispose();
  });

  it('adds the code cards and strokes a client draws', async (t) => {
    const directory = await boardDirectory(t);
    const { service, dispose } = fakeContext(directory);
    const base = normalizeBoard({});
    await service.save(session('one'), null, base);

    const next = normalizeBoard({
      codes: [{ id: 'c1', x: 10, y: 20, w: 300, blocks: [{ id: 'b1', type: 'action', text: 'A = 1' }] }],
      strokes: [{ id: 's1', points: [0, 0, 10, 10], width: 2.5 }],
    });
    const saved = await service.save(session('one'), JSON.stringify(base), next);

    assert.equal(saved.board.codes.length, 1);
    assert.equal(saved.board.codes[0].blocks[0].text, 'A = 1');
    assert.deepEqual(saved.board.strokes[0].points, [0, 0, 10, 10]);
    dispose();
  });
});
