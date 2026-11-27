export function sampleBoard() {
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
