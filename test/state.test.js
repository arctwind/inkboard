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

function createStore(initial = null, { failWrites = 0 } = {}) {
  const writes = [];
  const timers = new Map();
  let nextHandle = 0;
  let attempts = 0;
  const store = createBoardState({
    read: () => initial,
    write: (file, board) => {
      attempts += 1;
      if (attempts <= failWrites) throw new Error('disk is busy');
      writes.push({ file, board });
    },
    schedule: (callback, ms) => {
      const handle = ++nextHandle;
      timers.set(handle, { callback, ms });
      return handle;
    },
    cancel: (handle) => timers.delete(handle),
    idleMs: 10,
    maxDelayMs: 100,
  });
  function fire(ms) {
    const due = [...timers].filter(([, timer]) => timer.ms === ms);
    for (const [handle, timer] of due) {
      timers.delete(handle);
      timer.callback();
    }
  }
  return { store, writes, timers, fire, attempts: () => attempts };
}

describe('board state store', () => {
  it('keeps an edit in memory until the idle flush fires', () => {
    const { store, writes, fire } = createStore();
    const applied = store.apply(FILE, () => boardWith('first'));

    assert.equal(applied.changed, true);
    assert.equal(applied.rev, 1);
    assert.equal(writes.length, 0);
    assert.equal(store.get(FILE).board.blocks[0].text, 'first');

    fire(10);
    assert.equal(writes.length, 1);
    assert.equal(writes[0].board.blocks[0].text, 'first');
  });

  it('writes a burst of edits no later than the maximum delay', () => {
    const { store, writes, fire } = createStore();
    store.apply(FILE, () => boardWith('one'));
    store.apply(FILE, () => boardWith('two'));

    assert.equal(writes.length, 0);
    fire(100);
    assert.equal(writes.length, 1);
    assert.equal(writes[0].board.blocks[0].text, 'two');
  });

  it('retries a failed write instead of dropping the edit', () => {
    const { store, writes, timers, fire, attempts } = createStore(null, { failWrites: 1 });
    store.apply(FILE, () => boardWith('kept'));

    fire(10);
    assert.equal(attempts(), 1);
    assert.equal(writes.length, 0);
    assert.equal(timers.size, 1);

    fire(100);
    assert.equal(attempts(), 2);
    assert.equal(writes.length, 1);
    assert.equal(writes[0].board.blocks[0].text, 'kept');
    assert.equal(timers.size, 0);
  });

  it('leaves an identical board at the same revision and schedules nothing', () => {
    const { store, writes, timers } = createStore(boardWith('same'));
    const applied = store.apply(FILE, () => boardWith('same'));

    assert.equal(applied.changed, false);
    assert.equal(applied.rev, 0);
    assert.equal(timers.size, 0);
    assert.equal(writes.length, 0);
  });

  it('flushes the last edit and cancels timers on dispose', () => {
    const { store, writes, timers } = createStore();
    store.apply(FILE, () => boardWith('pending'));

    store.dispose();
    assert.equal(writes.length, 1);
    assert.equal(writes[0].board.blocks[0].text, 'pending');
    assert.equal(timers.size, 0);
  });
});
