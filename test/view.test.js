import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeBoard } from '../board.js';
import { renderBoardSvg } from '../view.js';
import { sampleBoard } from './sample-board.js';

function plainText(svg) {
  return svg.replaceAll(/<[^>]*>/g, '');
}

describe('board svg rendering', () => {
  it('draws cards, links, pseudocode, and strokes', () => {
    const board = normalizeBoard(sampleBoard());
    board.blocks.push({ id: 'x', kind: 'note', x: 0, y: 400, w: 200, text: 'a < b & c' });
    board.codes.push(
      {
        id: 'c2',
        x: 320,
        y: 200,
        w: 300,
        blocks: [{ id: 'f1', type: 'function', name: 'main()', body: [{ id: 'a1', type: 'action', text: 'A = 1' }] }],
      },
      {
        id: 'c3',
        x: 320,
        y: 460,
        w: 300,
        blocks: [{ id: 'l1', type: 'loop', cond: '3 times', body: [{ id: 'a2', type: 'action', text: 'again' }] }],
      },
    );
    const svg = renderBoardSvg(board);
    const text = plainText(svg);

    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(text.includes('Receive request'));
    assert.ok(text.includes('IF valid THEN'));
    assert.ok(text.includes('FUNCTION main()'));
    assert.ok(text.includes('WHILE 3 times'));
    assert.ok(text.includes('A = 1'));
    assert.ok(text.includes('again'));
    assert.ok(svg.includes('<polyline points="0,0 40,10 80,0"'));
    assert.ok(svg.includes('marker-end="url(#ib-arrow)"'));
    assert.ok(svg.includes('a &lt; b &amp; c'));
    assert.ok(!svg.includes('+ ELSE'), 'editor-only add affordances stay out of the model image');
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
});
