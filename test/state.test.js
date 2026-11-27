import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBoardState } from '../state.js';

const FILE = '/board.json';

function boardWith(text) {
  return {
    blocks: [{ id: 'a', kind: 'process', x: 0, y: 0, w: 200, text }],
    links: [],
    codes: [],
    strokes: [],
  };
}

function createStore(initial = null) {
  const writes = [];
  const timers = [];
  const cancelled = new Set();
  const store = createBoardState({
    read: () => initial,
    write: (file, board) => {
      writes.push({ file, board });
    },
    schedule: (callback) => {
      timers.push(callback);
      return timers.length - 1;
    },
    cancel: (handle) => cancelled.add(handle),
    idleMs: 10,
    maxDelayMs: 100,
  });
  return { store, writes, timers, cancelled };
}

describe('board state store', () => {
  it('keeps an edit in memory until the idle flush fires', () => {
    const { store, writes, timers } = createStore();
    const applied = store.apply(FILE, () => boardWith('first'));

    assert.equal(applied.changed, true);
    assert.equal(applied.rev, 1);
    assert.equal(writes.length, 0);
    assert.equal(store.get(FILE).board.blocks[0].text, 'first');

    timers[0]();
    assert.equal(writes.length, 1);
    assert.equal(writes[0].board.blocks[0].text, 'first');
  });

  it('writes a burst of edits no later than the maximum delay', () => {
    const { store, writes, timers } = createStore();
    store.apply(FILE, () => boardWith('one'));
    store.apply(FILE, () => boardWith('two'));

    assert.equal(writes.length, 0);
    assert.equal(timers.length, 3);
    timers[1]();
    assert.equal(writes.length, 1);
    assert.equal(writes[0].board.blocks[0].text, 'two');
  });

  it('leaves an identical board at the same revision and schedules nothing', () => {
    const { store, writes, timers } = createStore(boardWith('same'));
    const applied = store.apply(FILE, () => boardWith('same'));

    assert.equal(applied.changed, false);
    assert.equal(applied.rev, 0);
    assert.equal(timers.length, 0);
    assert.equal(writes.length, 0);
  });

  it('flushes the last edit and cancels timers on dispose', () => {
    const { store, writes, cancelled } = createStore();
    store.apply(FILE, () => boardWith('pending'));

    store.dispose();
    assert.equal(writes.length, 1);
    assert.equal(writes[0].board.blocks[0].text, 'pending');
    assert.equal(cancelled.size > 0, true);
  });
});
