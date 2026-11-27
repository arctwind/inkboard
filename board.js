export const BOARD_VERSION = 2;
export const MAX_BLOCKS = 500;
export const MAX_LINKS = 1000;
export const MAX_CODES = 100;
export const MAX_CODE_BLOCKS = 200;
export const MAX_CODE_DEPTH = 8;
export const MAX_FIELD_TEXT = 500;
export const MAX_STROKES = 4000;
export const MAX_STROKE_POINTS = 4000;
export const MAX_TOTAL_POINTS = 200000;
export const MAX_TEXT = 4000;
export const MAX_ID = 64;
export const SHEET_HALF = 1024;
export const MIN_WIDTH = 120;
export const MAX_WIDTH = 480;
export const DEFAULT_WIDTH = 200;
export const MIN_CODE_WIDTH = 240;
export const MAX_CODE_WIDTH = 640;
export const DEFAULT_CODE_WIDTH = 300;
export const MIN_STROKE_WIDTH = 0.5;
export const MAX_STROKE_WIDTH = 24;
export const DEFAULT_STROKE_WIDTH = 2.5;
export const BLOCK_KINDS = new Set(['process', 'decision', 'note']);
export const CODE_BLOCK_TYPES = new Set(['action', 'if', 'loop', 'function']);

export function clampNumber(value, min, max, fallback) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function readId(value) {
  return typeof value === 'string' && value !== '' ? value.slice(0, MAX_ID) : null;
}

function normalizeCards(rawItems, limit, minWidth, maxWidth, defaultWidth, maxText, kinds) {
  const cards = [];
  const ids = new Set();
  for (const item of Array.isArray(rawItems) ? rawItems : []) {
    if (cards.length >= limit) break;
    if (item === null || typeof item !== 'object') continue;
    const id = readId(item.id);
    if (id === null || ids.has(id)) continue;
    const card = {
      id,
      x: clampNumber(item.x, -SHEET_HALF, SHEET_HALF, 0),
      y: clampNumber(item.y, -SHEET_HALF, SHEET_HALF, 0),
      w: clampNumber(item.w, minWidth, maxWidth, defaultWidth),
      text: typeof item.text === 'string' ? item.text.slice(0, maxText) : '',
    };
    if (kinds !== undefined) card.kind = kinds.has(item.kind) ? item.kind : 'process';
    cards.push(card);
    ids.add(id);
  }
  return { cards, ids };
}

function fieldText(value) {
  return typeof value === 'string' ? value.slice(0, MAX_FIELD_TEXT) : '';
}

function normalizeCodeBlocks(rawBlocks, depth, budget) {
  const blocks = [];
  const ids = new Set();
  if (depth > MAX_CODE_DEPTH) return blocks;
  for (const item of Array.isArray(rawBlocks) ? rawBlocks : []) {
    if (budget.left <= 0) break;
    if (item === null || typeof item !== 'object') continue;
    const id = readId(item.id);
    if (id === null || ids.has(id)) continue;
    if (!CODE_BLOCK_TYPES.has(item.type)) continue;
    budget.left -= 1;
    ids.add(id);
    if (item.type === 'action') {
      blocks.push({ id, type: 'action', text: fieldText(item.text) });
      continue;
    }
    if (item.type === 'if') {
      const then = normalizeCodeBlocks(item.then, depth + 1, budget);
      const hasElse = Array.isArray(item.else);
      blocks.push({
        id,
        type: 'if',
        cond: fieldText(item.cond),
        then,
        else: hasElse ? normalizeCodeBlocks(item.else, depth + 1, budget) : null,
      });
      continue;
    }
    if (item.type === 'function') {
      blocks.push({
        id,
        type: 'function',
        name: fieldText(item.name),
        body: normalizeCodeBlocks(item.body, depth + 1, budget),
      });
      continue;
    }
    blocks.push({ id, type: 'loop', cond: fieldText(item.cond), body: normalizeCodeBlocks(item.body, depth + 1, budget) });
  }
  return blocks;
}

function legacyCodeBlocks(text) {
  const blocks = [];
  for (const line of String(text ?? '').split('\n')) {
    if (line.trim() === '') continue;
    blocks.push({ id: `m${blocks.length}`, type: 'action', text: line.trim().slice(0, MAX_FIELD_TEXT) });
  }
  return blocks;
}

function normalizeCodes(rawCodes) {
  const codes = [];
  const ids = new Set();
  for (const item of Array.isArray(rawCodes) ? rawCodes : []) {
    if (codes.length >= MAX_CODES) break;
    if (item === null || typeof item !== 'object') continue;
    const id = readId(item.id);
    if (id === null || ids.has(id)) continue;
    ids.add(id);
    const blocks = Array.isArray(item.blocks)
      ? normalizeCodeBlocks(item.blocks, 1, { left: MAX_CODE_BLOCKS })
      : legacyCodeBlocks(item.text);
    codes.push({
      id,
      x: clampNumber(item.x, -SHEET_HALF, SHEET_HALF, 0),
      y: clampNumber(item.y, -SHEET_HALF, SHEET_HALF, 0),
      w: clampNumber(item.w, MIN_CODE_WIDTH, MAX_CODE_WIDTH, DEFAULT_CODE_WIDTH),
      blocks,
    });
  }
  return codes;
}

function normalizeLinks(rawLinks, blockIds) {
  const links = [];
  const keys = new Set();
  const ids = new Set();
  for (const item of Array.isArray(rawLinks) ? rawLinks : []) {
    if (links.length >= MAX_LINKS) break;
    if (item === null || typeof item !== 'object') continue;
    const from = readId(item.from);
    const to = readId(item.to);
    if (from === null || to === null || from === to) continue;
    if (!blockIds.has(from) || !blockIds.has(to)) continue;
    const key = `${from}\u0000${to}`;
    if (keys.has(key)) continue;
    keys.add(key);
    const requested = readId(item.id);
    let id = requested !== null && !ids.has(requested) ? requested : `e${links.length}`;
    while (ids.has(id)) id = `${id}x`;
    ids.add(id);
    links.push({ id, from, to });
  }
  return links;
}

function normalizeStrokes(rawStrokes) {
  const strokes = [];
  const ids = new Set();
  let totalPoints = 0;
  for (const item of Array.isArray(rawStrokes) ? rawStrokes : []) {
    if (strokes.length >= MAX_STROKES || totalPoints >= MAX_TOTAL_POINTS) break;
    if (item === null || typeof item !== 'object') continue;
    const id = readId(item.id);
    if (id === null || ids.has(id)) continue;
    const rawPoints = Array.isArray(item.points) ? item.points : [];
    const points = [];
    for (let index = 0; index + 1 < rawPoints.length && points.length < MAX_STROKE_POINTS; index += 2) {
      const x = rawPoints[index];
      const y = rawPoints[index + 1];
      if (typeof x !== 'number' || !Number.isFinite(x)) continue;
      if (typeof y !== 'number' || !Number.isFinite(y)) continue;
      points.push(
        Math.round(clampNumber(x, -SHEET_HALF, SHEET_HALF, 0) * 10) / 10,
        Math.round(clampNumber(y, -SHEET_HALF, SHEET_HALF, 0) * 10) / 10,
      );
    }
    if (points.length < 4) continue;
    if (totalPoints + points.length / 2 > MAX_TOTAL_POINTS) break;
    totalPoints += points.length / 2;
    ids.add(id);
    strokes.push({
      id,
      points,
      width: clampNumber(item.width, MIN_STROKE_WIDTH, MAX_STROKE_WIDTH, DEFAULT_STROKE_WIDTH),
    });
  }
  return strokes;
}

export function normalizeBoard(raw) {
  const source = raw !== null && typeof raw === 'object' ? raw : {};
  const legacy = source.version === 1 || (source.blocks === undefined && Array.isArray(source.nodes));
  const { cards: blocks, ids: blockIds } = normalizeCards(
    legacy ? source.nodes : source.blocks,
    MAX_BLOCKS, MIN_WIDTH, MAX_WIDTH, DEFAULT_WIDTH, MAX_TEXT, BLOCK_KINDS,
  );
  return {
    version: BOARD_VERSION,
    blocks,
    links: normalizeLinks(legacy ? source.edges : source.links, blockIds),
    codes: normalizeCodes(source.codes),
    strokes: normalizeStrokes(source.strokes),
  };
}

export function boardIsEmpty(board) {
  return board.blocks.length === 0 && board.codes.length === 0 && board.strokes.length === 0;
}
