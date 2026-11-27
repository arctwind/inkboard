import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeBoard } from '../board.js';
import { applyOps, diffBoards } from '../ops.js';

function boardOf(raw) {
  return normalizeBoard(raw);
}

function idsOf(board) {
  return {
    blocks: board.blocks.map((block) => block.id),
    links: board.links.map((link) => link.id),
    codes: board.codes.map((code) => code.id),
    strokes: board.strokes.map((stroke) => stroke.id),
  };
}

describe('diffBoards', () => {
  it('reports only the entities one writer changed', () => {
    const base = boardOf({
      blocks: [
        { id: 'a', kind: 'process', x: 0, y: 0, w: 200, text: 'A' },
        { id: 'b', kind: 'note', x: 0, y: 100, w: 180, text: 'B' },
      ],
      links: [],
    });
    const next = boardOf({
      blocks: [
        { id: 'a', kind: 'process', x: 50, y: 0, w: 200, text: 'A' },
        { id: 'c', kind: 'decision', x: 0, y: 200, w: 210, text: 'C' },
      ],
      links: [{ id: 'e1', from: 'a', to: 'c' }],
    });
    const ops = diffBoards(base, next);

    assert.deepEqual(ops.filter((op) => op.op === 'update_block').map((op) => [op.id, op.x]), [['a', 50]]);
    assert.deepEqual(ops.filter((op) => op.op === 'delete_block').map((op) => op.id), ['b']);
    assert.deepEqual(ops.filter((op) => op.op === 'add_block').map((op) => op.id), ['c']);
    assert.deepEqual(ops.filter((op) => op.op === 'add_link').map((op) => op.id), ['e1']);
  });

  it('compares code trees by value and strokes by identity', () => {
    const base = boardOf({
      codes: [{ id: 'c1', x: 0, y: 0, w: 300, blocks: [{ id: 'b1', type: 'action', text: 'A' }] }],
      strokes: [{ id: 's1', points: [0, 0, 10, 10, 20, 0], width: 2.5 }],
    });
    const next = boardOf({
      codes: [{ id: 'c1', x: 0, y: 0, w: 300, blocks: [{ id: 'b1', type: 'action', text: 'B' }] }],
      strokes: [],
    });
    const ops = diffBoards(base, next);

    assert.equal(ops.length, 2);
    assert.equal(ops[0].op, 'replace_code');
    assert.equal(ops[0].id, 'c1');
    assert.equal(ops[0].blocks[0].text, 'B');
    assert.deepEqual(ops[1], { op: 'delete_stroke', id: 's1' });
  });
});

describe('applyOps', () => {
  it('adds an entity with a generated id and links it', () => {
    const base = boardOf({});
    const { board, problems } = applyOps(base, [
      { op: 'add_block', kind: 'process', x: 0, y: 0, text: 'Start' },
      { op: 'add_block', id: 'n2', kind: 'decision', x: 0, y: 120, text: 'Done?' },
    ]);
    assert.deepEqual(problems, []);
    const start = board.blocks[0];
    assert.match(start.id, /^n/);
    assert.equal(start.w, 200);

    const linked = applyOps(board, [{ op: 'add_link', from: start.id, to: 'n2' }]);
    assert.deepEqual(linked.problems, []);
    assert.equal(linked.board.links.length, 1);
    assert.equal(linked.board.links[0].from, start.id);
  });

  it('reports missing references and leaves the board unchanged', () => {
    const base = boardOf({ blocks: [{ id: 'a', kind: 'process', x: 0, y: 0, w: 200, text: 'A' }] });
    const { board, problems } = applyOps(base, [
      { op: 'update_block', id: 'missing', text: 'x' },
      { op: 'add_link', from: 'a', to: 'missing' },
      { op: 'delete_code', id: 'nope' },
    ]);

    assert.deepEqual(idsOf(board), idsOf(base));
    assert.deepEqual(problems, [
      'operation 1 (update_block): block "missing" does not exist',
      'operation 2 (add_link): link endpoints must exist: "a" and "missing"',
      'operation 3 (delete_code): card "nope" does not exist',
    ]);
  });

  it('removes the links that touch a deleted block', () => {
    const base = boardOf({
      blocks: [
        { id: 'a', kind: 'process', x: 0, y: 0, w: 200, text: 'A' },
        { id: 'b', kind: 'process', x: 0, y: 100, w: 200, text: 'B' },
      ],
      links: [{ id: 'e1', from: 'a', to: 'b' }],
    });
    const { board, problems } = applyOps(base, [{ op: 'delete_block', id: 'a' }]);

    assert.deepEqual(problems, []);
    assert.deepEqual(idsOf(board), { blocks: ['b'], links: [], codes: [], strokes: [] });
  });

  it("applies one writer's diff without dropping another writer's edits", () => {
    const base = boardOf({ blocks: [{ id: 'a', kind: 'process', x: 0, y: 0, w: 200, text: 'A' }] });
    const mine = boardOf({
      blocks: [
        { id: 'a', kind: 'process', x: 0, y: 0, w: 200, text: 'A' },
        { id: 'b', kind: 'note', x: 0, y: 100, w: 180, text: 'Mine' },
      ],
    });
    const theirs = boardOf({
      blocks: [
        { id: 'a', kind: 'process', x: 0, y: 0, w: 200, text: 'A' },
        { id: 'm', kind: 'note', x: 300, y: 100, w: 180, text: 'Model' },
      ],
    });

    const { board } = applyOps(theirs, diffBoards(base, mine));
    assert.deepEqual(idsOf(board).blocks, ['a', 'm', 'b']);
  });

  it('adds and removes strokes and replaces a code tree', () => {
    const base = boardOf({
      codes: [{ id: 'c1', blocks: [{ id: 'b1', type: 'action', text: 'old' }] }],
    });
    const added = applyOps(base, [
      { op: 'add_stroke', id: 's1', points: [0, 0, 10, 10, 20, 0], width: 4 },
      { op: 'replace_code', id: 'c1', blocks: [{ id: 'b2', type: 'action', text: 'new' }] },
    ]);

    assert.deepEqual(added.problems, []);
    assert.deepEqual(added.board.strokes, [{ id: 's1', points: [0, 0, 10, 10, 20, 0], width: 4 }]);
    assert.deepEqual(added.board.codes[0].blocks, [{ id: 'b2', type: 'action', text: 'new' }]);

    const removed = applyOps(added.board, [
      { op: 'delete_stroke', id: 's1' },
      { op: 'delete_code', id: 'c1' },
    ]);
    assert.deepEqual(removed.problems, []);
    assert.deepEqual(removed.board.strokes, []);
    assert.deepEqual(removed.board.codes, []);
  });

  it('deletes a link without touching its blocks', () => {
    const base = boardOf({
      blocks: [
        { id: 'a', kind: 'process', x: 0, y: 0, w: 200, text: 'A' },
        { id: 'b', kind: 'process', x: 0, y: 120, w: 200, text: 'B' },
      ],
      links: [{ id: 'e1', from: 'a', to: 'b' }],
    });
    const { board, problems } = applyOps(base, [{ op: 'delete_link', id: 'e1' }]);

    assert.deepEqual(problems, []);
    assert.deepEqual(idsOf(board), { blocks: ['a', 'b'], links: [], codes: [], strokes: [] });
  });

  it('rejects every invalid operation and keeps the board unchanged', () => {
    const base = boardOf({
      blocks: [
        { id: 'a', kind: 'process', x: 0, y: 0, w: 200, text: 'A' },
        { id: 'b', kind: 'process', x: 0, y: 120, w: 200, text: 'B' },
      ],
      links: [{ id: 'e1', from: 'a', to: 'b' }],
      codes: [{ id: 'c1', blocks: [{ id: 'b1', type: 'action', text: 'old' }] }],
      strokes: [{ id: 's1', points: [0, 0, 1, 1], width: 2 }],
    });
    const { board, problems } = applyOps(base, [
      { op: 'add_block', id: 'n1', kind: 'unknown', text: 'x' },
      { op: 'add_block', id: 'n2', kind: 'process', text: 5 },
      { op: 'add_block', id: 'a', kind: 'note', text: 'duplicate id' },
      null,
      { op: 'add_stroke', id: 's1', points: [0, 0, 10] },
      { op: 'add_stroke', id: 's2', points: new Array(8004).fill(0) },
      { op: 'add_stroke', id: 's1', points: [0, 0, 10, 10] },
      { op: 'add_link', id: 'e2', from: 'a', to: 'a' },
      { op: 'add_link', id: 'e3', from: 'a', to: 'b' },
      { op: 'add_link', id: 'e1', from: 'b', to: 'a' },
      { op: 'delete_link', id: 'missing' },
      { op: 'replace_code', id: 'c1', blocks: 'not a tree' },
      { op: 'rotate_block', id: 'a' },
    ]);

    assert.deepEqual(idsOf(board), idsOf(base));
    assert.equal(problems.length, 13);
    assert.match(problems[0], /kind must be process, decision, or note/);
    assert.match(problems[1], /text must be a string/);
    assert.match(problems[2], /block "a" already exists/);
    assert.match(problems[3], /not an object/);
    assert.match(problems[4], /points must be a flat list of coordinates/);
    assert.match(problems[5], /points must be a flat list of coordinates/);
    assert.match(problems[6], /stroke "s1" already exists/);
    assert.match(problems[7], /from and to must name two different blocks/);
    assert.match(problems[8], /that link already exists/);
    assert.match(problems[9], /link "e1" already exists/);
    assert.match(problems[10], /link "missing" does not exist/);
    assert.match(problems[11], /blocks must be an array/);
    assert.match(problems[12], /unknown op/);
  });
});
