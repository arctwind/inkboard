import { normalizeBoard } from './board.js';

export const IDLE_FLUSH_MS = 1000;
export const MAX_FLUSH_DELAY_MS = 5000;

export function createBoardState({
  read,
  write,
  schedule = (callback, ms) => {
    const handle = setTimeout(callback, ms);
    handle.unref?.();
    return handle;
  },
  cancel = (handle) => clearTimeout(handle),
  idleMs = IDLE_FLUSH_MS,
  maxDelayMs = MAX_FLUSH_DELAY_MS,
}) {
  const entries = new Map();

  function entryOf(file) {
    let entry = entries.get(file);
    if (entry !== undefined) return entry;
    entry = {
      board: normalizeBoard(read(file)),
      rev: 0,
      dirty: false,
      idle: null,
      max: null,
    };
    entries.set(file, entry);
    return entry;
  }

  function clearTimers(entry) {
    if (entry.idle !== null) {
      cancel(entry.idle);
      entry.idle = null;
    }
    if (entry.max !== null) {
      cancel(entry.max);
      entry.max = null;
    }
  }

  function flush(file) {
    const entry = entryOf(file);
    clearTimers(entry);
    if (!entry.dirty) return entry.board;
    write(file, entry.board);
    entry.dirty = false;
    return entry.board;
  }

  function scheduleFlush(file, entry) {
    if (entry.idle !== null) cancel(entry.idle);
    entry.idle = schedule(() => {
      entry.idle = null;
      flushQuietly(file);
    }, idleMs);
    if (entry.max === null) {
      entry.max = schedule(() => {
        entry.max = null;
        flushQuietly(file);
      }, maxDelayMs);
    }
  }

  function flushQuietly(file) {
    const entry = entryOf(file);
    try {
      flush(file);
    } catch {
      if (entry.max !== null) return;
      entry.max = schedule(() => {
        entry.max = null;
        flushQuietly(file);
      }, maxDelayMs);
    }
  }

  return {
    get(file) {
      const entry = entryOf(file);
      return { board: entry.board, rev: entry.rev };
    },
    apply(file, updater) {
      const entry = entryOf(file);
      const next = normalizeBoard(typeof updater === 'function' ? updater(entry.board) : updater);
      if (JSON.stringify(next) === JSON.stringify(entry.board)) {
        return { board: entry.board, rev: entry.rev, changed: false };
      }
      entry.board = next;
      entry.rev += 1;
      entry.dirty = true;
      scheduleFlush(file, entry);
      return { board: entry.board, rev: entry.rev, changed: true };
    },
    flush,
    flushAll() {
      for (const file of entries.keys()) flush(file);
    },
    dispose() {
      for (const [file, entry] of entries) {
        clearTimers(entry);
        flush(file);
      }
      entries.clear();
    },
  };
}
