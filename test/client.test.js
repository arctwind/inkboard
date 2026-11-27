import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { afterEach, describe, it } from 'node:test';
import vm from 'node:vm';
import { blockHeight, codeHeight } from '../view.js';

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8');
const SESSION = 'session';

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (tree === null || typeof tree !== 'object') return [];
  return [tree, ...nodes(tree.props?.children)];
}

function text(tree) {
  if (Array.isArray(tree)) return tree.map(text).join(' ');
  if (tree === null || tree === undefined || typeof tree === 'boolean') return '';
  return typeof tree === 'object' ? text(tree.props?.children) : String(tree);
}

function find(tree, predicate) {
  return nodes(tree).find(predicate);
}

function elementsOf(tree, className) {
  return nodes(tree).filter((element) => element.props?.className === className);
}

function sameDeps(left, right) {
  if (left === undefined || right === undefined) return false;
  return left.length === right.length && left.every((value, index) => Object.is(value, right[index]));
}

async function flush() {
  for (let index = 0; index < 16; index += 1) await Promise.resolve();
}

function pointerEvent(clientX, clientY, extra = {}) {
  return {
    button: 0,
    clientX,
    clientY,
    preventDefault() {},
    stopPropagation() {},
    target: { closest: () => null },
    ...extra,
  };
}

function cardTarget(blockId) {
  const element = {
    getAttribute: (name) => (name === 'data-board-block' ? blockId : null),
    closest: (selector) => (selector === '[data-board-card]' ? element : null),
  };
  return element;
}

function dropRow(codeId, path, index, top = 100, height = 30) {
  const element = {
    dataset: { dropCode: codeId, dropPath: JSON.stringify(path), dropIndex: String(index) },
    hasAttribute: (name) => name === 'data-drop-row',
    getBoundingClientRect: () => ({ top, height }),
  };
  element.closest = () => element;
  return element;
}

function dropStack(codeId, path, count) {
  const element = {
    dataset: { dropCode: codeId, dropPath: JSON.stringify(path), dropCount: String(count) },
    hasAttribute: (name) => name === 'data-drop-stack',
    getBoundingClientRect: () => ({ top: 0, height: 0 }),
  };
  element.closest = () => element;
  return element;
}

function fixture({ blocks = [], links = [], codes = [], strokes = [] } = {}) {
  return { version: 2, blocks, links, codes, strokes };
}

function card(id, value, extra = {}) {
  return { id, kind: 'process', x: 0, y: 0, w: 200, text: value, ...extra };
}

function segment(id, blocks, extra = {}) {
  return { id, x: 0, y: 0, w: 300, blocks, ...extra };
}

function action(id, value) {
  return { id, type: 'action', text: value };
}

function ifBlock(id, cond, then = [], otherwise = null) {
  return { id, type: 'if', cond, then, else: otherwise };
}

function loopBlock(id, cond, body = []) {
  return { id, type: 'loop', cond, body };
}

function functionBlock(id, name, body = []) {
  return { id, type: 'function', name, body };
}

const liveBoards = [];

afterEach(() => {
  while (liveBoards.length > 0) liveBoards.pop().dispose();
});

async function createBoard({ loadResult, saveResult, initialBoard = null } = {}) {
  let plugin;
  let tabDefinition;
  const loads = [];
  const saves = [];
  const timers = new Map();
  const hookSlots = [];
  const effects = [];
  const listeners = new Map();
  const openedTabs = [];
  const components = { pane: null, title: null, header: null };
  const canvasStub = {
    clientWidth: 360,
    clientHeight: 320,
    listeners: new Map(),
    addEventListener(type, handler) {
      if (!canvasStub.listeners.has(type)) canvasStub.listeners.set(type, new Set());
      canvasStub.listeners.get(type).add(handler);
    },
    removeEventListener(type, handler) {
      canvasStub.listeners.get(type)?.delete(handler);
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 320 }),
    focus() {},
  };
  let cursor = 0;
  let nextTimer = 0;
  let hit = null;

  const react = {
    createElement(type, props, ...children) {
      return { type, props: { ...props, children } };
    },
    useState(initial) {
      const slot = useSlot('state');
      if (!('value' in slot)) slot.value = typeof initial === 'function' ? initial() : initial;
      return [
        slot.value,
        (next) => {
          slot.value = typeof next === 'function' ? next(slot.value) : next;
        },
      ];
    },
    useRef(initial) {
      const slot = useSlot('ref');
      if (!('value' in slot)) slot.value = { current: initial };
      return slot.value;
    },
    useEffect(effect, deps) {
      const slot = useSlot('effect');
      slot.effect = effect;
      slot.deps = deps;
      effects.push(slot);
    },
  };

  function useSlot(kind) {
    const index = cursor++;
    if (!(index in hookSlots)) hookSlots[index] = { kind };
    if (hookSlots[index].kind !== kind) throw new Error('hook order changed');
    return hookSlots[index];
  }

  vm.runInNewContext(source, {
    AbortController,
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    setTimeout(callback) {
      timers.set(++nextTimer, callback);
      return nextTimer;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    document: {
      createElement: () => ({ dataset: {}, textContent: '', remove() {} }),
      head: { appendChild() {} },
      elementFromPoint: () => hit,
    },
    window: {
      addEventListener(type, handler) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(handler);
      },
      removeEventListener(type, handler) {
        listeners.get(type)?.delete(handler);
      },
      __ModuleLoader__: {
        load(module) {
          plugin = module.factory((name) => {
            if (name === 'react') return react;
            if (name === 'zod') {
              const stub = new Proxy(() => stub, { get: () => stub });
              return { z: stub };
            }
            throw new Error(`Unexpected module: ${name}`);
          });
        },
      },
    },
  });

  const translate = (key) => key;
  const ctx = {
    remote: {
      inkboard: {
        async load(sessionId) {
          loads.push(sessionId);
          return typeof loadResult === 'function'
            ? loadResult()
            : (loadResult ?? { ok: true, value: { board: initialBoard } });
        },
        async save(sessionId, base, board) {
          saves.push({ sessionId, base, board });
          return saveResult === undefined ? { ok: true, value: { board } } : saveResult(base, board);
        },
      },
      $mount: async () => async () => {},
    },
    locale: {
      register() {},
      bind: () => translate,
    },
    effect: (effect) => effect(),
    sidebarRightTabs: {
      register(definition) {
        tabDefinition = definition;
      },
    },
    sidebarRight: {
      openTab(kind) {
        openedTabs.push(kind);
      },
    },
    slots: {
      inject: (_name, effect) => effect(),
      register(options, value) {
        if (options.name === 'sidebar.right.pane.tab') components.pane = value;
        if (options.name === 'sidebar.right.pane.tab.title') components.title = value;
        if (options.name === 'conversation.session.header.utilities') components.header = value;
      },
    },
    inject(_names, apply) {
      apply(ctx);
      return {
        async dispose() {},
        then(resolve) {
          resolve(undefined);
        },
      };
    },
  };

  await plugin.apply(ctx);

  const board = {
    loads,
    saves,
    timers,
    openedTabs,
    components,
    tabDefinition,
    hit(value) {
      hit = value;
    },
    render() {
      cursor = 0;
      effects.length = 0;
      const tree = components.pane({ sessionId: SESSION, t: translate });
      const canvas = find(tree, (element) => element.props?.className === 'ib-canvas');
      if (canvas !== undefined) canvas.props.ref.current = canvasStub;
      return tree;
    },
    runEffects() {
      for (const slot of effects) {
        if (slot.ran === true && sameDeps(slot.deps, slot.prevDeps)) continue;
        if (typeof slot.cleanup === 'function') slot.cleanup();
        slot.cleanup = slot.effect();
        slot.prevDeps = slot.deps;
        slot.ran = true;
      }
      effects.length = 0;
    },
    runTimers() {
      const pending = [...timers.values()];
      timers.clear();
      for (const callback of pending) callback();
    },
    emit(type, event) {
      for (const handler of [...(listeners.get(type) ?? [])]) handler(event);
    },
    emitCanvas(type, event) {
      for (const handler of [...(canvasStub.listeners.get(type) ?? [])]) handler(event);
    },
    dispose() {
      for (const slot of hookSlots) {
        if (typeof slot.cleanup === 'function') slot.cleanup();
        slot.cleanup = undefined;
      }
    },
  };
  liveBoards.push(board);
  return board;
}

async function readyBoard(options) {
  const board = await createBoard(options);
  board.render();
  board.runEffects();
  await flush();
  board.render();
  board.runEffects();
  return board;
}

function step(board) {
  const tree = board.render();
  board.runEffects();
  return tree;
}

async function flushSaves(board) {
  step(board);
  board.runTimers();
  await flush();
  return step(board);
}

function latestSave(board) {
  return board.saves.at(-1);
}

function canvasOf(tree) {
  return find(tree, (element) => element.props?.className === 'ib-canvas');
}

function boardRootOf(tree) {
  return find(tree, (element) => element.props?.['data-inkboard'] !== undefined);
}

function viewOf(tree) {
  const world = find(tree, (element) => element.props?.className === 'ib-world');
  const match = /translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([-\d.]+)\)/.exec(world.props.style.transform);
  return { x: Number(match[1]), y: Number(match[2]), zoom: Number(match[3]) };
}

function clientPoint(tree, x, y) {
  const view = viewOf(tree);
  return { clientX: x * view.zoom + view.x, clientY: y * view.zoom + view.y };
}

function toolOf(tree, label) {
  return find(tree, (element) => element.props?.['data-tool'] === label);
}

function cardOf(tree, blockId) {
  return find(tree, (element) => element.props?.['data-board-block'] === blockId);
}

function codeSegments(tree) {
  return elementsOf(tree, 'ib-code');
}

function blockInputs(tree) {
  return elementsOf(tree, 'ib-block-input');
}

function codeTools(tree) {
  return nodes(tree).filter((element) => element.props?.['data-code-tool'] !== undefined);
}

function codeToolOf(tree, type) {
  return find(tree, (element) => element.props?.['data-code-tool'] === type);
}

function handles(tree) {
  return nodes(tree).filter((element) => element.props?.['data-drag-handle'] !== undefined);
}

function codeIdOf(tree) {
  return find(tree, (element) => element.props?.['data-kind'] === 'code').props['data-board-card'];
}

function focusedInput(tree) {
  for (const input of blockInputs(tree)) {
    const stub = {
      focused: false,
      focus() {
        this.focused = true;
      },
      setSelectionRange() {},
    };
    input.props.ref(stub);
    if (stub.focused) return input;
  }
  return null;
}

function selectedBlocks(tree) {
  return nodes(tree).filter(
    (element) => element.props?.['data-board-block'] !== undefined && element.props['data-selected'] === 'true',
  );
}

function clickCodeTool(board, tree, type) {
  codeToolOf(tree, type).props.onPointerDown(pointerEvent(10, 10));
  board.emit('pointerup', pointerEvent(10, 10));
}

function clickTool(board, tree, label) {
  toolOf(tree, label).props.onPointerDown(pointerEvent(10, 10));
  board.emit('pointerup', pointerEvent(10, 10));
}

function drag(board, element, { start = [10, 10], end, hit, altKey = false, shiftKey = false, afterMove } = {}) {
  if (hit !== undefined) board.hit(hit);
  element.props.onPointerDown(pointerEvent(start[0], start[1]));
  const event = pointerEvent(end[0], end[1], { altKey, shiftKey });
  board.emit('pointermove', event);
  if (afterMove !== undefined) afterMove();
  board.emit('pointerup', event);
}

function pressKey(element, key, extra = {}) {
  element.props.onKeyDown({
    key,
    target: { tagName: 'DIV' },
    preventDefault() {},
    stopPropagation() {},
    ...extra,
  });
}

function pressEnter(input) {
  pressKey(input, 'Enter');
}

function pressTab(input, shiftKey = false) {
  pressKey(input, 'Tab', { shiftKey });
}

function pressBackspace(input) {
  pressKey(input, 'Backspace');
}

function marqueeSelect(board, tree, from = [-20, -20], to = [540, 120]) {
  const start = clientPoint(tree, from[0], from[1]);
  const end = clientPoint(tree, to[0], to[1]);
  canvasOf(tree).props.onPointerDown(pointerEvent(start.clientX, start.clientY));
  board.emit('pointermove', pointerEvent(end.clientX, end.clientY));
  board.emit('pointerup', pointerEvent(end.clientX, end.clientY));
  return step(board);
}

describe('tab registration', () => {
  it('registers a keep-mounted right sidebar tab with a guide entry', async () => {
    const board = await createBoard();
    assert.equal(board.tabDefinition.id, 'inkboard');
    assert.equal(board.tabDefinition.kind, 'inkboard');
    assert.equal(board.tabDefinition.keepMounted, true);
    assert.deepEqual(Array.from(board.tabDefinition.guide, (entry) => entry.id), ['board']);
  });

  it('exposes a tab title and a header button that opens the board', async () => {
    const board = await createBoard();
    assert.equal(text(board.components.title()), 'Board');
    const button = board.components.header();
    assert.equal(button.props['aria-label'], 'Open board');
    button.props.onClick();
    assert.deepEqual(board.openedTabs, ['inkboard']);
  });

  it('defaults to English and switches the board to Chinese and back', async () => {
    const board = await readyBoard();
    let tree = step(board);
    assert.ok(text(tree).includes('The board is empty'));
    const lang = () => find(tree, (element) => element.props?.className === 'ib-lang');
    assert.equal(text(lang()), '中文');

    lang().props.onClick();
    tree = step(board);
    assert.ok(text(tree).includes('画板还是空的'));
    assert.equal(text(lang()), 'English');

    lang().props.onClick();
    tree = step(board);
    assert.ok(text(tree).includes('The board is empty'));
    assert.equal(text(lang()), '中文');
  });
});

describe('cards and connections', () => {
  it('loads an empty board and invites the first card', async () => {
    const board = await readyBoard();
    const tree = step(board);
    assert.ok(text(tree).includes('The board is empty'));
    assert.ok(text(tree).includes('Double-click to add a card'));
  });

  it('adds a card, edits its text, and saves it', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickTool(board, tree, 'tool.addProcess');
    tree = step(board);

    const input = find(tree, (element) => element.props?.className === 'ib-input');
    assert.ok(input);
    assert.equal(input.props.value, '');
    input.props.onChange({ target: { value: 'Ship it' } });
    tree = step(board);
    assert.equal(find(tree, (element) => element.props?.className === 'ib-input').props.value, 'Ship it');
    find(tree, (element) => element.props?.className === 'ib-input').props.onBlur();
    await flushSaves(board);

    assert.equal(board.saves.length, 1);
    assert.equal(board.saves[0].sessionId, SESSION);
    assert.equal(board.saves[0].board.blocks.length, 1);
    assert.equal(board.saves[0].board.blocks[0].kind, 'process');
    assert.equal(board.saves[0].board.blocks[0].text, 'Ship it');
  });

  it('places a card at the drop point without requiring text', async () => {
    const board = await readyBoard();
    let tree = step(board);
    for (const label of ['tool.addProcess', 'tool.addDecision', 'tool.addNote']) {
      drag(board, toolOf(tree, label), { start: [10, 10], end: [120, 120], hit: null });
      tree = step(board);
    }
    await flushSaves(board);

    const blocks = latestSave(board).board.blocks;
    assert.deepEqual(Array.from(blocks, (block) => block.kind), ['process', 'decision', 'note']);
    assert.deepEqual(Array.from(blocks, (block) => block.text), ['', '', '']);
    assert.deepEqual(Array.from(blocks, (block) => [block.x, block.y]), [[20, 100], [15, 100], [30, 100]]);
  });

  it('adds a card where the canvas is double-clicked', async () => {
    const board = await readyBoard();
    let tree = step(board);
    canvasOf(tree).props.onDoubleClick(pointerEvent(100, 80));
    tree = await flushSaves(board);

    const blocks = latestSave(board).board.blocks;
    assert.equal(blocks.length, 1);
    assert.equal(blocks[0].kind, 'process');
    assert.deepEqual([blocks[0].x, blocks[0].y], [0, 60]);
    assert.ok(find(tree, (element) => element.props?.className === 'ib-input'));
  });

  it('keeps a card that is left empty', async () => {
    const board = await readyBoard({
      initialBoard: fixture({ blocks: [card('n1', 'Draft')] }),
    });
    let tree = step(board);
    cardOf(tree, 'n1').props.onDoubleClick({ stopPropagation() {} });
    tree = step(board);
    find(tree, (element) => element.props?.className === 'ib-input').props.onChange({ target: { value: '' } });
    tree = step(board);
    find(tree, (element) => element.props?.className === 'ib-input').props.onBlur();
    tree = await flushSaves(board);

    assert.deepEqual(
      Array.from(latestSave(board).board.blocks, (block) => block.text),
      [''],
    );
  });

  it('hydrates saved cards, pseudocode, and strokes from the host', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        blocks: [
          card('n1', 'Start', { x: 0, y: 0, w: 200 }),
          card('n2', 'End', { kind: 'note', x: 0, y: 120, w: 180 }),
        ],
        codes: [{ id: 'c1', x: 300, y: 0, w: 280, text: 'ship it' }],
        strokes: [{ id: 's1', points: [0, 200, 60, 220], width: 2.5 }],
      }),
    });
    const tree = board.render();

    assert.equal(nodes(tree).filter((element) => element.props?.['data-board-card']).length, 3);
    assert.equal(elementsOf(tree, 'ib-stroke').length, 1);
    assert.equal(elementsOf(tree, 'ib-stroke')[0].props.points, '0,200 60,220');
    assert.equal(text(tree).includes('The board is empty'), false);
    assert.deepEqual(Array.from(blockInputs(tree), (input) => input.props.value), ['ship it']);
  });

  it('connects two cards by dragging from a port', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        blocks: [
          card('n1', 'Start'),
          card('n2', 'End', { kind: 'note', x: 0, y: 120, w: 180 }),
        ],
      }),
    });
    const tree = step(board);
    const port = find(tree, (element) => element.props?.['data-board-port'] !== undefined);

    drag(board, port, { start: [10, 10], end: [20, 120], hit: cardTarget('n2') });
    const next = step(board);
    assert.equal(nodes(next).filter((element) => element.props?.['data-board-link'] !== undefined).length, 1);

    await flushSaves(board);
    const links = latestSave(board).board.links;
    assert.equal(links.length, 1);
    assert.equal(links[0].from, 'n1');
    assert.equal(links[0].to, 'n2');
  });

  it('deletes a selected connection with the keyboard', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        blocks: [
          card('n1', 'Start'),
          card('n2', 'End', { kind: 'note', x: 0, y: 120, w: 180 }),
        ],
        links: [{ id: 'e1', from: 'n1', to: 'n2' }],
      }),
    });
    let tree = step(board);
    find(tree, (element) => element.props?.className === 'ib-edge-hit')
      .props.onPointerDown(pointerEvent(10, 50));
    tree = step(board);
    const link = find(tree, (element) => element.props?.['data-board-link'] !== undefined);
    assert.equal(link.props['data-selected'], 'true');

    canvasOf(tree).props.onKeyDown({ key: 'Delete', target: { tagName: 'DIV' }, preventDefault() {} });
    tree = await flushSaves(board);

    assert.deepEqual(Array.from(latestSave(board).board.links), []);
    assert.equal(latestSave(board).board.blocks.length, 2);
    assert.equal(text(tree).includes('The board is empty'), false);
  });
});

describe('pseudocode tools and editing', () => {
  it('places action and if nodes from the toolbar and focuses each new block', async () => {
    const board = await readyBoard();
    let tree = step(board);

    clickCodeTool(board, tree, 'action');
    tree = step(board);
    assert.equal(blockInputs(tree).length, 1);
    assert.equal(focusedInput(tree), blockInputs(tree)[0]);
    blockInputs(tree)[0].props.onChange({ target: { value: 'Receive request' } });
    tree = step(board);

    clickCodeTool(board, tree, 'if');
    tree = step(board);
    assert.equal(codeSegments(tree).length, 2);
    assert.equal(blockInputs(tree).length, 2);
    assert.equal(focusedInput(tree), blockInputs(tree)[1]);
    blockInputs(tree)[1].props.onChange({ target: { value: 'valid' } });
    await flushSaves(board);

    const codes = latestSave(board).board.codes;
    assert.deepEqual(Array.from(codes, (code) => code.blocks[0].type), ['action', 'if']);
    assert.equal(codes[0].blocks[0].text, 'Receive request');
    assert.equal(codes[1].blocks[0].cond, 'valid');
    assert.deepEqual(Array.from(codes[1].blocks[0].then), []);
  });

  it('adds another node on a second toolbar click while the first is selected', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'action');
    tree = step(board);
    clickCodeTool(board, tree, 'action');
    tree = step(board);

    assert.equal(codeSegments(tree).length, 2);
    await flushSaves(board);
    assert.equal(latestSave(board).board.codes.length, 2);
  });

  it('renders a node directly on the canvas without a palette', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'action');
    tree = step(board);

    const segment = find(tree, (element) => element.props?.className === 'ib-code');
    assert.ok(segment);
    assert.equal(segment.props['data-selected'], 'true');
    assert.equal(segment.props.style.width, 300);
    assert.equal(elementsOf(tree, 'ib-node').length, 0);
    assert.equal(codeTools(canvasOf(tree)).length, 0);
  });

  it('takes a function signature and opens its body on Enter', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'function');
    tree = step(board);

    assert.ok(find(tree, (element) => element.props?.className === 'ib-block ib-block-function'));
    assert.equal(blockInputs(tree).length, 1);
    assert.equal(focusedInput(tree), blockInputs(tree)[0]);
    assert.equal(blockInputs(tree)[0].props.placeholder, 'main()');
    blockInputs(tree)[0].props.onChange({ target: { value: 'main()' } });
    tree = step(board);

    pressEnter(blockInputs(tree)[0]);
    tree = step(board);
    assert.equal(blockInputs(tree).length, 2);
    assert.equal(focusedInput(tree), blockInputs(tree)[1]);
    blockInputs(tree)[1].props.onChange({ target: { value: 'A = 1' } });
    await flushSaves(board);

    const block = latestSave(board).board.codes[0].blocks[0];
    assert.equal(block.type, 'function');
    assert.equal(block.name, 'main()');
    assert.equal(block.body[0].text, 'A = 1');
  });

  it('removes the node when its only block is deleted', async () => {
    const board = await readyBoard({
      initialBoard: fixture({ codes: [segment('c1', [action('a1', 'A')])] }),
    });
    let tree = step(board);
    find(tree, (element) => element.props?.['aria-label'] === 'Delete block').props.onClick();
    await flushSaves(board);

    assert.deepEqual(Array.from(latestSave(board).board.codes), []);
  });

  it('grows an else branch and deletes a row from its tools', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'if');
    tree = step(board);
    blockInputs(tree)[0].props.onChange({ target: { value: 'valid' } });
    tree = step(board);
    pressEnter(blockInputs(tree)[0]);
    tree = step(board);
    blockInputs(tree)[1].props.onChange({ target: { value: 'A' } });
    tree = step(board);

    find(tree, (element) => element.props?.className === 'ib-else-add').props.onClick();
    tree = step(board);
    const elseRow = focusedInput(tree);
    assert.ok(elseRow);
    elseRow.props.onChange({ target: { value: 'B' } });
    tree = await flushSaves(board);

    let blocks = latestSave(board).board.codes[0].blocks;
    assert.deepEqual(Array.from(blocks[0].then, (block) => block.text), ['A']);
    assert.deepEqual(Array.from(blocks[0].else, (block) => block.text), ['B']);

    const deletes = nodes(tree).filter((element) => element.props?.['aria-label'] === 'Delete block');
    deletes[1].props.onClick();
    tree = await flushSaves(board);

    blocks = latestSave(board).board.codes[0].blocks;
    assert.deepEqual(Array.from(blocks[0].then), []);
    assert.deepEqual(Array.from(blocks[0].else, (block) => block.text), ['B']);
  });

  it('appends a step from the add row and focuses it', async () => {
    const board = await readyBoard({
      initialBoard: fixture({ codes: [segment('c1', [action('a1', 'A')])] }),
    });
    let tree = step(board);
    const addRow = find(tree, (element) => element.props?.className === 'ib-add-row');
    assert.ok(addRow);
    addRow.props.onClick();
    tree = step(board);

    assert.equal(blockInputs(tree).length, 2);
    assert.equal(focusedInput(tree), blockInputs(tree)[1]);
    await flushSaves(board);
    assert.equal(latestSave(board).board.codes[0].blocks.length, 2);
  });

  it('drops empty code segments left by the old card format', async () => {
    const board = await readyBoard({
      initialBoard: fixture({ codes: [{ id: 'c1', x: 300, y: 0, w: 280, blocks: [] }] }),
    });
    const tree = board.render();
    assert.equal(find(tree, (element) => element.props?.className === 'ib-code'), undefined);
  });
});

describe('drag and drop', () => {
  it('snaps a dragged node to the grid', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'action');
    tree = step(board);

    drag(board, find(tree, (element) => element.props?.className === 'ib-code'), {
      start: [10, 10],
      end: [110, 60],
    });
    tree = step(board);
    const style = find(tree, (element) => element.props?.className === 'ib-code').props.style;
    assert.equal(style.left, 120);
    assert.equal(style.top, 192);

    await flushSaves(board);
    assert.equal(latestSave(board).board.codes[0].x, 120);
    assert.equal(latestSave(board).board.codes[0].y, 192);
  });

  it('moves a node freely while Alt is held', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'action');
    tree = step(board);
    const before = find(tree, (element) => element.props?.className === 'ib-code').props.style;

    drag(board, find(tree, (element) => element.props?.className === 'ib-code'), {
      start: [10, 10],
      end: [110, 60],
      altKey: true,
    });
    tree = step(board);
    const after = find(tree, (element) => element.props?.className === 'ib-code').props.style;
    assert.equal(after.left, before.left + 100);
    assert.equal(after.top, before.top + 50);

    await flushSaves(board);
    assert.equal(latestSave(board).board.codes[0].x, after.left);
    assert.equal(latestSave(board).board.codes[0].y, after.top);
  });

  it('merges a dragged node into another stack', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'action');
    tree = step(board);
    clickCodeTool(board, tree, 'if');
    tree = step(board);

    const groups = codeSegments(tree);
    assert.equal(groups.length, 2);
    const firstId = groups[0].props['data-board-card'];
    drag(board, groups[1], { start: [10, 10], end: [40, 40], hit: dropRow(firstId, [], 1, 100, 30) });
    await flushSaves(board);

    const codes = latestSave(board).board.codes;
    assert.equal(codes.length, 1);
    assert.deepEqual(Array.from(codes[0].blocks, (block) => block.type), ['action', 'if']);
  });

  it('detaches a dragged row into its own node', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        codes: [segment('c1', [action('a1', 'A'), action('a2', 'B')])],
      }),
    });
    let tree = step(board);
    assert.equal(handles(tree).length, 2);

    drag(board, handles(tree)[1], { start: [10, 10], end: [200, 200], hit: null });
    await flushSaves(board);

    const codes = latestSave(board).board.codes;
    assert.equal(codes.length, 2);
    assert.deepEqual(Array.from(codes.find((code) => code.id === 'c1').blocks, (block) => block.text), ['A']);
    const detached = codes.find((code) => code.id !== 'c1');
    assert.deepEqual(Array.from(detached.blocks, (block) => block.text), ['B']);
    assert.equal(detached.w, 300);
  });

  it('places a toolbar block at the drop point', async () => {
    const board = await readyBoard();
    let tree = step(board);
    drag(board, codeToolOf(tree, 'loop'), { start: [10, 10], end: [120, 120], hit: null });
    await flushSaves(board);

    const codes = latestSave(board).board.codes;
    assert.equal(codes.length, 1);
    assert.equal(codes[0].blocks[0].type, 'loop');
    assert.equal(codes[0].x, -30);
    assert.equal(codes[0].y, 105);
  });

  it('drops into an empty branch with a ghost and a drop highlight', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'if');
    tree = step(board);
    const codeId = codeIdOf(tree);
    const stack = dropStack(codeId, [{ i: 0, branch: 'then' }], 0);

    codeToolOf(tree, 'loop').props.onPointerDown(pointerEvent(10, 10));
    board.hit(stack);
    board.emit('pointermove', pointerEvent(40, 40));
    tree = step(board);
    assert.ok(find(tree, (element) => element.props?.['data-drop'] === 'true'));
    assert.ok(find(tree, (element) => element.props?.['data-drag-ghost'] !== undefined));

    board.hit(stack);
    board.emit('pointerup', pointerEvent(40, 40));
    await flushSaves(board);

    const ifRow = latestSave(board).board.codes[0].blocks[0];
    assert.equal(ifRow.type, 'if');
    assert.equal(ifRow.then.length, 1);
    assert.equal(ifRow.then[0].type, 'loop');
  });

  it('reorders rows within a script', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        codes: [segment('c1', [action('a1', 'A'), action('a2', 'B'), action('a3', 'C')])],
      }),
    });
    let tree = step(board);
    const codeId = codeIdOf(tree);
    assert.equal(handles(tree).length, 3);

    drag(board, handles(tree)[2], { start: [10, 10], end: [40, 40], hit: dropRow(codeId, [], 0, 100, 30) });
    await flushSaves(board);

    assert.deepEqual(Array.from(latestSave(board).board.codes[0].blocks, (block) => block.text), ['C', 'A', 'B']);
  });

  it('moves a row into a branch container', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        codes: [segment('c1', [action('a1', 'A'), ifBlock('i1', '')])],
      }),
    });
    let tree = step(board);
    const codeId = codeIdOf(tree);

    drag(board, handles(tree)[0], {
      start: [10, 10],
      end: [40, 40],
      hit: dropStack(codeId, [{ i: 1, branch: 'then' }], 0),
    });
    await flushSaves(board);

    const blocks = latestSave(board).board.codes[0].blocks;
    assert.equal(blocks.length, 1);
    assert.equal(blocks[0].type, 'if');
    assert.deepEqual(Array.from(blocks[0].then, (block) => block.text), ['A']);
  });

  it('refuses to drop a container inside itself', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'if');
    tree = step(board);
    blockInputs(tree)[0].props.onChange({ target: { value: 'valid' } });
    tree = step(board);
    pressEnter(blockInputs(tree)[0]);
    tree = step(board);
    blockInputs(tree)[1].props.onChange({ target: { value: 'x' } });
    tree = step(board);
    const codeId = codeIdOf(tree);

    drag(board, handles(tree)[0], {
      start: [10, 10],
      end: [40, 40],
      hit: dropStack(codeId, [{ i: 0, branch: 'then' }], 1),
    });
    tree = step(board);

    assert.equal(codeSegments(tree).length, 1);
    assert.deepEqual(Array.from(blockInputs(tree), (input) => input.props.value), ['valid', 'x']);
  });

  it('leaves a row in place when it is dropped outside the canvas', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        codes: [segment('c1', [action('a1', 'A'), action('a2', 'B')])],
      }),
    });
    let tree = step(board);

    drag(board, handles(tree)[0], { start: [10, 10], end: [500, 500], hit: null });
    tree = step(board);

    assert.equal(codeSegments(tree).length, 1);
    assert.deepEqual(Array.from(blockInputs(tree), (input) => input.props.value), ['A', 'B']);
  });
});

describe('keyboard flow', () => {
  it('adds the next step on Enter and clears an empty one on Backspace', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'action');
    tree = step(board);
    blockInputs(tree)[0].props.onChange({ target: { value: 'first step' } });
    tree = step(board);

    pressEnter(blockInputs(tree)[0]);
    tree = step(board);
    assert.equal(blockInputs(tree).length, 2);
    assert.equal(focusedInput(tree), blockInputs(tree)[1]);

    pressBackspace(blockInputs(tree)[1]);
    tree = step(board);
    assert.equal(blockInputs(tree).length, 1);
    assert.equal(focusedInput(tree), blockInputs(tree)[0]);

    await flushSaves(board);
    assert.deepEqual(Array.from(latestSave(board).board.codes[0].blocks, (block) => block.text), ['first step']);
  });

  it('nests a row under the branch above on Tab and lifts it on shift+Tab', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        codes: [segment('c1', [ifBlock('i1', ''), action('a1', 'step')])],
      }),
    });
    let tree = step(board);
    assert.equal(blockInputs(tree).length, 2);

    pressTab(blockInputs(tree)[1]);
    tree = step(board);
    assert.equal(focusedInput(tree), blockInputs(tree)[1]);
    await flushSaves(board);

    let blocks = latestSave(board).board.codes[0].blocks;
    assert.equal(blocks.length, 1);
    assert.deepEqual(Array.from(blocks[0].then, (block) => block.text), ['step']);

    pressTab(blockInputs(tree)[1], true);
    tree = step(board);
    await flushSaves(board);

    blocks = latestSave(board).board.codes[0].blocks;
    assert.equal(blocks.length, 2);
    assert.equal(blocks[1].text, 'step');
    assert.deepEqual(Array.from(blocks[0].then), []);
  });

  it('collapses an empty repeat block back into an action', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'loop');
    tree = step(board);
    assert.equal(blockInputs(tree).length, 1);
    blockInputs(tree)[0].props.onChange({ target: { value: '3 times' } });
    tree = step(board);

    pressEnter(blockInputs(tree)[0]);
    tree = step(board);
    assert.equal(focusedInput(tree), blockInputs(tree)[1]);
    pressBackspace(blockInputs(tree)[1]);
    tree = step(board);
    blockInputs(tree)[0].props.onChange({ target: { value: '' } });
    tree = step(board);
    pressBackspace(blockInputs(tree)[0]);
    tree = step(board);

    const action = focusedInput(tree);
    assert.ok(action);
    action.props.onChange({ target: { value: 'finish' } });
    await flushSaves(board);

    const blocks = latestSave(board).board.codes[0].blocks;
    assert.equal(blocks[0].type, 'action');
    assert.equal(blocks[0].text, 'finish');
  });

  it('ignores Enter during IME composition', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickCodeTool(board, tree, 'action');
    tree = step(board);

    blockInputs(tree)[0].props.onKeyDown({
      key: 'Enter',
      nativeEvent: { isComposing: true },
      preventDefault() {},
      stopPropagation() {},
    });
    tree = step(board);
    assert.equal(blockInputs(tree).length, 1);
  });
});

describe('pen and eraser', () => {
  it('draws a stroke and saves its points and width', async () => {
    const board = await readyBoard();
    let tree = step(board);
    assert.equal(toolOf(tree, 'tool.pen').props['aria-pressed'], 'false');
    toolOf(tree, 'tool.pen').props.onClick();
    tree = step(board);
    assert.equal(toolOf(tree, 'tool.pen').props['aria-pressed'], 'true');
    assert.equal(canvasOf(tree).props['data-mode'], 'pen');
    const canvas = canvasOf(tree);

    canvas.props.onPointerDown(pointerEvent(10, 10));
    board.emit('pointermove', pointerEvent(20, 20));
    board.emit('pointermove', pointerEvent(30, 25));
    tree = step(board);
    assert.equal(elementsOf(tree, 'ib-stroke').length, 1);
    board.emit('pointerup', pointerEvent(30, 25));
    await flushSaves(board);

    assert.equal(board.saves.length, 1);
    const strokes = latestSave(board).board.strokes;
    assert.equal(strokes.length, 1);
    assert.deepEqual(Array.from(strokes[0].points), [10, 10, 20, 20, 30, 25]);
    assert.equal(strokes[0].width, 2.5);
  });

  it('erases only the touched part of a stroke', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        strokes: [
          { id: 's1', points: [0, 0, 100, 0], width: 2.5 },
          { id: 's2', points: [0, 300, 100, 300], width: 2.5 },
        ],
      }),
    });
    let tree = step(board);
    toolOf(tree, 'tool.eraser').props.onClick();
    tree = step(board);
    assert.equal(canvasOf(tree).props['data-mode'], 'erase');

    const point = clientPoint(tree, 50, 0);
    canvasOf(tree).props.onPointerDown(pointerEvent(point.clientX, point.clientY));
    board.emit('pointerup', pointerEvent(point.clientX, point.clientY));
    await flushSaves(board);

    assert.equal(board.saves.length, 1);
    const strokes = latestSave(board).board.strokes;
    assert.equal(strokes.length, 3);
    const [first, second] = strokes;
    assert.equal(strokes.some((stroke) => stroke.id === 's1'), false);
    assert.deepEqual([first.points[0], first.points[1]], [0, 0]);
    assert.ok(first.points[2] > 0 && first.points[2] < 50);
    assert.ok(second.points[0] > 50 && second.points[0] < 100);
    assert.deepEqual(Array.from(second.points.slice(2)), [100, 0]);
    assert.equal(strokes[1].width, 2.5);
    assert.equal(strokes[2].id, 's2');
  });

  it('trims a stroke when erasing near its end', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        strokes: [{ id: 's1', points: [0, 0, 100, 0], width: 2.5 }],
      }),
    });
    let tree = step(board);
    toolOf(tree, 'tool.eraser').props.onClick();
    tree = step(board);

    const point = clientPoint(tree, 95, 0);
    canvasOf(tree).props.onPointerDown(pointerEvent(point.clientX, point.clientY));
    board.emit('pointerup', pointerEvent(point.clientX, point.clientY));
    await flushSaves(board);

    const strokes = latestSave(board).board.strokes;
    assert.equal(strokes.length, 1);
    assert.equal(strokes[0].id === 's1', false);
    assert.deepEqual([strokes[0].points[0], strokes[0].points[1]], [0, 0]);
    assert.ok(strokes[0].points[2] > 0 && strokes[0].points[2] < 100);
    assert.deepEqual([strokes[0].points[3]], [0]);
  });

  it('clears every stroke after a second confirmation', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        blocks: [card('n1', 'Keep me')],
        strokes: [
          { id: 's1', points: [0, 0, 100, 0], width: 2.5 },
          { id: 's2', points: [0, 100, 100, 100], width: 2.5 },
        ],
      }),
    });
    let tree = step(board);
    const button = toolOf(tree, 'tool.clearStrokes');
    assert.equal(button.props.disabled, false);

    button.props.onClick();
    tree = step(board);
    assert.ok(find(tree, (element) => element.props?.['data-confirm-clear-strokes'] !== undefined));
    assert.equal(elementsOf(tree, 'ib-stroke').length, 2);

    find(tree, (element) => element.props?.['data-confirm-stroke-cancel'] !== undefined).props.onClick();
    tree = step(board);
    assert.equal(find(tree, (element) => element.props?.['data-confirm-clear-strokes'] !== undefined), undefined);
    assert.equal(elementsOf(tree, 'ib-stroke').length, 2);

    toolOf(tree, 'tool.clearStrokes').props.onClick();
    tree = step(board);
    find(tree, (element) => element.props?.['data-confirm-stroke-clear'] !== undefined).props.onClick();
    tree = await flushSaves(board);

    assert.deepEqual(Array.from(latestSave(board).board.strokes), []);
    assert.equal(latestSave(board).board.blocks.length, 1);
    assert.equal(toolOf(tree, 'tool.clearStrokes').props.disabled, true);
  });
});

describe('viewport', () => {
  it('zooms with the toolbar and resets to 100%', async () => {
    const board = await readyBoard();
    let tree = step(board);
    assert.equal(viewOf(tree).zoom, 1);

    toolOf(tree, 'tool.zoomIn').props.onClick();
    tree = step(board);
    assert.equal(viewOf(tree).zoom, 1.25);

    toolOf(tree, 'tool.zoomOut').props.onClick();
    tree = step(board);
    assert.equal(viewOf(tree).zoom, 1);

    toolOf(tree, 'tool.zoomIn').props.onClick();
    tree = step(board);
    find(tree, (element) => element.props?.className === 'ib-zoom').props.onClick();
    tree = step(board);
    assert.deepEqual(viewOf(tree), { x: 0, y: 0, zoom: 1 });
  });

  it('fits the content back into the viewport', async () => {
    const initial = fixture({ blocks: [card('a', 'A', { x: 0, y: 0, w: 200 })] });
    const board = await readyBoard({ initialBoard: initial });
    let tree = step(board);
    const fitted = viewOf(tree);

    toolOf(tree, 'tool.zoomIn').props.onClick();
    tree = step(board);
    assert.equal(viewOf(tree).zoom, fitted.zoom * 1.25);

    toolOf(tree, 'tool.fit').props.onClick();
    tree = step(board);
    assert.deepEqual(viewOf(tree), fitted);
  });

  it('pans with the wheel and zooms with ctrl+wheel', async () => {
    const board = await readyBoard();
    let tree = step(board);

    board.emitCanvas('wheel', { ctrlKey: false, metaKey: false, deltaX: 30, deltaY: -20, preventDefault() {} });
    tree = step(board);
    assert.deepEqual(viewOf(tree), { x: -30, y: 20, zoom: 1 });

    board.emitCanvas('wheel', {
      ctrlKey: true,
      deltaX: 0,
      deltaY: -100,
      clientX: 180,
      clientY: 160,
      preventDefault() {},
    });
    tree = step(board);
    assert.ok(viewOf(tree).zoom > 1.2);
  });
});

describe('undo and history', () => {
  it('walks the edit history with the toolbar buttons', async () => {
    const board = await readyBoard();
    let tree = step(board);
    assert.equal(toolOf(tree, 'tool.undo').props.disabled, true);
    assert.equal(toolOf(tree, 'tool.redo').props.disabled, true);

    clickTool(board, tree, 'tool.addProcess');
    tree = step(board);
    clickTool(board, tree, 'tool.addProcess');
    tree = step(board);
    assert.equal(elementsOf(tree, 'ib-node').length, 2);

    toolOf(tree, 'tool.undo').props.onClick();
    tree = step(board);
    assert.equal(elementsOf(tree, 'ib-node').length, 1);

    toolOf(tree, 'tool.redo').props.onClick();
    tree = step(board);
    assert.equal(elementsOf(tree, 'ib-node').length, 2);
  });

  it('walks the edit history with the keyboard shortcuts', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickTool(board, tree, 'tool.addProcess');
    tree = step(board);
    clickTool(board, tree, 'tool.addProcess');
    tree = step(board);

    pressKey(boardRootOf(tree), 'z', { ctrlKey: true, shiftKey: false });
    tree = step(board);
    assert.equal(elementsOf(tree, 'ib-node').length, 1);

    pressKey(boardRootOf(tree), 'z', { ctrlKey: true, shiftKey: true });
    tree = step(board);
    assert.equal(elementsOf(tree, 'ib-node').length, 2);

    pressKey(boardRootOf(tree), 'z', { ctrlKey: true, shiftKey: false });
    tree = step(board);
    assert.equal(elementsOf(tree, 'ib-node').length, 1);

    pressKey(boardRootOf(tree), 'y', { ctrlKey: true });
    tree = step(board);
    assert.equal(elementsOf(tree, 'ib-node').length, 2);
  });

  it('clears the board and brings it back with undo', async () => {
    const board = await readyBoard({
      initialBoard: fixture({
        blocks: [card('n1', 'A')],
        strokes: [{ id: 's1', points: [0, 100, 60, 120], width: 2.5 }],
      }),
    });
    let tree = step(board);
    const clear = toolOf(tree, 'tool.clear');
    assert.equal(clear.props.disabled, false);
    clear.props.onClick();
    tree = step(board);
    assert.ok(text(tree).includes('The board is empty'));
    assert.equal(toolOf(tree, 'tool.clear').props.disabled, true);

    toolOf(tree, 'tool.undo').props.onClick();
    tree = step(board);
    assert.equal(text(tree).includes('The board is empty'), false);
    assert.equal(elementsOf(tree, 'ib-stroke').length, 1);
  });

  it('groups a run of typing into one undo and clears redo on a new edit', async () => {
    const board = await readyBoard();
    let tree = step(board);
    clickTool(board, tree, 'tool.addProcess');
    tree = step(board);

    find(tree, (element) => element.props?.className === 'ib-input').props.onChange({ target: { value: 'S' } });
    tree = step(board);
    find(tree, (element) => element.props?.className === 'ib-input').props.onChange({ target: { value: 'Sh' } });
    tree = step(board);
    find(tree, (element) => element.props?.className === 'ib-input').props.onBlur();
    tree = step(board);

    toolOf(tree, 'tool.undo').props.onClick();
    tree = step(board);
    assert.equal(elementsOf(tree, 'ib-node').length, 1);
    assert.equal(text(find(tree, (element) => element.props?.className === 'ib-node-text')), '');
    assert.equal(toolOf(tree, 'tool.redo').props.disabled, false);

    clickTool(board, tree, 'tool.addProcess');
    tree = step(board);
    assert.equal(toolOf(tree, 'tool.redo').props.disabled, true);
  });
});

describe('selection and moving', () => {
  function selectionBoard() {
    return fixture({
      blocks: [
        card('b1', 'A', { x: 0, y: 0, w: 200 }),
        card('b2', 'B', { kind: 'note', x: 300, y: 0, w: 200 }),
      ],
    });
  }

  it('selects cards that overlap a marquee', async () => {
    const board = await readyBoard({ initialBoard: selectionBoard() });
    const tree = marqueeSelect(board, step(board));

    assert.equal(selectedBlocks(tree).length, 2);
    assert.equal(toolOf(tree, 'tool.delete').props.disabled, false);
  });

  it('moves selected cards together', async () => {
    const board = await readyBoard({ initialBoard: selectionBoard() });
    const tree = marqueeSelect(board, step(board));

    const view = viewOf(tree);
    drag(board, cardOf(tree, 'b1'), {
      start: [10, 10],
      end: [10 + 24 * view.zoom, 10 + 12 * view.zoom],
      altKey: true,
    });
    await flushSaves(board);

    const blocks = latestSave(board).board.blocks;
    assert.equal(blocks.find((block) => block.id === 'b1').x, 24);
    assert.equal(blocks.find((block) => block.id === 'b1').y, 12);
    assert.equal(blocks.find((block) => block.id === 'b2').x, 324);
    assert.equal(blocks.find((block) => block.id === 'b2').y, 12);
  });

  it('deletes the selection with the keyboard', async () => {
    const board = await readyBoard({ initialBoard: selectionBoard() });
    let tree = marqueeSelect(board, step(board));
    canvasOf(tree).props.onKeyDown({
      key: 'Delete',
      target: { tagName: 'DIV' },
      preventDefault() {},
    });
    tree = await flushSaves(board);

    assert.equal(latestSave(board).board.blocks.length, 0);
    assert.ok(text(tree).includes('The board is empty'));
  });
});

describe('host sync', () => {
  it('shows a retry state when the board cannot be loaded', async () => {
    const board = await createBoard({ loadResult: { ok: false, error: { message: 'disk is busy' } } });
    board.render();
    board.runEffects();
    await flush();
    let tree = step(board);
    assert.ok(text(tree).includes('disk is busy'));
    const retry = find(tree, (element) => element.props?.className === 'ib-action');
    assert.ok(retry);

    retry.props.onClick();
    board.render();
    board.runEffects();
    await flush();
    tree = step(board);
    assert.equal(board.loads.length, 2);
    assert.ok(text(tree).includes('disk is busy'));
  });

  it('saves the last synced board as the edit base', async () => {
    const initial = fixture({ blocks: [card('a', 'Before', { x: 0, y: 0, w: 200 })] });
    const board = await readyBoard({ initialBoard: initial });
    let tree = step(board);
    cardOf(tree, 'a').props.onDoubleClick({ stopPropagation() {} });
    tree = step(board);
    find(tree, (element) => element.props?.className === 'ib-input').props.onChange({ target: { value: 'After' } });
    tree = step(board);
    find(tree, (element) => element.props?.className === 'ib-input').props.onBlur();
    await flushSaves(board);

    assert.equal(board.saves.length, 1);
    assert.deepEqual(JSON.parse(board.saves[0].base), initial);
    assert.equal(board.saves[0].board.blocks[0].text, 'After');
  });

  it('adopts the merged board the host returns once the local board is settled', async () => {
    const initial = fixture();
    const modelBlock = card('m1', 'From the model', { kind: 'note', x: 0, y: 0, w: 180 });
    const board = await readyBoard({
      initialBoard: initial,
      saveResult: (_base, saved) => ({
        ok: true,
        value: { rev: 2, board: { ...saved, blocks: [...saved.blocks, modelBlock] } },
      }),
    });
    let tree = step(board);
    toolOf(tree, 'tool.pen').props.onClick();
    tree = step(board);
    const canvas = canvasOf(tree);
    canvas.props.onPointerDown(pointerEvent(10, 10));
    board.emit('pointermove', pointerEvent(20, 20));
    board.emit('pointerup', pointerEvent(20, 20));

    tree = await flushSaves(board);
    assert.equal(board.saves.length, 1);
    assert.ok(text(tree).includes('From the model'));
  });

  it('picks up a board another writer changed while this tab is idle', async () => {
    const initial = fixture();
    const modelBlock = card('m1', 'Added elsewhere', { kind: 'note', x: 0, y: 0, w: 180 });
    let calls = 0;
    const board = await readyBoard({
      loadResult: () => {
        calls += 1;
        return {
          ok: true,
          value: {
            rev: calls === 1 ? 1 : 2,
            board: calls === 1 ? initial : { ...initial, blocks: [modelBlock] },
          },
        };
      },
    });

    board.runTimers();
    await flush();
    const tree = step(board);

    assert.equal(board.loads.length, 2);
    assert.ok(text(tree).includes('Added elsewhere'));
  });

  it('shows a save error and retries the save on demand', async () => {
    const board = await readyBoard({
      saveResult: () => ({ ok: false, error: { message: 'disk is full' } }),
    });
    let tree = step(board);
    clickTool(board, tree, 'tool.addProcess');
    tree = await flushSaves(board);

    assert.ok(text(tree).includes('disk is full'));
    const banner = find(tree, (element) => element.props?.className === 'ib-banner');
    const retry = find(banner, (element) => element.type === 'button');
    assert.ok(retry);

    retry.props.onClick();
    await flush();
    assert.equal(board.saves.length, 2);
  });
});

describe('rendering geometry', () => {
  it('matches the renderer geometry for cards, including wide CJK text', async () => {
    const blocks = [
      card('p1', 'Receive request', { x: 0, y: 0, w: 200 }),
      card('p2', 'a'.repeat(80), { x: 0, y: 200, w: 120 }),
      card('n1', 'line one\n第二行更长一点的内容描述文字\n', { kind: 'note', x: 300, y: 0, w: 180 }),
      card('d1', 'Is the input valid?', { kind: 'decision', x: 0, y: 400, w: 210 }),
    ];
    const board = await readyBoard({ initialBoard: fixture({ blocks }) });
    const tree = board.render();

    assert.ok(blockHeight(blocks[2]) > 44);
    for (const block of blocks) {
      const element = cardOf(tree, block.id);
      assert.ok(element, `no card rendered for ${block.id}`);
      assert.equal(element.props.style.width, block.w, `width of ${block.id}`);
      assert.equal(element.props.style.height, blockHeight(block), `height of ${block.id}`);
    }
  });

  it('matches the renderer geometry for pseudocode cards', async () => {
    const codes = [
      segment('c1', [
        action('b1', 'A = false'),
        ifBlock('b2', 'valid', [
          action('b3', 'ship it'),
          loopBlock('b4', '3 times', [action('b5', 'retry')]),
        ]),
      ], { x: 0, y: 600, w: 300 }),
    ];
    const board = await readyBoard({ initialBoard: fixture({ codes }) });
    const tree = board.render();

    const segmentElement = find(tree, (element) => element.props?.['data-kind'] === 'code');
    assert.ok(segmentElement);
    assert.equal(segmentElement.props.style.width, 300);
    assert.equal(segmentElement.props.style.minHeight, codeHeight(codes[0]));
  });
});
