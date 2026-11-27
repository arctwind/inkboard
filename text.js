import { boardIsEmpty } from './board.js';

function readingOrder(cards) {
  return [...cards].sort((left, right) => left.y - right.y || left.x - right.x);
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function yamlScalar(text, indent) {
  if (!text.includes('\n')) return JSON.stringify(text);
  const clipped = text.endsWith('\n') ? text.slice(0, -1) : text;
  const marker = text.endsWith('\n') ? '|' : '|-';
  const lines = clipped.split('\n').map((line) => `${indent}  ${line}`);
  return `${marker}\n${lines.join('\n')}`;
}

function cardEntries(cards, indent, withKind) {
  const lines = [];
  for (const card of cards) {
    lines.push(`${indent}- id: ${JSON.stringify(card.id)}`);
    if (withKind) lines.push(`${indent}  kind: ${card.kind}`);
    lines.push(`${indent}  text: ${yamlScalar(card.text, `${indent}  `)}`);
  }
  return lines;
}

function pseudocode(blocks, indent) {
  const lines = [];
  for (const block of blocks) {
    if (block.type === 'action') {
      lines.push(indent + (block.text || '…'));
    } else if (block.type === 'if') {
      lines.push(`${indent}IF ${block.cond || '…'} THEN`);
      lines.push(...pseudocode(block.then, `${indent}  `));
      if (block.else !== null && block.else.length > 0) {
        lines.push(`${indent}ELSE`);
        lines.push(...pseudocode(block.else, `${indent}  `));
      }
      lines.push(`${indent}END`);
    } else if (block.type === 'function') {
      lines.push(`${indent}FUNCTION ${block.name || '…'}`);
      lines.push(...pseudocode(block.body, `${indent}  `));
      lines.push(`${indent}END`);
    } else {
      lines.push(`${indent}REPEAT ${block.cond || '…'}`);
      lines.push(...pseudocode(block.body, `${indent}  `));
      lines.push(`${indent}END`);
    }
  }
  return lines;
}

function codeEntries(codes, indent) {
  const lines = [];
  for (const code of codes) {
    lines.push(`${indent}- id: ${JSON.stringify(code.id)}`);
    const text = pseudocode(code.blocks, '').join('\n');
    lines.push(`${indent}  text: ${yamlScalar(text, `${indent}  `)}`);
  }
  return lines;
}

export function renderBoardText(board) {
  if (boardIsEmpty(board)) return 'The board is empty.';
  const header = `Thinking board: ${plural(board.blocks.length, 'block')}, ${plural(board.links.length, 'link')}, `
    + `${plural(board.codes.length, 'pseudocode block')}, ${plural(board.strokes.length, 'pen stroke')}.`;
  const lines = [header];
  if (board.strokes.length > 0) {
    lines.push('Pen strokes are freehand drawings; call inkboard_view to see them.');
  }
  if (board.blocks.length > 0) {
    lines.push('blocks:', ...cardEntries(readingOrder(board.blocks), '  ', true));
  }
  if (board.links.length > 0) {
    lines.push('links:');
    for (const link of board.links) {
      lines.push(`  - from: ${JSON.stringify(link.from)}`, `    to: ${JSON.stringify(link.to)}`);
    }
  }
  if (board.codes.length > 0) {
    lines.push('code:', ...codeEntries(readingOrder(board.codes), '  '));
  }
  return lines.join('\n');
}

export function renderBoardPointer(board) {
  if (boardIsEmpty(board)) return '';
  return 'The user maintains a thinking board in the right sidebar: '
    + `${plural(board.blocks.length, 'block')}, ${plural(board.links.length, 'link')}, `
    + `${plural(board.codes.length, 'pseudocode block')}, ${plural(board.strokes.length, 'pen stroke')}. `
    + 'It carries the user\'s own plan and intent. Read its blocks and pseudocode with inkboard_read; '
    + 'see its pen drawings with inkboard_view.';
}
