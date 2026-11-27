import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeBoard } from '../board.js';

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
