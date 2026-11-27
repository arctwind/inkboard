import sharp from 'sharp';
import { SHEET_HALF } from './board.js';

const TEXT = { size: 12, line: 18, padX: 12, padY: 10 };
const DIAMOND_PAD = 26;
const SHEET_SIZE = SHEET_HALF * 2;
const IMAGE_PIXELS = 2048;
const INK = '#1f2328';
const CARD_FILL = '#f6f8fa';
const CARD_BORDER = '#d0d7de';
const NOTE_FILL = '#fff8c5';
const NOTE_BORDER = '#d4a72c';
const LINK_COLOR = '#57606a';
const SANS = 'Noto Sans, sans-serif';
const CODE = { row: 30, slot: 18, gap: 0, spine: 14, footer: 10, stackPad: 0, elseAdd: 20 };
const CODE_ACCENT = { action: '#1971c2', if: '#e8590c', loop: '#9c36b5', function: '#2f9e44' };
const CODE_PAPER = { action: '#74c0fc', if: '#ffc078', loop: '#d0bfff', function: '#8ce99a' };
const CODE_SPINE_MIX = 0.2;
const CODE_SEP_MIX = 0.4;

function mixHex(from, to, amount) {
  const parse = (value) => [1, 3, 5].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
  const [a, b] = [parse(from), parse(to)];
  const channels = a.map((channel, index) => Math.round(channel + (b[index] - channel) * amount));
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function codeTone(type) {
  const accent = CODE_ACCENT[type];
  const paper = CODE_PAPER[type];
  return { paper, key: accent, spine: mixHex(paper, accent, CODE_SPINE_MIX), sep: mixHex(paper, accent, CODE_SEP_MIX) };
}

function charWidth(character) {
  const code = character.codePointAt(0);
  if (code >= 0x1100 && (code <= 0x115f || code >= 0x2e80)) return TEXT.size;
  if (character === ' ') return TEXT.size * 0.3;
  return TEXT.size * 0.56;
}

function wrapLines(text, width) {
  const lines = [];
  for (const paragraph of String(text ?? '').split('\n')) {
    if (paragraph === '') {
      lines.push('');
      continue;
    }
    let current = '';
    let used = 0;
    for (const character of paragraph) {
      const step = charWidth(character);
      if (used + step > width && used > 0) {
        lines.push(current);
        current = '';
        used = 0;
      }
      current += character;
      used += step;
    }
    lines.push(current);
  }
  return lines;
}

export function blockHeight(block) {
  const inset = block.kind === 'decision' ? DIAMOND_PAD : TEXT.padX;
  const usable = Math.max(24, block.w - inset * 2);
  const lines = wrapLines(block.text, usable).length;
  if (block.kind === 'decision') return Math.max(88, lines * TEXT.line + DIAMOND_PAD * 2);
  return Math.max(44, lines * TEXT.line + TEXT.padY * 2);
}

function codeBlockHeight(block) {
  if (block.type === 'action') return CODE.row;
  if (block.type === 'if') {
    const elsePart = block.else !== null ? CODE.row + codeStackHeight(block.else) : CODE.elseAdd;
    return CODE.row + codeStackHeight(block.then) + elsePart + CODE.footer;
  }
  return CODE.row + codeStackHeight(block.body) + CODE.footer;
}

function codeStackHeight(blocks) {
  let height = CODE.stackPad * 2 + (blocks.length === 0 ? CODE.slot : 0);
  for (const block of blocks) height += codeBlockHeight(block) + CODE.gap;
  return height;
}

export function codeHeight(code) {
  return codeStackHeight(code.blocks);
}

function fitText(text, width) {
  const value = String(text ?? '') || '…';
  let used = 0;
  let end = 0;
  for (const character of value) {
    const step = charWidth(character);
    if (used + step > width) break;
    used += step;
    end += character.length;
  }
  return end < value.length ? `${value.slice(0, Math.max(0, end - 1))}…` : value;
}

function escapeXml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function textLines(lines, x, y, options) {
  const anchor = options.center ? 'middle' : 'start';
  const spans = lines
    .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : TEXT.line}">${escapeXml(line)}</tspan>`)
    .join('');
  return `<text x="${x}" y="${y}" font-family="${SANS}" font-size="${TEXT.size}" `
    + `fill="${INK}" text-anchor="${anchor}" xml:space="preserve">${spans}</text>`;
}

function linkPath(from, to) {
  const fromHeight = blockHeight(from);
  const toHeight = blockHeight(to);
  const ax = from.x + from.w / 2;
  const ay = from.y + fromHeight / 2;
  const bx = to.x + to.w / 2;
  const by = to.y + toHeight / 2;
  const dx = bx - ax;
  const dy = by - ay;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const direction = dx >= 0 ? 1 : -1;
    const startX = from.x + (direction > 0 ? from.w : 0);
    const endX = to.x + (direction > 0 ? 0 : to.w);
    const curve = Math.max(36, Math.abs(endX - startX) * 0.5);
    return `M ${startX} ${ay} C ${startX + direction * curve} ${ay}, ${endX - direction * curve} ${by}, ${endX} ${by}`;
  }
  const direction = dy >= 0 ? 1 : -1;
  const startY = from.y + (direction > 0 ? fromHeight : 0);
  const endY = to.y + (direction > 0 ? 0 : toHeight);
  const curve = Math.max(36, Math.abs(endY - startY) * 0.5);
  return `M ${ax} ${startY} C ${ax} ${startY + direction * curve}, ${bx} ${endY - direction * curve}, ${bx} ${endY}`;
}

export function renderBoardSvg(board) {
  const byId = new Map(board.blocks.map((block) => [block.id, block]));
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${IMAGE_PIXELS}" height="${IMAGE_PIXELS}" `
      + `viewBox="${-SHEET_HALF} ${-SHEET_HALF} ${SHEET_SIZE} ${SHEET_SIZE}">`,
    `<rect x="${-SHEET_HALF}" y="${-SHEET_HALF}" width="${SHEET_SIZE}" height="${SHEET_SIZE}" fill="#ffffff"/>`,
    `<defs><marker id="ib-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">`
      + `<path d="M 0 0 L 10 5 L 0 10 z" fill="${LINK_COLOR}"/></marker></defs>`,
  ];
  for (const link of board.links) {
    const from = byId.get(link.from);
    const to = byId.get(link.to);
    if (from === undefined || to === undefined) continue;
    parts.push(`<path d="${linkPath(from, to)}" fill="none" stroke="${LINK_COLOR}" stroke-width="1.6" marker-end="url(#ib-arrow)"/>`);
  }
  for (const block of board.blocks) {
    const blockHeightValue = blockHeight(block);
    const lines = wrapLines(block.text, Math.max(24, block.w - (block.kind === 'decision' ? DIAMOND_PAD : TEXT.padX) * 2));
    if (block.kind === 'decision') {
      const cx = block.x + block.w / 2;
      const cy = block.y + blockHeightValue / 2;
      parts.push(`<polygon points="${cx},${block.y + 1} ${block.x + block.w - 1},${cy} ${cx},${block.y + blockHeightValue - 1} ${block.x + 1},${cy}" `
        + `fill="${CARD_FILL}" stroke="${CARD_BORDER}" stroke-width="1"/>`);
      const textTop = block.y + (blockHeightValue - lines.length * TEXT.line) / 2;
      parts.push(textLines(lines, cx, textTop + TEXT.size, { center: true }));
    } else {
      const fill = block.kind === 'note' ? NOTE_FILL : CARD_FILL;
      const border = block.kind === 'note' ? NOTE_BORDER : CARD_BORDER;
      parts.push(`<rect x="${block.x}" y="${block.y}" width="${block.w}" height="${blockHeightValue}" rx="10" fill="${fill}" stroke="${border}" stroke-width="1"/>`);
      parts.push(textLines(lines, block.x + TEXT.padX, block.y + TEXT.padY + TEXT.size, {}));
    }
  }
  for (const code of board.codes) {
    parts.push(...renderCodeCard(code));
  }
  for (const stroke of board.strokes) {
    const points = [];
    for (let index = 0; index + 1 < stroke.points.length; index += 2) {
      points.push(`${stroke.points[index]},${stroke.points[index + 1]}`);
    }
    parts.push(`<polyline points="${points.join(' ')}" fill="none" stroke="${INK}" stroke-width="${stroke.width}" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  parts.push('</svg>');
  return parts.join('\n');
}

function codeLabel(block) {
  if (block.type === 'if') return ['IF', `${block.cond || '…'} THEN`];
  if (block.type === 'function') return ['FUNCTION', block.name || '…'];
  return ['REPEAT', block.cond || '…'];
}

function codeText(x, y, keyword, value, tone, width) {
  const hidden = keyword === null ? 0 : keyword.length * 2 + 6;
  const text = escapeXml(fitText(value, width - 18 - hidden));
  const key = keyword === null ? '' : `<tspan font-weight="600" fill="${tone.key}">${escapeXml(keyword)}</tspan>`;
  return `<text x="${x}" y="${y}" font-family="${SANS}" font-size="${TEXT.size}" fill="${INK}" xml:space="preserve">${key}`
    + `<tspan>${keyword === null ? '' : ' '}${text}</tspan></text>`;
}

function renderCodeStack(blocks, x, y, width, nested, separator) {
  const parts = [];
  let cursor = y + CODE.stackPad;
  blocks.forEach((block, index) => {
    parts.push(...renderCodeBlock(block, x, cursor, width, nested));
    const height = codeBlockHeight(block);
    if (nested && index < blocks.length - 1) {
      parts.push(`<rect x="${x}" y="${cursor + height - 1}" width="${width}" height="1" fill="${separator}"/>`);
    }
    cursor += height + CODE.gap;
  });
  return parts;
}

function renderCodeBlock(block, x, y, width, nested) {
  const height = codeBlockHeight(block);
  const tone = codeTone(block.type);
  const parts = [];
  const outline = !nested
    ? `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="${tone.key}" stroke-width="1"/>`
    : '';
  if (!nested) {
    parts.push(`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${tone.paper}"/>`);
  }
  if (block.type === 'action') {
    parts.push(codeText(x + 9, y + CODE.row / 2 + 4, 'ACTION', block.text, tone, width));
    if (outline !== '') parts.push(outline);
    return parts;
  }
  const [keyword, value] = codeLabel(block);
  parts.push(codeText(x + 9, y + CODE.row / 2 + 4, keyword, value, tone, width));
  let cursor = y + CODE.row;
  const sections = block.type === 'if'
    ? [{ blocks: block.then }, ...(block.else !== null ? [{ label: 'ELSE', blocks: block.else }] : [])]
    : [{ blocks: block.body }];
  for (const section of sections) {
    if (section.label !== undefined) {
      parts.push(`<text x="${x + 9}" y="${cursor + CODE.row / 2 + 4}" font-family="${SANS}" font-size="${TEXT.size}" font-weight="600" fill="${tone.key}">${section.label}</text>`);
      cursor += CODE.row;
    }
    const innerHeight = codeStackHeight(section.blocks);
    parts.push(`<rect x="${x}" y="${cursor}" width="${CODE.spine}" height="${innerHeight}" fill="${tone.spine}"/>`);
    parts.push(...renderCodeStack(section.blocks, x + CODE.spine, cursor, width - CODE.spine, true, tone.sep));
    cursor += innerHeight;
  }
  if (outline !== '') parts.push(outline);
  return parts;
}

function renderCodeCard(code) {
  return renderCodeStack(code.blocks, code.x, code.y, code.w, false);
}

export async function rasterizeBoard(board) {
  const svg = renderBoardSvg(board);
  const image = sharp(Buffer.from(svg));
  const metadata = await image.metadata();
  const data = await image.png().toBuffer();
  return { data, width: metadata.width ?? 1, height: metadata.height ?? 1 };
}
