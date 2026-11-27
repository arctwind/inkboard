import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeBoard } from '../board.js';
import { renderBoardPointer, renderBoardText } from '../text.js';
import { sampleBoard } from './sample-board.js';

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

  it('writes every pseudocode block type as structured text', () => {
    const text = renderBoardText(normalizeBoard({
      codes: [{
        id: 'c1',
        blocks: [
          { id: 'a1', type: 'action', text: 'start' },
          {
            id: 'i1',
            type: 'if',
            cond: 'valid',
            then: [{ id: 'a2', type: 'action', text: 'ship' }],
            else: [{ id: 'a3', type: 'action', text: 'reject' }],
          },
          { id: 'l1', type: 'loop', cond: '3 times', body: [{ id: 'a4', type: 'action', text: 'retry' }] },
          { id: 'f1', type: 'function', name: 'main()', body: [{ id: 'a5', type: 'action', text: 'A = 1' }] },
        ],
      }],
    }));

    assert.ok(text.includes('start'));
    assert.ok(text.includes('IF valid THEN'));
    assert.ok(text.includes('ELSE'));
    assert.ok(text.includes('WHILE 3 times'));
    assert.ok(text.includes('FUNCTION main()'));
    assert.ok(text.includes('retry'));
    assert.ok(text.includes('A = 1'));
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
