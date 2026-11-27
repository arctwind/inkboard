window.__ModuleLoader__.load({
  id: 'inkboard',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const zod = require('zod');

    const TAB_ID = 'inkboard';
    const TAB_KIND = 'inkboard';
    const SAVE_DELAY_MS = 500;
    const HISTORY_LIMIT = 100;
    const HISTORY_COALESCE_MS = 800;
    const MIN_ZOOM = 0.15;
    const MAX_ZOOM = 2.5;
    const GRID = 24;
    const MIN_GRID_PIXELS = 14;
    const MARQUEE_THRESHOLD = 3;
    const SHEET_HALF = 1024;
    const MIN_NODE_WIDTH = 120;
    const MAX_NODE_WIDTH = 480;
    const MIN_CODE_WIDTH = 240;
    const MAX_CODE_WIDTH = 640;
    const NODE_WIDTH = { process: 200, decision: 210, note: 180 };
    const CODE_WIDTH = 300;
    const BLOCK_KINDS = ['process', 'decision', 'note'];
    const TEXT = { size: 12, line: 18, padX: 12, padY: 10 };
    const DIAMOND_PAD = 26;
    const MAX_BLOCK_TEXT = 4000;
    const MAX_FIELD_TEXT = 500;
    const MAX_CODE_BLOCKS = 200;
    const MAX_CODE_DEPTH = 8;
    const CODE = {
      row: 30,
      slot: 18,
      gap: 0,
      spine: 14,
      footer: 10,
      stackPad: 0,
      elseAdd: 20,
    };
    const DRAG_THRESHOLD = 4;
    const CODE_ACCENT = { action: '#1971c2', if: '#e8590c', loop: '#9c36b5', function: '#2f9e44' };
    const CODE_PAPER = { action: '#74c0fc', if: '#ffc078', loop: '#d0bfff', function: '#8ce99a' };
    const CODE_INK = '#1f2328';
    const CODE_SPINE_MIX = '20%';
    const CODE_LINE_MIX = '40%';
    const PEN_WIDTH = 2.5;
    const ERASE_RADIUS = 8;
    const ERASE_SAMPLE_MIN = 2;
    const MAX_STROKE_POINTS = 2000;
    const MIN_POINT_DISTANCE = 0.5;

    const EN = {
      'tab.title': 'Board',
      'guide.title': 'Board',
      'guide.description': 'Sketch flows, plans, and ideas with blocks, block code, and pen; the AI reads and edits the board through tools.',
      'header.open': 'Open board',
      'empty.title': 'The board is empty',
      'empty.hint': 'Double-click to add a card, or pick a shape, block, or pen in the toolbar. Drag empty space to select. Wheel pans; ctrl+wheel zooms. Drag a card\'s dot onto another card to connect.',
      'tool.addProcess': 'Add step',
      'tool.addDecision': 'Add decision',
      'tool.addNote': 'Add note',
      'tool.addAction': 'Add action',
      'tool.addIf': 'Add if',
      'tool.addLoop': 'Add while',
      'tool.addFunction': 'Add function',
      'block.action': 'Action',
      'block.if': 'If',
      'block.loop': 'While',
      'block.function': 'Function',
      'block.then': 'then',
      'block.else': 'else',
      'block.addElse': '+ else',
      'block.delete': 'Delete block',
      'block.drag': 'Drag block',
      'block.removeElse': 'Remove else',
      'block.actionPlaceholder': 'do something',
      'block.condPlaceholder': 'condition',
      'block.loopPlaceholder': 'times or condition',
      'block.functionPlaceholder': 'main()',
      'tool.pen': 'Pen',
      'tool.eraser': 'Eraser',
      'tool.clearStrokes': 'Clear pen strokes',
      'strokes.clear.title': 'Clear all pen strokes?',
      'strokes.clear.confirm': 'Clear',
      'strokes.clear.cancel': 'Cancel',
      'tool.undo': 'Undo',
      'tool.redo': 'Redo',
      'tool.zoomOut': 'Zoom out',
      'tool.zoomIn': 'Zoom in',
      'tool.resetZoom': 'Reset zoom',
      'tool.fit': 'Fit to view',
      'tool.delete': 'Delete selection',
      'tool.clear': 'Clear board',
      'port.label': 'Connect',
      'node.placeholder': 'Type here',
      'node.kind.process': 'Process',
      'node.kind.decision': 'Decision',
      'node.kind.note': 'Note',
      'block.addStep': 'Add step',
      'loading': 'Loading board…',
      'load.failed': 'Could not load the board.',
      'save.failed': 'Could not save the board.',
      'retry': 'Retry',
      'lang.switch': 'Switch language',
      'lang.name.en': 'English',
      'lang.name.zh': '中文',
    };

    const ZH = {
      'tab.title': '画板',
      'guide.title': '画板',
      'guide.description': '用块、积木代码和画笔表达流程与想法，AI 通过工具读写画板。',
      'header.open': '打开画板',
      'empty.title': '画板还是空的',
      'empty.hint': '双击空白处新建卡片，或在工具栏选择形状、积木或画笔。拖拽空白处框选，滚轮平移、Ctrl+滚轮缩放。把卡片右侧的圆点拖到另一张卡片即可连线。',
      'tool.addProcess': '添加步骤',
      'tool.addDecision': '添加判断',
      'tool.addNote': '添加便签',
      'tool.addAction': '添加动作',
      'tool.addIf': '添加如果',
      'tool.addLoop': '添加循环',
      'tool.addFunction': '添加函数',
      'block.action': '动作',
      'block.if': '如果',
      'block.loop': '当',
      'block.function': '函数',
      'block.then': '那么',
      'block.else': '否则',
      'block.addElse': '＋否则',
      'block.delete': '删除积木',
      'block.drag': '拖动积木',
      'block.removeElse': '移除否则',
      'block.actionPlaceholder': '做点什么',
      'block.condPlaceholder': '条件',
      'block.loopPlaceholder': '次数或条件',
      'block.functionPlaceholder': 'main()',
      'tool.pen': '画笔',
      'tool.eraser': '橡皮',
      'tool.clearStrokes': '清除所有画笔',
      'strokes.clear.title': '清除所有画笔？',
      'strokes.clear.confirm': '清除',
      'strokes.clear.cancel': '取消',
      'tool.undo': '撤销',
      'tool.redo': '重做',
      'tool.zoomOut': '缩小',
      'tool.zoomIn': '放大',
      'tool.resetZoom': '恢复 100%',
      'tool.fit': '适应画布',
      'tool.delete': '删除所选',
      'tool.clear': '清空画板',
      'port.label': '连线',
      'node.placeholder': '输入内容',
      'node.kind.process': '步骤',
      'node.kind.decision': '判断',
      'node.kind.note': '便签',
      'block.addStep': '添加积木',
      'loading': '正在载入画板…',
      'load.failed': '无法载入画板。',
      'save.failed': '无法保存画板。',
      'retry': '重试',
      'lang.switch': '切换语言',
      'lang.name.en': 'English',
      'lang.name.zh': '中文',
    };

    const LANGUAGES = ['en', 'zh'];
    const DEFAULT_LANGUAGE = 'en';
    const DICTIONARIES = { en: EN, zh: ZH };
    const languageListeners = new Set();
    let activeLanguage = DEFAULT_LANGUAGE;

    function translate(language, key) {
      return DICTIONARIES[language]?.[key] ?? EN[key] ?? key;
    }

    function getLanguage() {
      return activeLanguage;
    }

    function setLanguage(language) {
      if (!LANGUAGES.includes(language) || language === activeLanguage) return;
      activeLanguage = language;
      for (const listener of [...languageListeners]) listener();
    }

    function subscribeLanguage(listener) {
      languageListeners.add(listener);
      return () => {
        languageListeners.delete(listener);
      };
    }

    function useLanguage() {
      const [language, setCurrent] = React.useState(getLanguage);
      React.useEffect(() => subscribeLanguage(() => setCurrent(getLanguage())), []);
      return language;
    }

    function useTranslate() {
      const language = useLanguage();
      return (key) => translate(language, key);
    }

    const SESSION_CODEC = {
      mode: 'strict',
      typeSymbol: '@deepseek-ai/dsh-session/types#SessionId',
      create: () => zod.z.string(),
      jsonSchema: { type: 'string' },
    };

    const CARD_SCHEMA = {
      type: 'object',
      required: ['id', 'x', 'y', 'w', 'text'],
      properties: {
        id: { type: 'string' },
        x: { type: 'number' },
        y: { type: 'number' },
        w: { type: 'number' },
        text: { type: 'string' },
      },
    };

    const CODE_BLOCK_SCHEMA = zod.z.lazy(() =>
      zod.z.union([
        zod.z.object({ id: zod.z.string(), type: zod.z.literal('action'), text: zod.z.string() }),
        zod.z.object({
          id: zod.z.string(),
          type: zod.z.literal('if'),
          cond: zod.z.string(),
          then: zod.z.array(CODE_BLOCK_SCHEMA),
          else: zod.z.array(CODE_BLOCK_SCHEMA).nullable(),
        }),
        zod.z.object({
          id: zod.z.string(),
          type: zod.z.literal('loop'),
          cond: zod.z.string(),
          body: zod.z.array(CODE_BLOCK_SCHEMA),
        }),
        zod.z.object({
          id: zod.z.string(),
          type: zod.z.literal('function'),
          name: zod.z.string(),
          body: zod.z.array(CODE_BLOCK_SCHEMA),
        }),
      ]),
    );

    const BOARD_CODEC = {
      mode: 'strict',
      typeSymbol: 'Inkboard',
      create: () =>
        zod.z.object({
          version: zod.z.number().optional(),
          blocks: zod.z.array(
            zod.z.object({
              id: zod.z.string(),
              kind: zod.z.enum(BLOCK_KINDS),
              x: zod.z.number(),
              y: zod.z.number(),
              w: zod.z.number(),
              text: zod.z.string(),
            }),
          ),
          links: zod.z.array(
            zod.z.object({ id: zod.z.string(), from: zod.z.string(), to: zod.z.string() }),
          ),
          codes: zod.z.array(
            zod.z.object({
              id: zod.z.string(),
              x: zod.z.number(),
              y: zod.z.number(),
              w: zod.z.number(),
              blocks: zod.z.array(CODE_BLOCK_SCHEMA),
            }),
          ),
          strokes: zod.z.array(
            zod.z.object({ id: zod.z.string(), points: zod.z.array(zod.z.number()), width: zod.z.number() }),
          ),
        }),
      jsonSchema: {
        type: 'object',
        required: ['blocks', 'links', 'codes', 'strokes'],
        properties: {
          version: { type: 'number' },
          blocks: {
            type: 'array',
            items: {
              ...CARD_SCHEMA,
              required: [...CARD_SCHEMA.required, 'kind'],
              properties: { ...CARD_SCHEMA.properties, kind: { type: 'string', enum: BLOCK_KINDS } },
            },
          },
          links: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id', 'from', 'to'],
              properties: { id: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' } },
            },
          },
          codes: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id', 'x', 'y', 'w', 'blocks'],
              properties: {
                id: { type: 'string' },
                x: { type: 'number' },
                y: { type: 'number' },
                w: { type: 'number' },
                blocks: { type: 'array', items: { type: 'object' } },
              },
            },
          },
          strokes: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id', 'points', 'width'],
              properties: {
                id: { type: 'string' },
                points: { type: 'array', items: { type: 'number' } },
                width: { type: 'number' },
              },
            },
          },
        },
      },
    };

    const JSON_TEXT_CODEC = {
      mode: 'strict',
      typeSymbol: 'string',
      create: () => zod.z.string(),
      jsonSchema: { type: 'string' },
    };

    const REMOTE = {
      package: 'inkboard',
      descriptors: [
        {
          id: 'inkboard#inkboard/load',
          service: 'inkboard',
          namespace: 'inkboard',
          method: 'load',
          description: 'Read the thinking board of a Session.',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'session',
              wire: 'sessionId',
              description: 'Session whose board is read.',
              source: 'lookup',
              lookup: 'session',
              codec: SESSION_CODEC,
              strictCodec: SESSION_CODEC,
            },
          ],
          cancellation: { parameter: 'signal' },
          result: { mode: 'src-json' },
        },
        {
          id: 'inkboard#inkboard/save',
          service: 'inkboard',
          namespace: 'inkboard',
          method: 'save',
          description: 'Merge the thinking board of a Session into the shared project board.',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'session',
              wire: 'sessionId',
              description: 'Session whose board is saved.',
              source: 'lookup',
              lookup: 'session',
              codec: SESSION_CODEC,
              strictCodec: SESSION_CODEC,
            },
            {
              name: 'base',
              wire: 'base',
              description: 'Board the client last synced, as JSON; the edits are the difference to `board`.',
              source: 'json',
              codec: JSON_TEXT_CODEC,
              strictCodec: JSON_TEXT_CODEC,
            },
            {
              name: 'board',
              wire: 'board',
              description: 'Blocks, pseudocode cards, and pen strokes drawn on the board.',
              source: 'json',
              codec: BOARD_CODEC,
              strictCodec: BOARD_CODEC,
            },
          ],
          cancellation: { parameter: 'signal' },
          result: { mode: 'src-json' },
        },
      ],
    };

    const CSS = `
[data-inkboard]{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:12px;line-height:18px;--ib-fast:120ms;--ib-base:180ms;--ib-ease:cubic-bezier(.22,.7,.28,1);--ib-ink:${CODE_INK};--ib-action:${CODE_ACCENT.action};--ib-if:${CODE_ACCENT.if};--ib-loop:${CODE_ACCENT.loop};--ib-function:${CODE_ACCENT.function};--ib-action-paper:${CODE_PAPER.action};--ib-if-paper:${CODE_PAPER.if};--ib-loop-paper:${CODE_PAPER.loop};--ib-function-paper:${CODE_PAPER.function};--ib-action-key:var(--ib-action);--ib-if-key:var(--ib-if);--ib-loop-key:var(--ib-loop);--ib-function-key:var(--ib-function)}
[data-inkboard] .ib-toolbar{display:flex;flex:none;flex-wrap:wrap;align-items:center;gap:2px;min-height:38px;padding:4px 6px;border-bottom:1px solid var(--dsw-alias-border-l1)}
[data-inkboard] .ib-tool{display:inline-flex;flex:none;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:7px;appearance:none;color:var(--dsw-alias-label-secondary);background:transparent;font:inherit;cursor:pointer;transition:color var(--ib-fast) var(--ib-ease),background-color var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-tool:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}
[data-inkboard] .ib-tool[aria-pressed="true"]{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent)}
[data-inkboard] .ib-tool:disabled{cursor:default;opacity:.4}
[data-inkboard] .ib-tool.ib-danger:hover:not(:disabled){color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,transparent)}
[data-inkboard] .ib-sep{flex:none;width:1px;height:18px;margin:0 4px;background:var(--dsw-alias-border-l1)}
[data-inkboard] .ib-spacer{flex:1}
[data-inkboard] .ib-zoom{display:inline-flex;flex:none;align-items:center;justify-content:center;min-width:44px;height:28px;padding:0 4px;border:0;border-radius:7px;appearance:none;color:var(--dsw-alias-label-tertiary);background:transparent;font:inherit;font-size:10.5px;font-variant-numeric:tabular-nums;cursor:pointer;transition:color var(--ib-fast) var(--ib-ease),background-color var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-zoom:hover{color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}
[data-inkboard] .ib-lang{display:inline-flex;flex:none;align-items:center;justify-content:center;min-width:34px;height:28px;padding:0 8px;border:0;border-radius:7px;appearance:none;color:var(--dsw-alias-label-secondary);background:transparent;font:inherit;font-size:11px;cursor:pointer;transition:color var(--ib-fast) var(--ib-ease),background-color var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-lang:hover{color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}
[data-inkboard] .ib-canvas{position:relative;flex:1;min-height:0;overflow:hidden;outline:none;touch-action:none;cursor:default;background-image:radial-gradient(circle,color-mix(in srgb,var(--dsw-alias-label-primary) 14%,transparent) 1px,transparent 1px)}
[data-inkboard] .ib-canvas[data-mode="pen"],[data-inkboard] .ib-canvas[data-mode="erase"]{cursor:crosshair}
[data-inkboard] .ib-canvas[data-mode="pen"]:active,[data-inkboard] .ib-canvas[data-mode="erase"]:active{cursor:crosshair}
[data-inkboard] .ib-marquee{position:absolute;z-index:3;border:1px solid var(--dsw-alias-brand-primary);border-radius:4px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);pointer-events:none}
[data-inkboard] .ib-world{position:absolute;left:0;top:0;transform-origin:0 0}
[data-inkboard] .ib-sheet{position:absolute;pointer-events:none;border:1px dashed color-mix(in srgb,var(--dsw-alias-label-primary) 30%,transparent)}
[data-inkboard] .ib-outside{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
[data-inkboard] .ib-outside-veil{fill:color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent)}
[data-inkboard] .ib-canvas[data-mode="pen"] .ib-world,[data-inkboard] .ib-canvas[data-mode="erase"] .ib-world{pointer-events:none}
[data-inkboard] .ib-node{position:absolute;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,var(--dsw-alias-bg-base));box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);cursor:grab;user-select:none;transition:box-shadow var(--ib-fast) var(--ib-ease),border-color var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-node:hover{border-color:color-mix(in srgb,var(--dsw-alias-label-primary) 26%,transparent);box-shadow:0 4px 12px color-mix(in srgb,var(--dsw-alias-label-primary) 12%,transparent)}
[data-inkboard] .ib-node[data-kind="note"]{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 38%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 11%,var(--dsw-alias-bg-base));border-radius:4px 4px 4px 14px}
[data-inkboard] .ib-node[data-kind="decision"]{border:0;border-radius:0;background:transparent;box-shadow:none}
[data-inkboard] .ib-node[data-selected="true"]{box-shadow:0 0 0 2px var(--dsw-alias-brand-primary),0 6px 16px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent)}
[data-inkboard] .ib-node[data-kind="decision"][data-selected="true"]{box-shadow:none}
[data-inkboard] .ib-node[data-kind="decision"][data-selected="true"] .ib-diamond polygon{stroke:var(--dsw-alias-brand-primary);stroke-width:2}
[data-inkboard] .ib-diamond{position:absolute;inset:0;z-index:0;width:100%;height:100%;overflow:visible}
[data-inkboard] .ib-diamond polygon{fill:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,var(--dsw-alias-bg-base));stroke:var(--dsw-alias-border-l1);stroke-width:1;vector-effect:non-scaling-stroke;transition:stroke var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-node[data-kind="decision"]:hover .ib-diamond polygon{stroke:color-mix(in srgb,var(--dsw-alias-label-primary) 34%,transparent)}
[data-inkboard] .ib-node-text{position:absolute;inset:0;z-index:1;box-sizing:border-box;padding:${TEXT.padY}px ${TEXT.padX}px;overflow:hidden;font-size:${TEXT.size}px;line-height:${TEXT.line}px;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none}
[data-inkboard] .ib-node[data-kind="decision"] .ib-node-text{display:flex;align-items:center;justify-content:center;padding:${DIAMOND_PAD}px ${DIAMOND_PAD}px;text-align:center}
[data-inkboard] .ib-node[data-kind="note"] .ib-node-text{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,var(--dsw-alias-label-primary))}
[data-inkboard] .ib-node .ib-node-text.ib-node-placeholder{color:color-mix(in srgb,var(--dsw-alias-label-tertiary) 60%,transparent)}
[data-inkboard] .ib-input{position:absolute;inset:0;z-index:1;box-sizing:border-box;width:100%;height:100%;padding:${TEXT.padY}px ${TEXT.padX}px;border:0;border-radius:inherit;outline:none;resize:none;color:var(--dsw-alias-label-primary);background:transparent;font:inherit;font-size:${TEXT.size}px;line-height:${TEXT.line}px;white-space:pre-wrap;overflow-wrap:anywhere}
[data-inkboard] .ib-node[data-kind="decision"] .ib-input{padding:${DIAMOND_PAD}px ${DIAMOND_PAD}px;text-align:center}
[data-inkboard] .ib-node[data-kind="note"] .ib-input{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,var(--dsw-alias-label-primary))}
[data-inkboard] .ib-port{position:absolute;right:-6px;top:50%;z-index:2;width:12px;height:12px;margin:0;padding:0;border:2px solid var(--dsw-alias-bg-base);border-radius:50%;appearance:none;background:var(--dsw-alias-brand-primary);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);cursor:crosshair;opacity:0;pointer-events:none;transform:translateY(-50%);transition:opacity var(--ib-fast) var(--ib-ease),transform var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-port:hover{transform:translateY(-50%) scale(1.15)}
[data-inkboard] .ib-node:hover .ib-port,[data-inkboard] .ib-node[data-selected="true"] .ib-port{opacity:1;pointer-events:auto}
[data-inkboard] .ib-canvas[data-mode="pen"] .ib-port,[data-inkboard] .ib-canvas[data-mode="erase"] .ib-port{opacity:0;pointer-events:none}
[data-inkboard] .ib-edges{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none}
[data-inkboard] .ib-edge-hit{fill:none;stroke:transparent;stroke-width:14;pointer-events:stroke;cursor:pointer}
[data-inkboard] .ib-canvas[data-mode="pen"] .ib-edge-hit,[data-inkboard] .ib-canvas[data-mode="erase"] .ib-edge-hit{pointer-events:none}
[data-inkboard] .ib-edge-line{fill:none;stroke:color-mix(in srgb,var(--dsw-alias-label-primary) 42%,transparent);stroke-width:1.6;stroke-linecap:round;pointer-events:none;transition:stroke var(--ib-fast) var(--ib-ease),stroke-width var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-edge:hover .ib-edge-line{stroke:var(--dsw-alias-label-primary);stroke-width:2}
[data-inkboard] .ib-edge[data-selected="true"] .ib-edge-line{stroke:var(--dsw-alias-brand-primary);stroke-width:2.2}
[data-inkboard] .ib-arrow{fill:color-mix(in srgb,var(--dsw-alias-label-primary) 55%,transparent)}
[data-inkboard] .ib-edge-preview{fill:none;stroke:var(--dsw-alias-brand-primary);stroke-width:1.6;stroke-dasharray:5 4;pointer-events:none}
[data-inkboard] .ib-strokes{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;color:var(--dsw-alias-label-primary)}
[data-inkboard] .ib-stroke{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
[data-inkboard] .ib-empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:28px;text-align:center;pointer-events:none}
[data-inkboard] .ib-empty-title{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:600}
[data-inkboard] .ib-empty-hint{max-width:280px;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:17px}
[data-inkboard] .ib-state{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:28px;text-align:center}
[data-inkboard] .ib-state-text{max-width:260px;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:17px;overflow-wrap:anywhere}
[data-inkboard] .ib-action{height:26px;margin-top:2px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;appearance:none;color:var(--dsw-alias-label-primary);background:transparent;font:inherit;font-size:11.5px;cursor:pointer}
[data-inkboard] .ib-action:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent)}
[data-inkboard] .ib-banner{display:flex;flex:none;align-items:center;gap:8px;margin:8px 8px 0;padding:6px 9px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent);border-radius:8px;color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,transparent);font-size:11px;line-height:16px}
[data-inkboard] .ib-banner-text{flex:1;min-width:0;overflow-wrap:anywhere}
[data-inkboard] .ib-banner button{flex:none;border:0;appearance:none;color:var(--dsw-alias-label-primary);background:transparent;font:inherit;font-size:11px;cursor:pointer;text-decoration:underline}
[data-inkboard] .ib-confirm{position:absolute;right:10px;bottom:10px;z-index:30;display:flex;align-items:center;gap:6px;max-width:calc(100% - 20px);padding:7px 8px 7px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-base);box-shadow:0 8px 24px color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent);font-size:11px;line-height:16px}
[data-inkboard] .ib-confirm-text{flex:1;min-width:0;color:var(--dsw-alias-label-secondary)}
[data-inkboard] .ib-confirm-button{flex:none;height:24px;padding:0 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;appearance:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;cursor:pointer}
[data-inkboard] .ib-confirm-button:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}
[data-inkboard] .ib-confirm-button.ib-danger{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent)}
[data-inkboard] .ib-confirm-button.ib-danger:hover{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent)}
.ib-header-button{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:6px;appearance:none;color:var(--dsw-alias-label-secondary);background:transparent;cursor:pointer}
.ib-header-button:hover{color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent)}
.ib-header-button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
[data-inkboard] .ib-code{position:absolute;box-sizing:border-box;cursor:grab;user-select:none;touch-action:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.12))}
[data-inkboard] .ib-code:active{cursor:grabbing}
[data-inkboard] .ib-code[data-dragging="true"]{pointer-events:none;opacity:.75}
[data-inkboard] .ib-code[data-selected="true"]{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:4px;border-radius:8px}
[data-inkboard] .ib-code[data-drop-active="true"]{outline:1px dashed var(--dsw-alias-brand-primary);outline-offset:4px;border-radius:8px}
[data-inkboard] .ib-stack{display:flex;flex-direction:column;gap:${CODE.gap}px;padding:${CODE.stackPad}px 0}
[data-inkboard] .ib-add-row{display:flex;flex:none;align-items:center;justify-content:center;box-sizing:border-box;width:100%;height:0;margin:0;padding:0;border:0 dashed transparent;border-radius:5px;appearance:none;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;cursor:pointer;opacity:0;overflow:hidden;transition:height var(--ib-base) var(--ib-ease) 80ms,opacity var(--ib-fast) var(--ib-ease) 80ms,border-width var(--ib-fast) var(--ib-ease) 80ms,border-color var(--ib-fast) var(--ib-ease) 80ms,background-color var(--ib-fast) var(--ib-ease),color var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-block:hover + .ib-add-row,[data-inkboard] .ib-block:focus-within + .ib-add-row,[data-inkboard] .ib-add-row:hover,[data-inkboard] .ib-add-row:focus-visible{height:${CODE.slot}px;opacity:1;border-width:1px;border-color:color-mix(in srgb,var(--dsw-alias-label-primary) 26%,transparent);transition-delay:0ms}
[data-inkboard] .ib-block:has(.ib-block:hover) + .ib-add-row,[data-inkboard] .ib-block:has(.ib-block:focus-within) + .ib-add-row{height:0;opacity:0;border-width:0;border-color:transparent}
[data-inkboard] .ib-add-row:hover{color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent)}
[data-inkboard] .ib-add-row[data-empty="true"]{height:${CODE.slot}px;opacity:1;border-width:1px;border-color:color-mix(in srgb,var(--dsw-alias-label-primary) 26%,transparent);transition:background-color var(--ib-fast) var(--ib-ease),color var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-add-row[data-drop="true"]{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent)}
[data-inkboard] .ib-block-c .ib-block:hover + .ib-add-row,[data-inkboard] .ib-block-c .ib-block:focus-within + .ib-add-row,[data-inkboard] .ib-block-c .ib-add-row:hover,[data-inkboard] .ib-block-c .ib-add-row:focus-visible{border-color:color-mix(in srgb,var(--ib-ink) 30%,transparent);color:color-mix(in srgb,var(--ib-ink) 60%,transparent)}
[data-inkboard] .ib-block-c .ib-add-row{color:color-mix(in srgb,var(--ib-ink) 50%,transparent)}
[data-inkboard] .ib-block-c .ib-add-row[data-empty="true"]{border-color:color-mix(in srgb,var(--ib-ink) 30%,transparent)}
[data-inkboard] .ib-block-c .ib-add-row[data-drop="true"]{border-color:var(--ib-key);color:var(--ib-key);background:color-mix(in srgb,var(--ib-key) 12%,transparent)}
[data-inkboard] .ib-block{position:relative;border-radius:0;color:var(--ib-ink);cursor:grab;background:var(--ib-paper)}
[data-inkboard] .ib-code > .ib-stack > .ib-block::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px var(--ib-key);pointer-events:none}
[data-inkboard] .ib-block-c > .ib-stack > .ib-block + .ib-block{border-top:1px solid var(--ib-line)}
[data-inkboard] .ib-code > .ib-stack > .ib-block:first-of-type{border-radius:8px 8px 0 0}
[data-inkboard] .ib-code > .ib-stack > .ib-block:last-of-type{border-radius:0 0 8px 8px}
[data-inkboard] .ib-block[data-drop="before"]{box-shadow:inset 0 2px 0 var(--ib-ink),inset 0 4px 0 color-mix(in srgb,var(--ib-ink) 30%,transparent)}
[data-inkboard] .ib-block[data-drop="after"]{box-shadow:inset 0 -2px 0 var(--ib-ink),inset 0 -4px 0 color-mix(in srgb,var(--ib-ink) 30%,transparent)}
[data-inkboard] .ib-block[data-dragging="true"]{opacity:.4}
[data-inkboard] .ib-handle{align-self:stretch;flex:none;width:10px;margin:0 2px 0 0;cursor:grab;touch-action:none;opacity:.4;background-image:radial-gradient(circle,color-mix(in srgb,var(--ib-ink) 45%,transparent) 1px,transparent 1.2px);background-size:4px 4px;background-position:center;background-repeat:repeat;transition:opacity var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-handle:hover,[data-inkboard] .ib-handle:active,[data-inkboard] .ib-block:hover .ib-handle{opacity:.9}
[data-inkboard] .ib-block-action{--ib-paper:var(--ib-action-paper);--ib-key:var(--ib-action-key);display:flex;align-items:center;height:${CODE.row}px;padding:0 6px}
[data-inkboard] .ib-block-if{--ib-paper:var(--ib-if-paper);--ib-key:var(--ib-if-key)}
[data-inkboard] .ib-block-loop{--ib-paper:var(--ib-loop-paper);--ib-key:var(--ib-loop-key)}
[data-inkboard] .ib-block-function{--ib-paper:var(--ib-function-paper);--ib-key:var(--ib-function-key)}
[data-inkboard] .ib-block-head{display:flex;align-items:center;gap:4px;height:${CODE.row}px;padding:0 6px;font-size:12px}
[data-inkboard] .ib-block-key{flex:none;color:color-mix(in srgb,var(--ib-ink) 55%,transparent)}
[data-inkboard] .ib-block-head > .ib-block-key:first-of-type{color:var(--ib-key);font-weight:600}
[data-inkboard] .ib-block-input{flex:1;min-width:0;height:24px;padding:0 2px;border:0;border-radius:4px;outline:none;background:transparent;color:inherit;font:inherit;font-size:12px;transition:background-color var(--ib-fast) var(--ib-ease),box-shadow var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-block-input::placeholder{color:color-mix(in srgb,var(--ib-ink) 45%,transparent)}
[data-inkboard] .ib-block-text{flex:1;min-width:0;height:24px;padding:0 2px;overflow:hidden;font-size:12px;line-height:24px;white-space:nowrap;text-overflow:ellipsis;pointer-events:none}
[data-inkboard] .ib-block-text.ib-block-placeholder{color:color-mix(in srgb,var(--ib-ink) 45%,transparent)}
[data-inkboard] .ib-block-input:focus{background:color-mix(in srgb,var(--ib-ink) 8%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ib-ink) 25%,transparent)}
[data-inkboard] .ib-block-tools{display:flex;flex:none;gap:2px;opacity:0;transform:translateX(4px);transition:opacity var(--ib-fast) var(--ib-ease),transform var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-block:hover .ib-block-tools,[data-inkboard] .ib-block:focus-within .ib-block-tools{opacity:1;transform:none}
[data-inkboard] .ib-block-tool{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:6px;appearance:none;background:transparent;color:color-mix(in srgb,var(--ib-ink) 65%,transparent);font:inherit;font-size:14px;line-height:1;cursor:pointer;transition:background-color var(--ib-fast) var(--ib-ease),transform 90ms var(--ib-ease)}
[data-inkboard] .ib-block-tool:hover:not(:disabled){background:color-mix(in srgb,var(--ib-ink) 12%,transparent);color:var(--ib-ink)}
[data-inkboard] .ib-block-tool:active:not(:disabled){transform:scale(.92)}
[data-inkboard] .ib-block-c{border-left:${CODE.spine}px solid;border-left-color:color-mix(in srgb,var(--ib-key) ${CODE_SPINE_MIX},var(--ib-paper));--ib-line:color-mix(in srgb,var(--ib-key) ${CODE_LINE_MIX},transparent);background:transparent}
[data-inkboard] .ib-block-foot{height:${CODE.footer}px}
[data-inkboard] .ib-else-add{display:flex;align-items:center;box-sizing:border-box;width:100%;height:${CODE.elseAdd}px;padding:0 10px;border:0;border-top:1px solid color-mix(in srgb,var(--ib-ink) 10%,transparent);appearance:none;background:color-mix(in srgb,var(--ib-ink) 4%,transparent);color:color-mix(in srgb,var(--ib-ink) 70%,transparent);font:inherit;font-size:11px;text-align:left;cursor:pointer;transition:background-color var(--ib-fast) var(--ib-ease),color var(--ib-fast) var(--ib-ease)}
[data-inkboard] .ib-else-add:hover{background:color-mix(in srgb,var(--ib-ink) 8%,transparent);color:var(--ib-ink)}
[data-inkboard] .ib-else-remove{flex:none;width:22px;height:22px;padding:0;border:0;border-radius:6px;appearance:none;background:transparent;color:color-mix(in srgb,var(--ib-ink) 65%,transparent);font:inherit;font-size:14px;cursor:pointer;transition:background-color var(--ib-fast) var(--ib-ease),transform 90ms var(--ib-ease)}
[data-inkboard] .ib-else-remove:hover{background:color-mix(in srgb,var(--ib-ink) 12%,transparent);color:var(--ib-ink)}
[data-inkboard] .ib-else-remove:active{transform:scale(.92)}
[data-inkboard] .ib-block-action:focus-within,[data-inkboard] .ib-block-head:focus-within{outline:1px solid color-mix(in srgb,var(--ib-ink) 45%,transparent);outline-offset:-1px}
[data-inkboard] .ib-drag-ghost{position:fixed;z-index:20;display:flex;align-items:center;max-width:220px;height:26px;padding:0 10px;border-radius:6px;color:var(--ib-ink);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;box-shadow:0 6px 18px rgba(0,0,0,.28);transform:translate(14px,-50%)}
[data-inkboard] .ib-drag-action{--ib-paper:var(--ib-action-paper);background:var(--ib-paper)}
[data-inkboard] .ib-drag-if{--ib-paper:var(--ib-if-paper);background:var(--ib-paper)}
[data-inkboard] .ib-drag-loop{--ib-paper:var(--ib-loop-paper);background:var(--ib-paper)}
[data-inkboard] .ib-drag-function{--ib-paper:var(--ib-function-paper);background:var(--ib-paper)}
[data-inkboard] .ib-drag-process{background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,var(--dsw-alias-bg-base))}
[data-inkboard] .ib-drag-decision{--ib-paper:var(--ib-if-paper);background:var(--ib-paper)}
[data-inkboard] .ib-drag-note{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,var(--dsw-alias-bg-base))}
[data-inkboard] .ib-add-row:focus-visible,[data-inkboard] .ib-block-tool:focus-visible,[data-inkboard] .ib-else-add:focus-visible,[data-inkboard] .ib-else-remove:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
@media (hover: none){[data-inkboard] .ib-block-tools{opacity:1;transform:none}[data-inkboard] .ib-add-row:not([data-empty="true"]){height:${CODE.slot}px;opacity:1;border-width:1px;border-color:color-mix(in srgb,var(--dsw-alias-label-primary) 26%,transparent)}[data-inkboard] .ib-handle{opacity:.75}}
@media (prefers-reduced-motion: reduce){[data-inkboard] *{transition-duration:1ms !important;animation-duration:1ms !important}}
`;

    function clamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    }

    function roundPoint(value) {
      return Math.round(clamp(value, -SHEET_HALF, SHEET_HALF) * 10) / 10;
    }

    function charWidth(character) {
      const code = character.codePointAt(0);
      if (code >= 0x1100 && (code <= 0x115f || code >= 0x2e80)) return TEXT.size;
      if (character === ' ') return TEXT.size * 0.3;
      return TEXT.size * 0.56;
    }

    function wrapCount(paragraph, width) {
      if (paragraph === '') return 1;
      let lines = 1;
      let used = 0;
      for (const character of paragraph) {
        const step = charWidth(character);
        if (used + step > width && used > 0) {
          lines += 1;
          used = 0;
        }
        used += step;
      }
      return lines;
    }

    function blockHeight(block) {
      const inset = block.kind === 'decision' ? DIAMOND_PAD : TEXT.padX;
      const usable = Math.max(24, block.w - inset * 2);
      let lines = 0;
      for (const paragraph of String(block.text ?? '').split('\n')) lines += wrapCount(paragraph, usable);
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

    function codeHeight(code) {
      return codeStackHeight(code.blocks);
    }

    function emptyBoard() {
      return { version: 2, blocks: [], links: [], codes: [], strokes: [] };
    }

    function snapToGrid(value) {
      return Math.round(value / GRID) * GRID;
    }

    function boxesOverlap(left, right) {
      return left.x < right.x + right.width && left.x + left.width > right.x
        && left.y < right.y + right.height && left.y + left.height > right.y;
    }

    function blockCenter(block) {
      return { x: block.x + block.w / 2, y: block.y + blockHeight(block) / 2 };
    }

    function edgePath(from, to) {
      const a = blockCenter(from);
      const b = blockCenter(to);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (Math.abs(dx) >= Math.abs(dy)) {
        const direction = dx >= 0 ? 1 : -1;
        const startX = from.x + (direction > 0 ? from.w : 0);
        const endX = to.x + (direction > 0 ? 0 : to.w);
        const curve = Math.max(36, Math.abs(endX - startX) * 0.5);
        return `M ${startX} ${a.y} C ${startX + direction * curve} ${a.y}, ${endX - direction * curve} ${b.y}, ${endX} ${b.y}`;
      }
      const direction = dy >= 0 ? 1 : -1;
      const startY = from.y + (direction > 0 ? blockHeight(from) : 0);
      const endY = to.y + (direction > 0 ? 0 : blockHeight(to));
      const curve = Math.max(36, Math.abs(endY - startY) * 0.5);
      return `M ${a.x} ${startY} C ${a.x} ${startY + direction * curve}, ${b.x} ${endY - direction * curve}, ${b.x} ${endY}`;
    }

    function previewPath(from, point) {
      const a = blockCenter(from);
      const curve = Math.max(30, Math.hypot(point.x - a.x, point.y - a.y) / 2);
      return `M ${a.x} ${a.y} C ${a.x + curve} ${a.y}, ${point.x - curve} ${point.y}, ${point.x} ${point.y}`;
    }

    function strokePoints(stroke) {
      const pairs = [];
      for (let index = 0; index + 1 < stroke.points.length; index += 2) {
        pairs.push(`${stroke.points[index]},${stroke.points[index + 1]}`);
      }
      return pairs.join(' ');
    }

    function fitViewFor(board, size) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      const grow = (x, y) => {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      };
      for (const block of board.blocks) {
        grow(block.x, block.y);
        grow(block.x + block.w, block.y + blockHeight(block));
      }
      for (const code of board.codes) {
        grow(code.x, code.y);
        grow(code.x + code.w, code.y + codeHeight(code));
      }
      for (const stroke of board.strokes) {
        for (let index = 0; index + 1 < stroke.points.length; index += 2) {
          grow(stroke.points[index], stroke.points[index + 1]);
        }
      }
      if (minX === Infinity) return { x: 0, y: 0, zoom: 1 };
      const padding = 44;
      const width = Math.max(1, maxX - minX);
      const height = Math.max(1, maxY - minY);
      const zoom = clamp(
        Math.min((size.width - padding * 2) / width, (size.height - padding * 2) / height, 1),
        MIN_ZOOM,
        MAX_ZOOM,
      );
      return {
        zoom,
        x: size.width / 2 - ((minX + maxX) / 2) * zoom,
        y: size.height / 2 - ((minY + maxY) / 2) * zoom,
      };
    }

    function hydrateCards(rawItems, kinds, minWidth, maxWidth, defaultWidth, maxText) {
      const cards = [];
      const ids = new Set();
      for (const item of Array.isArray(rawItems) ? rawItems : []) {
        if (item === null || typeof item !== 'object') continue;
        if (typeof item.id !== 'string' || item.id === '' || ids.has(item.id)) continue;
        const card = {
          id: item.id,
          x: Number.isFinite(item.x) ? clamp(item.x, -SHEET_HALF, SHEET_HALF) : 0,
          y: Number.isFinite(item.y) ? clamp(item.y, -SHEET_HALF, SHEET_HALF) : 0,
          w: Number.isFinite(item.w) ? clamp(item.w, minWidth, maxWidth) : defaultWidth,
          text: typeof item.text === 'string' ? item.text.slice(0, maxText) : '',
        };
        if (kinds !== undefined) card.kind = kinds.includes(item.kind) ? item.kind : 'process';
        cards.push(card);
        ids.add(item.id);
      }
      return { cards, ids };
    }

    function hydrateCodeBlocks(rawBlocks, depth, budget) {
      const blocks = [];
      const ids = new Set();
      if (depth > MAX_CODE_DEPTH) return blocks;
      for (const item of Array.isArray(rawBlocks) ? rawBlocks : []) {
        if (budget.left <= 0) break;
        if (item === null || typeof item !== 'object') continue;
        if (typeof item.id !== 'string' || item.id === '' || ids.has(item.id)) continue;
        const field = (value) => (typeof value === 'string' ? value.slice(0, MAX_FIELD_TEXT) : '');
        if (item.type === 'action') {
          budget.left -= 1;
          ids.add(item.id);
          blocks.push({ id: item.id, type: 'action', text: field(item.text) });
        } else if (item.type === 'if') {
          budget.left -= 1;
          ids.add(item.id);
          blocks.push({
            id: item.id,
            type: 'if',
            cond: field(item.cond),
            then: hydrateCodeBlocks(item.then, depth + 1, budget),
            else: Array.isArray(item.else) ? hydrateCodeBlocks(item.else, depth + 1, budget) : null,
          });
        } else if (item.type === 'loop') {
          budget.left -= 1;
          ids.add(item.id);
          blocks.push({ id: item.id, type: 'loop', cond: field(item.cond), body: hydrateCodeBlocks(item.body, depth + 1, budget) });
        } else if (item.type === 'function') {
          budget.left -= 1;
          ids.add(item.id);
          blocks.push({ id: item.id, type: 'function', name: field(item.name), body: hydrateCodeBlocks(item.body, depth + 1, budget) });
        }
      }
      return blocks;
    }

    function hydrateCodes(rawCodes) {
      const codes = [];
      const ids = new Set();
      for (const item of Array.isArray(rawCodes) ? rawCodes : []) {
        if (item === null || typeof item !== 'object') continue;
        if (typeof item.id !== 'string' || item.id === '' || ids.has(item.id)) continue;
        ids.add(item.id);
        let blocks;
        if (Array.isArray(item.blocks)) {
          blocks = hydrateCodeBlocks(item.blocks, 1, { left: MAX_CODE_BLOCKS });
        } else {
          blocks = [];
          for (const line of String(item.text ?? '').split('\n')) {
            if (line.trim() === '') continue;
            blocks.push({ id: `m${blocks.length}`, type: 'action', text: line.trim().slice(0, MAX_FIELD_TEXT) });
          }
        }
        if (blocks.length === 0) continue;
        codes.push({
          id: item.id,
          x: Number.isFinite(item.x) ? clamp(item.x, -SHEET_HALF, SHEET_HALF) : 0,
          y: Number.isFinite(item.y) ? clamp(item.y, -SHEET_HALF, SHEET_HALF) : 0,
          w: Number.isFinite(item.w) ? clamp(item.w, MIN_CODE_WIDTH, MAX_CODE_WIDTH) : CODE_WIDTH,
          blocks,
        });
      }
      return codes;
    }

    function newCodeBlock(type) {
      const id = newId('b');
      if (type === 'if') return { id, type, cond: '', then: [], else: null };
      if (type === 'loop') return { id, type, cond: '', body: [] };
      if (type === 'function') return { id, type, name: '', body: [] };
      return { id, type: 'action', text: '' };
    }

    function codeBody(block) {
      return block.type === 'if' ? block.then : block.body;
    }

    function codeBranch(block) {
      return block.type === 'if' ? 'then' : 'body';
    }

    function isCodeContainer(type) {
      return type === 'if' || type === 'loop' || type === 'function';
    }

    function isComposingKey(event) {
      return event.isComposing === true || event.nativeEvent?.isComposing === true || event.keyCode === 229;
    }

    function sameStep(left, right) {
      return left.i === right.i && left.branch === right.branch;
    }

    function samePath(left, right) {
      if (left.length !== right.length) return false;
      for (let index = 0; index < left.length; index += 1) {
        if (!sameStep(left[index], right[index])) return false;
      }
      return true;
    }

    function pathKey(path) {
      return JSON.stringify(path);
    }

    function insideBlock(fromPath, fromIndex, targetPath) {
      if (targetPath.length <= fromPath.length) return false;
      for (let index = 0; index < fromPath.length; index += 1) {
        if (!sameStep(fromPath[index], targetPath[index])) return false;
      }
      return targetPath[fromPath.length].i === fromIndex;
    }

    function stackAt(blocks, path) {
      let stack = blocks;
      for (const step of path) {
        const block = stack[step.i];
        if (block === undefined) return [];
        stack = block[step.branch] ?? [];
      }
      return stack;
    }

    function moveBlockTo(blocks, fromPath, fromIndex, targetPath, targetIndex) {
      const block = stackAt(blocks, fromPath)[fromIndex];
      if (block === undefined) return null;
      if (insideBlock(fromPath, fromIndex, targetPath)) return null;
      const same = samePath(fromPath, targetPath);
      let insertIndex = targetIndex;
      let insertPath = targetPath;
      if (same) {
        if (targetIndex === fromIndex || targetIndex === fromIndex + 1) return null;
        if (targetIndex > fromIndex) insertIndex -= 1;
      } else if (samePath(fromPath, targetPath.slice(0, fromPath.length))) {
        const step = targetPath[fromPath.length];
        if (step.i > fromIndex) {
          insertPath = [
            ...targetPath.slice(0, fromPath.length),
            { ...step, i: step.i - 1 },
            ...targetPath.slice(fromPath.length + 1),
          ];
        }
      }
      const removed = mapStack(blocks, fromPath, (items) => items.filter((_, index) => index !== fromIndex));
      const inserted = mapStack(removed, insertPath, (items) => [
        ...items.slice(0, insertIndex),
        block,
        ...items.slice(insertIndex),
      ]);
      return { blocks: inserted, block };
    }

    function mapStack(blocks, path, fn) {
      if (path.length === 0) return fn(blocks);
      const [step, ...rest] = path;
      return blocks.map((block, index) =>
        index === step.i ? { ...block, [step.branch]: mapStack(block[step.branch], rest, fn) } : block,
      );
    }

    function hydrate(raw) {
      const source = raw !== null && typeof raw === 'object' ? raw : {};
      const legacy = source.version === 1 || (source.blocks === undefined && Array.isArray(source.nodes));
      const { cards: blocks, ids: blockIds } = hydrateCards(
        legacy ? source.nodes : source.blocks, BLOCK_KINDS, MIN_NODE_WIDTH, MAX_NODE_WIDTH, 200, MAX_BLOCK_TEXT,
      );
      const codes = hydrateCodes(source.codes);
      const links = [];
      const linkKeys = new Set();
      const linkIds = new Set();
      for (const item of Array.isArray(legacy ? source.edges : source.links) ? (legacy ? source.edges : source.links) : []) {
        if (item === null || typeof item !== 'object') continue;
        if (typeof item.from !== 'string' || typeof item.to !== 'string') continue;
        if (!blockIds.has(item.from) || !blockIds.has(item.to) || item.from === item.to) continue;
        const key = `${item.from}\u0000${item.to}`;
        if (linkKeys.has(key)) continue;
        linkKeys.add(key);
        let id = typeof item.id === 'string' && item.id !== '' && !linkIds.has(item.id) ? item.id : `e${links.length}`;
        while (linkIds.has(id)) id = `${id}x`;
        linkIds.add(id);
        links.push({ id, from: item.from, to: item.to });
      }
      const strokes = [];
      const strokeIds = new Set();
      for (const item of Array.isArray(source.strokes) ? source.strokes : []) {
        if (item === null || typeof item !== 'object') continue;
        if (typeof item.id !== 'string' || item.id === '' || strokeIds.has(item.id)) continue;
        if (!Array.isArray(item.points) || item.points.length < 4) continue;
        const points = [];
        for (let index = 0; index + 1 < item.points.length && points.length < MAX_STROKE_POINTS * 2; index += 2) {
          const x = item.points[index];
          const y = item.points[index + 1];
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
          points.push(roundPoint(x), roundPoint(y));
        }
        if (points.length < 4) continue;
        strokeIds.add(item.id);
        strokes.push({
          id: item.id,
          points,
          width: Number.isFinite(item.width) ? clamp(item.width, 0.5, 24) : PEN_WIDTH,
        });
      }
      return { version: 2, blocks, links, codes, strokes };
    }

    function circleSegmentInterval(ax, ay, bx, by, cx, cy, radius) {
      const dx = bx - ax;
      const dy = by - ay;
      const fx = ax - cx;
      const fy = ay - cy;
      const lengthSquared = dx * dx + dy * dy;
      if (lengthSquared === 0) return fx * fx + fy * fy <= radius * radius ? [0, 1] : null;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - radius * radius;
      const discriminant = b * b - 4 * lengthSquared * c;
      if (discriminant <= 0) return null;
      const root = Math.sqrt(discriminant);
      const start = Math.max(0, (-b - root) / (2 * lengthSquared));
      const end = Math.min(1, (-b + root) / (2 * lengthSquared));
      return start > end ? null : [start, end];
    }

    function splitStroke(stroke, point, radius) {
      const threshold = radius + stroke.width / 2;
      const points = stroke.points;
      const pieces = [];
      let current = [];
      const flush = () => {
        if (current.length >= 4) pieces.push(current);
        current = [];
      };
      const append = (ax, ay, bx, by) => {
        if (current.length === 0) current.push(ax, ay);
        current.push(bx, by);
      };
      for (let index = 0; index + 3 < points.length; index += 2) {
        const ax = points[index];
        const ay = points[index + 1];
        const bx = points[index + 2];
        const by = points[index + 3];
        const interval = circleSegmentInterval(ax, ay, bx, by, point.x, point.y, threshold);
        if (interval === null) {
          append(ax, ay, bx, by);
          continue;
        }
        const [start, end] = interval;
        if (start > 0) append(ax, ay, ax + (bx - ax) * start, ay + (by - ay) * start);
        flush();
        if (end < 1) current = [ax + (bx - ax) * end, ay + (by - ay) * end, bx, by];
      }
      flush();
      if (
        pieces.length === 1
        && pieces[0].length === points.length
        && pieces[0].every((value, index) => value === points[index])
      ) return [stroke];
      return pieces.map((piecePoints) => ({ ...stroke, points: piecePoints }));
    }

    let idSeed = 0;

    function newId(prefix) {
      idSeed += 1;
      return `${prefix}${Date.now().toString(36)}${idSeed.toString(36)}`;
    }

    function icon(children, size = 14) {
      return h(
        'svg',
        {
          className: 'ib-icon',
          width: size,
          height: size,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        children,
      );
    }

    function IconPlus({ size = 14 }) {
      return icon([h('path', { key: 'a', d: 'M8 3v10M3 8h10' })], size);
    }

    function IconMinus({ size = 14 }) {
      return icon([h('path', { key: 'a', d: 'M3 8h10' })], size);
    }

    function IconFit({ size = 14 }) {
      return icon(
        [
          h('path', { key: 'a', d: 'M2.5 6V3.5H5' }),
          h('path', { key: 'b', d: 'M11 2.5h2.5V5' }),
          h('path', { key: 'c', d: 'M13.5 10v2.5H11' }),
          h('path', { key: 'd', d: 'M5 13.5H2.5V11' }),
        ],
        size,
      );
    }

    function IconTrash({ size = 14 }) {
      return icon(
        [
          h('path', { key: 'a', d: 'M2.5 4.5h11' }),
          h('path', { key: 'b', d: 'M6 4.5V3h4v1.5' }),
          h('path', { key: 'c', d: 'M4 4.5l.6 8.1a1 1 0 001 .9h4.8a1 1 0 001-.9l.6-8.1' }),
        ],
        size,
      );
    }

    function IconUndo({ size = 14 }) {
      return icon(
        [
          h('path', { key: 'a', d: 'M6 4.5L3 7.5l3 3' }),
          h('path', { key: 'b', d: 'M3 7.5h5.5a3.5 3.5 0 010 7H6' }),
        ],
        size,
      );
    }

    function IconRedo({ size = 14 }) {
      return icon(
        [
          h('path', { key: 'a', d: 'M10 4.5l3 3-3 3' }),
          h('path', { key: 'b', d: 'M13 7.5H7.5a3.5 3.5 0 000 7H10' }),
        ],
        size,
      );
    }

    function IconClear({ size = 14 }) {
      return icon(
        [
          h('rect', { key: 'a', x: 2.5, y: 3.5, width: 11, height: 9, rx: 2 }),
          h('path', { key: 'b', d: 'M6 7l4 4M10 7l-4 4' }),
        ],
        size,
      );
    }

    function IconProcess({ size = 14 }) {
      return icon([h('rect', { key: 'a', x: 2.5, y: 4, width: 11, height: 8, rx: 2 })], size);
    }

    function IconDecision({ size = 14 }) {
      return icon([h('path', { key: 'a', d: 'M8 2.5L13.5 8 8 13.5 2.5 8z' })], size);
    }

    function IconNote({ size = 14 }) {
      return icon([h('path', { key: 'a', d: 'M3 3h10v7l-3 3H3z' }), h('path', { key: 'b', d: 'M10 13v-3h3' })], size);
    }

    function IconAction({ size = 14 }) {
      return icon([h('path', { key: 'a', d: 'M5.5 3.5l6.5 4.5-6.5 4.5z' })], size);
    }

    function IconIf({ size = 14 }) {
      return icon(
        [
          h('path', { key: 'a', d: 'M2.5 3.5h11' }),
          h('path', { key: 'b', d: 'M2.5 3.5v4h3.5' }),
          h('path', { key: 'c', d: 'M13.5 3.5v4H10' }),
        ],
        size,
      );
    }

    function IconLoop({ size = 14 }) {
      return icon(
        [
          h('path', { key: 'a', d: 'M12.5 8a4.5 4.5 0 01-8.3 2.6' }),
          h('path', { key: 'b', d: 'M2.5 12.5v-3h3' }),
          h('path', { key: 'c', d: 'M3.5 8a4.5 4.5 0 018.3-2.6' }),
          h('path', { key: 'd', d: 'M13.5 3.5v3h-3' }),
        ],
        size,
      );
    }

    function IconFunction({ size = 14 }) {
      return icon(
        [
          h('path', { key: 'a', d: 'M9.5 2.5c-1.4 0-2.1.7-2.3 2l-1.5 7.5c-.2 1.1-.9 1.5-1.9 1.5' }),
          h('path', { key: 'b', d: 'M4.5 6.5h4.5' }),
        ],
        size,
      );
    }

    function IconPen({ size = 14 }) {
      return icon([h('path', { key: 'a', d: 'M11 2.5l2.5 2.5L6 12.5l-3.2.7.7-3.2L11 2.5z' })], size);
    }

    function IconEraser({ size = 14 }) {
      return icon(
        [
          h('path', { key: 'a', d: 'M6.5 13.5H13' }),
          h('path', { key: 'b', d: 'M3.2 9.3l6.1-6.1a1 1 0 011.4 0l2.1 2.1a1 1 0 010 1.4l-6.1 6.1H4.6l-1.4-1.4a1 1 0 010-1.4z' }),
        ],
        size,
      );
    }

    function IconClearStrokes({ size = 14 }) {
      return icon(
        [
          h('path', { key: 'a', d: 'M2.5 6c1.7-2 3.3 2 5 0s3.3 2 5 0' }),
          h('path', { key: 'b', d: 'M9.5 10.5l3.5 3.5M13 10.5l-3.5 3.5' }),
        ],
        size,
      );
    }

    function IconBoard({ size = 16 }) {
      return icon(
        [
          h('rect', { key: 'a', x: 2, y: 3, width: 5, height: 4, rx: 1 }),
          h('rect', { key: 'b', x: 9, y: 3, width: 5, height: 4, rx: 1 }),
          h('rect', { key: 'c', x: 5.5, y: 9, width: 5, height: 4, rx: 1 }),
          h('path', { key: 'd', d: 'M4.5 7v2.5M11.5 7v2.5' }),
        ],
        size,
      );
    }

    function registerUi(ctx) {
      function BoardTab({ sessionId }) {
        const t = useTranslate();
        const [board, setBoard] = React.useState(emptyBoard);
        const [status, setStatus] = React.useState('loading');
        const [loadError, setLoadError] = React.useState(null);
        const [saveError, setSaveError] = React.useState(null);
        const [reload, setReload] = React.useState(0);
        const [selection, setSelection] = React.useState([]);
        const [editing, setEditing] = React.useState(null);
        const [connect, setConnect] = React.useState(null);
        const [mode, setMode] = React.useState('select');
        const [draft, setDraft] = React.useState(null);
        const [drag, setDrag] = React.useState(null);
        const [marquee, setMarquee] = React.useState(null);
        const [confirmClearStrokes, setConfirmClearStrokes] = React.useState(false);
        const [view, setView] = React.useState({ x: 0, y: 0, zoom: 1 });
        const [canvasSize, setCanvasSize] = React.useState({ width: 0, height: 0 });
        const [, bumpFocus] = React.useState(0);
        const canvasRef = React.useRef(null);
        const viewRef = React.useRef(view);
        const boardRef = React.useRef(board);
        const historyRef = React.useRef({ past: [], future: [], group: null, at: 0 });
        const gestureRef = React.useRef(0);
        const sessionRef = React.useRef(sessionId);
        const savedRef = React.useRef('');
        const revRef = React.useRef(0);
        const statusRef = React.useRef('loading');
        const busyRef = React.useRef(false);
        const saveChainRef = React.useRef(Promise.resolve());
        const pendingRef = React.useRef(null);
        const timerRef = React.useRef(0);
        const aliveRef = React.useRef(true);
        const focusRequest = React.useRef(null);
        viewRef.current = view;
        sessionRef.current = sessionId;
        statusRef.current = status;
        busyRef.current = editing !== null || drag !== null || draft !== null
          || marquee !== null || connect !== null;

        function nextGesture() {
          gestureRef.current += 1;
          return `gesture:${gestureRef.current}`;
        }

        function recordHistory(before, group, windowMs) {
          const history = historyRef.current;
          const at = Date.now();
          history.future = [];
          if (group !== null && group === history.group && at - history.at < windowMs) {
            history.at = at;
            return;
          }
          history.past.push(before);
          if (history.past.length > HISTORY_LIMIT) history.past.shift();
          history.group = group;
          history.at = at;
        }

        function updateBoard(updater, group = null, windowMs = 0) {
          const previous = boardRef.current;
          const next = typeof updater === 'function' ? updater(previous) : updater;
          if (next === previous) return undefined;
          recordHistory(previous, group, windowMs);
          boardRef.current = next;
          setBoard(next);
          return next;
        }

        function resetHistory() {
          const history = historyRef.current;
          history.past = [];
          history.future = [];
          history.group = null;
          history.at = 0;
        }

        function settleHistory(target) {
          setEditing(null);
          setConnect(null);
          setDraft(null);
          setDrag(null);
          setMarquee(null);
          setSelection((current) => current.filter((item) => {
            if (item.type === 'block') return target.blocks.some((block) => block.id === item.id);
            if (item.type === 'code') return target.codes.some((code) => code.id === item.id);
            return target.links.some((link) => link.id === item.id);
          }));
        }

        function undo() {
          const history = historyRef.current;
          const previous = history.past.pop();
          if (previous === undefined) return;
          history.future.push(boardRef.current);
          history.group = null;
          boardRef.current = previous;
          setBoard(previous);
          settleHistory(previous);
        }

        function redo() {
          const history = historyRef.current;
          const next = history.future.pop();
          if (next === undefined) return;
          history.past.push(boardRef.current);
          history.group = null;
          boardRef.current = next;
          setBoard(next);
          settleHistory(next);
        }

        function isChosen(type, id) {
          return selection.some((item) => item.type === type && item.id === id);
        }

        React.useEffect(() => {
          aliveRef.current = true;
          return () => {
            aliveRef.current = false;
          };
        }, []);

        React.useEffect(() => {
          if (editing === null) return undefined;
          if (typeof document.addEventListener !== 'function') return undefined;
          const onPointerDown = (event) => {
            const field = event.target?.closest?.('[data-board-input], .ib-input');
            if (field !== null && field !== undefined) return;
            finishEditing();
          };
          document.addEventListener('pointerdown', onPointerDown, true);
          return () => document.removeEventListener('pointerdown', onPointerDown, true);
        }, [editing]);

        React.useEffect(() => {
          const element = canvasRef.current;
          if (element === null || element === undefined) return undefined;
          const measure = () => {
            const width = element.clientWidth ?? 0;
            const height = element.clientHeight ?? 0;
            if (width <= 0 || height <= 0) return;
            setCanvasSize((current) =>
              current.width === width && current.height === height ? current : { width, height });
          };
          measure();
          const observer = new ResizeObserver(measure);
          observer.observe(element);
          return () => observer.disconnect();
        }, []);

        function viewportSize() {
          const element = canvasRef.current;
          return {
            width: element?.clientWidth || 360,
            height: element?.clientHeight || 320,
          };
        }

        function toWorld(clientX, clientY) {
          const element = canvasRef.current;
          const rect = element?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
          const current = viewRef.current;
          return {
            x: (clientX - rect.left - current.x) / current.zoom,
            y: (clientY - rect.top - current.y) / current.zoom,
          };
        }

        function centerPoint() {
          const size = viewportSize();
          const current = viewRef.current;
          return {
            x: (size.width / 2 - current.x) / current.zoom,
            y: (size.height / 2 - current.y) / current.zoom,
          };
        }

        function focusCanvas() {
          canvasRef.current?.focus?.({ preventScroll: true });
        }

        function requestFocus(id) {
          if (id === null || id === undefined) return;
          focusRequest.current = id;
          bumpFocus((tick) => tick + 1);
        }

        function focusCodeBlock(id) {
          if (id === null || id === undefined) return;
          setEditing(id);
          requestFocus(id);
        }

        function codeInputRef(id) {
          return (element) => {
            if (element === null || focusRequest.current !== id) return;
            focusRequest.current = null;
            element.focus({ preventScroll: true });
            const end = typeof element.value === 'string' ? element.value.length : 0;
            element.setSelectionRange(end, end);
          };
        }

        function findCode(id) {
          return boardRef.current.codes.find((code) => code.id === id) ?? null;
        }

        function addBlock(kind, point) {
          const target = point ?? centerPoint();
          const width = NODE_WIDTH[kind] ?? 200;
          const block = {
            id: newId('n'),
            kind,
            x: Math.round(target.x - width / 2),
            y: Math.round(target.y - 20),
            w: width,
            text: '',
          };
          updateBoard((current) => ({ ...current, blocks: [...current.blocks, block] }));
          setSelection([{ type: 'block', id: block.id }]);
          setEditing(block.id);
        }

        function addCodeBlock(type, point) {
          const target = point ?? freePoint();
          const block = newCodeBlock(type);
          const segment = {
            id: newId('c'),
            x: Math.round(target.x - CODE_WIDTH / 2),
            y: Math.round(target.y - CODE.row / 2),
            w: CODE_WIDTH,
            blocks: [block],
          };
          updateBoard((current) => ({ ...current, codes: [...current.codes, segment] }));
          setSelection([{ type: 'code', id: segment.id }]);
          focusCodeBlock(block.id);
        }

        function freePoint() {
          const point = centerPoint();
          const offset = (boardRef.current.codes.length % 5) * 28;
          return { x: point.x + offset, y: point.y + offset };
        }

        function insideCanvas(clientX, clientY) {
          const rect = canvasRef.current?.getBoundingClientRect?.() ?? { left: 0, top: 0, width: 360, height: 320 };
          return clientX >= rect.left && clientX <= rect.left + rect.width
            && clientY >= rect.top && clientY <= rect.top + rect.height;
        }

        function removeCodeGroup(codeId) {
          updateBoard((current) => ({ ...current, codes: current.codes.filter((code) => code.id !== codeId) }));
          setSelection((current) => current.filter((item) => !(item.type === 'code' && item.id === codeId)));
        }

        function addLink(from, to) {
          if (from === to) return;
          updateBoard((current) => {
            if (current.links.some((link) => link.from === from && link.to === to)) return current;
            return { ...current, links: [...current.links, { id: newId('e'), from, to }] };
          });
        }

        function removeSelection() {
          if (selection.length === 0) return;
          const blockIds = new Set();
          const codeIds = new Set();
          const linkIds = new Set();
          for (const item of selection) {
            if (item.type === 'block') blockIds.add(item.id);
            else if (item.type === 'code') codeIds.add(item.id);
            else linkIds.add(item.id);
          }
          updateBoard((current) => ({
            ...current,
            blocks: current.blocks.filter((block) => !blockIds.has(block.id)),
            codes: current.codes.filter((code) => !codeIds.has(code.id)),
            links: current.links.filter((link) => !linkIds.has(link.id)
              && !blockIds.has(link.from) && !blockIds.has(link.to)),
          }));
          if (editing !== null && blockIds.has(editing)) setEditing(null);
          if (editing !== null && codeIds.has(editing)) setEditing(null);
          setSelection([]);
        }

        function clearBoard() {
          const current = boardRef.current;
          if (current.blocks.length + current.codes.length + current.strokes.length === 0) return;
          updateBoard(emptyBoard());
          setSelection([]);
          setEditing(null);
          setConnect(null);
          setDrag(null);
          setDraft(null);
          setMarquee(null);
          setConfirmClearStrokes(false);
        }

        function clearStrokes() {
          setConfirmClearStrokes(false);
          updateBoard((current) => (current.strokes.length === 0 ? current : { ...current, strokes: [] }));
        }

        function updateText(id, text) {
          updateBoard((current) => ({
            ...current,
            blocks: current.blocks.map((block) => (block.id === id ? { ...block, text } : block)),
          }), `text:${id}`, HISTORY_COALESCE_MS);
        }

        function finishEditing() {
          setEditing(null);
          flushSave();
        }

        function finishCodeEditing(id) {
          setEditing((current) => (current === id ? null : current));
          flushSave();
        }

        function updateCode(codeId, fn, group = null, windowMs = 0) {
          updateBoard((current) => ({
            ...current,
            codes: current.codes.map((code) => (code.id === codeId ? fn(code) : code)),
          }), group, windowMs);
        }

        function setCodeBlocks(codeId, blocks, group = null, windowMs = 0) {
          updateCode(codeId, (code) => ({ ...code, blocks }), group, windowMs);
        }

        function editCodeStack(codeId, path, edit, group = null, windowMs = 0) {
          updateCode(codeId, (code) => ({ ...code, blocks: mapStack(code.blocks, path, edit) }), group, windowMs);
        }

        function insertBlock(codeId, path, index, type) {
          const block = newCodeBlock(type);
          editCodeStack(codeId, path, (stack) => [...stack.slice(0, index), block, ...stack.slice(index)]);
          focusCodeBlock(block.id);
          return block;
        }

        function blockLabel(block) {
          if (block.type === 'action') return block.text.trim() === '' ? t('block.action') : block.text.trim();
          if (block.type === 'function') return `${t('block.function')} ${block.name}`.trim();
          return `${t(`block.${block.type}`)} ${block.cond}`.trim();
        }

        function dropTargetAt(clientX, clientY) {
          const element = document.elementFromPoint?.(clientX, clientY);
          if (element === null || element === undefined) return null;
          const slot = element.closest?.('[data-drop-row],[data-drop-stack]');
          if (slot === null || slot === undefined) return null;
          const codeId = slot.dataset?.dropCode;
          if (typeof codeId !== 'string') return null;
          const path = JSON.parse(slot.dataset.dropPath);
          if (slot.hasAttribute('data-drop-row')) {
            const rect = slot.getBoundingClientRect();
            const after = clientY > rect.top + rect.height / 2;
            return { codeId, path, index: Number(slot.dataset.dropIndex) + (after ? 1 : 0) };
          }
          const rows = slot.children === undefined
            ? undefined
            : Array.from(slot.children).filter((row) => row.hasAttribute?.('data-drop-row') === true);
          if (rows !== undefined && rows.length > 0) {
            for (const row of rows) {
              const rect = row.getBoundingClientRect();
              if (clientY < rect.top + rect.height / 2) {
                return { codeId, path, index: Number(row.dataset.dropIndex) };
              }
            }
          }
          return { codeId, path, index: Number(slot.dataset.dropCount) };
        }

        function resolveDrop(source, clientX, clientY) {
          return dropTargetAt(clientX, clientY);
        }

        function beginBlockDrag(event, source, label, onTap) {
          if (event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          const startX = event.clientX;
          const startY = event.clientY;
          let moved = false;
          const move = (moveEvent) => {
            if (!moved && Math.abs(moveEvent.clientX - startX) + Math.abs(moveEvent.clientY - startY) < DRAG_THRESHOLD) {
              return;
            }
            moved = true;
            setDrag({
              ...source,
              label,
              x: moveEvent.clientX,
              y: moveEvent.clientY,
              target: source.kind === 'block'
                ? null
                : resolveDrop(source, moveEvent.clientX, moveEvent.clientY),
            });
          };
          const stop = (upEvent) => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            setDrag(null);
            if (!moved) {
              if (onTap !== undefined) onTap();
              return;
            }
            if (source.kind === 'block') {
              if (insideCanvas(upEvent.clientX, upEvent.clientY)) {
                addBlock(source.type, toWorld(upEvent.clientX, upEvent.clientY));
              }
              return;
            }
            const target = resolveDrop(source, upEvent.clientX, upEvent.clientY);
            if (target !== null) {
              applyBlockDrop(source, target);
              return;
            }
            if (!insideCanvas(upEvent.clientX, upEvent.clientY)) return;
            const point = toWorld(upEvent.clientX, upEvent.clientY);
            if (source.kind === 'code') addCodeBlock(source.type, point);
            else detachBlockToCanvas(source, point);
          };
          const cancel = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            setDrag(null);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', stop);
          window.addEventListener('pointercancel', cancel);
        }

        function applyBlockDrop(source, target) {
          if (source.kind === 'code') {
            insertBlock(target.codeId, target.path, target.index, source.type);
            return;
          }
          const code = findCode(source.codeId);
          if (code === null) return;
          if (source.codeId !== target.codeId) {
            moveBlockToCode(source, target);
            return;
          }
          const moved = moveBlockTo(code.blocks, source.path, source.index, target.path, target.index);
          if (moved === null) return;
          setCodeBlocks(source.codeId, moved.blocks);
          focusCodeBlock(moved.block.id);
        }

        function moveBlockToCode(source, target) {
          const from = findCode(source.codeId);
          const block = from === null ? undefined : stackAt(from.blocks, source.path)[source.index];
          if (block === undefined) return;
          updateBoard((current) => {
            const sourceCode = current.codes.find((code) => code.id === source.codeId);
            if (sourceCode === undefined) return current;
            const trimmed = mapStack(sourceCode.blocks, source.path, (items) => items.filter((_, i) => i !== source.index));
            return {
              ...current,
              codes: current.codes
                .filter((code) => code.id !== source.codeId || trimmed.length > 0)
                .map((code) => {
                  if (code.id === source.codeId) return { ...code, blocks: trimmed };
                  if (code.id !== target.codeId) return code;
                  return {
                    ...code,
                    blocks: mapStack(code.blocks, target.path, (items) => [
                      ...items.slice(0, target.index),
                      block,
                      ...items.slice(target.index),
                    ]),
                  };
                }),
            };
          });
          focusCodeBlock(block.id);
        }

        function detachBlockToCanvas(source, point) {
          const code = findCode(source.codeId);
          if (code === null) return;
          const block = stackAt(code.blocks, source.path)[source.index];
          if (block === undefined) return;
          const trimmed = mapStack(code.blocks, source.path, (items) => items.filter((_, i) => i !== source.index));
          const segment = {
            id: newId('c'),
            x: Math.round(clamp(point.x - 60, -SHEET_HALF, SHEET_HALF)),
            y: Math.round(clamp(point.y - CODE.row / 2, -SHEET_HALF, SHEET_HALF)),
            w: CODE_WIDTH,
            blocks: [block],
          };
          updateBoard((current) => ({
            ...current,
            codes: current.codes
              .filter((item) => item.id !== source.codeId || trimmed.length > 0)
              .map((item) => (item.id === source.codeId ? { ...item, blocks: trimmed } : item))
              .concat(segment),
          }));
          setSelection([{ type: 'code', id: segment.id }]);
          focusCodeBlock(block.id);
        }

        function enterCodeContainer(codeId, path, index, block) {
          const body = codeBody(block);
          if (body.length > 0) {
            focusCodeBlock(body[0].id);
            return;
          }
          insertBlock(codeId, [...path, { i: index, branch: codeBranch(block) }], 0, 'action');
        }

        function outdentCodeBlock(codeId, path, index) {
          const code = findCode(codeId);
          if (code === null || path.length === 0) return;
          const step = path[path.length - 1];
          const block = stackAt(code.blocks, path)[index];
          if (block === undefined) return;
          const removed = mapStack(code.blocks, path, (items) => items.filter((_, i) => i !== index));
          setCodeBlocks(codeId, mapStack(removed, path.slice(0, -1), (items) => [
            ...items.slice(0, step.i + 1),
            block,
            ...items.slice(step.i + 1),
          ]));
          focusCodeBlock(block.id);
        }

        function indentCodeBlock(codeId, path, index) {
          const code = findCode(codeId);
          if (code === null) return;
          const stack = stackAt(code.blocks, path);
          const block = stack[index];
          const previous = stack[index - 1];
          if (block === undefined || previous === undefined) return;
          if (!isCodeContainer(previous.type)) return;
          const branch = previous.type === 'if' ? (previous.else === null ? 'then' : 'else') : 'body';
          const removed = mapStack(code.blocks, path, (items) => items.filter((_, i) => i !== index));
          setCodeBlocks(codeId, mapStack(removed, [...path, { i: index - 1, branch }], (items) => [...items, block]));
          focusCodeBlock(block.id);
        }

        function removeCodeRow(codeId, path, index) {
          const code = findCode(codeId);
          if (code === null) return;
          const stack = stackAt(code.blocks, path);
          if (stack[index] === undefined) return;
          if (path.length === 0 && stack.length === 1) return;
          const previous = index > 0 ? stack[index - 1] : null;
          const next = stack[index + 1] ?? null;
          const parent = path.length > 0 ? stackAt(code.blocks, path.slice(0, -1))[path[path.length - 1].i] : null;
          setCodeBlocks(codeId, mapStack(code.blocks, path, (items) => items.filter((_, i) => i !== index)));
          focusCodeBlock(previous !== null ? previous.id : (parent?.id ?? next?.id));
        }

        function collapseCodeContainer(codeId, path, index, block) {
          const body = codeBody(block);
          if (body.length > 0) return;
          if (block.type === 'if' && block.else !== null) return;
          editCodeStack(codeId, path, (stack) =>
            stack.map((item, i) => (i === index ? { id: item.id, type: 'action', text: '' } : item)),
          );
          focusCodeBlock(block.id);
        }

        function removeCodeBlock(codeId, path, index) {
          if (path.length === 0 && (findCode(codeId)?.blocks.length ?? 0) <= 1) {
            removeCodeGroup(codeId);
            return;
          }
          editCodeStack(codeId, path, (stack) => stack.filter((_, i) => i !== index));
        }

        function setCodeField(codeId, path, index, field, value) {
          editCodeStack(
            codeId,
            path,
            (stack) => stack.map((block, i) => (
              i === index ? { ...block, [field]: value.slice(0, MAX_FIELD_TEXT) } : block
            )),
            `text:${codeId}:${pathKey(path)}:${index}:${field}`,
            HISTORY_COALESCE_MS,
          );
        }

        function setCodeElse(codeId, path, index, branches) {
          editCodeStack(codeId, path, (stack) =>
            stack.map((block, i) => (i === index ? { ...block, else: branches } : block)),
          );
        }

        function onCodeKeyDown(event, codeId, path, index, block, field) {
          if (isComposingKey(event)) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            if (block.type !== 'action') enterCodeContainer(codeId, path, index, block);
            else insertBlock(codeId, path, index + 1, 'action');
            return;
          }
          if (event.key === 'Tab') {
            event.preventDefault();
            if (event.shiftKey === true) outdentCodeBlock(codeId, path, index);
            else indentCodeBlock(codeId, path, index);
            return;
          }
          if (event.key === 'Backspace' && block[field] === '') {
            event.preventDefault();
            if (block.type !== 'action') collapseCodeContainer(codeId, path, index, block);
            else removeCodeRow(codeId, path, index);
            return;
          }
          if (event.key === 'Escape') {
            event.stopPropagation();
            event.target.blur();
          }
        }

        function switchMode(next) {
          if (editing !== null) finishEditing();
          setMode((current) => (current === next ? 'select' : next));
          setSelection([]);
          setConnect(null);
        }

        function beginPan(event) {
          if (event.button !== 0 && event.button !== 1) return;
          event.preventDefault();
          focusCanvas();
          setSelection([]);
          const origin = viewRef.current;
          const startX = event.clientX;
          const startY = event.clientY;
          const move = (moveEvent) => {
            setView({
              ...origin,
              x: origin.x + (moveEvent.clientX - startX),
              y: origin.y + (moveEvent.clientY - startY),
            });
          };
          const stop = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', stop);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', stop);
          window.addEventListener('pointercancel', stop);
        }

        function beginCardDrag(event, collection, card) {
          if (mode !== 'select') return;
          if (event.button !== 0) return;
          if (event.target.closest('[data-board-port]')) return;
          event.stopPropagation();
          focusCanvas();
          const entry = { type: collection === 'blocks' ? 'block' : 'code', id: card.id };
          if (event.shiftKey === true) {
            setSelection((current) => (current.some((item) => item.type === entry.type && item.id === entry.id)
              ? current.filter((item) => !(item.type === entry.type && item.id === entry.id))
              : [...current, entry]));
            return;
          }
          let picked = selection;
          if (!picked.some((item) => item.type === entry.type && item.id === entry.id)) {
            picked = [entry];
            setSelection(picked);
          }
          picked = picked.filter((item) => item.type === 'block' || item.type === 'code');
          if (!picked.some((item) => item.type === entry.type && item.id === entry.id)) {
            picked = [...picked, entry];
            setSelection(picked);
          }
          const startBoard = boardRef.current;
          const origins = [];
          for (const item of picked) {
            const list = item.type === 'block' ? startBoard.blocks : startBoard.codes;
            const found = list.find((value) => value.id === item.id);
            if (found !== undefined) {
              origins.push({ collection: item.type === 'block' ? 'blocks' : 'codes', item: found });
            }
          }
          const startX = event.clientX;
          const startY = event.clientY;
          const zoom = viewRef.current.zoom;
          const gesture = nextGesture();
          let moved = false;
          const move = (moveEvent) => {
            if (!moved && Math.abs(moveEvent.clientX - startX) + Math.abs(moveEvent.clientY - startY) < DRAG_THRESHOLD) {
              return;
            }
            moved = true;
            let deltaX = (moveEvent.clientX - startX) / zoom;
            let deltaY = (moveEvent.clientY - startY) / zoom;
            if (moveEvent.altKey !== true) {
              deltaX = snapToGrid(card.x + deltaX) - card.x;
              deltaY = snapToGrid(card.y + deltaY) - card.y;
            }
            const blocks = new Map(origins
              .filter((origin) => origin.collection === 'blocks')
              .map((origin) => [origin.item.id, origin.item]));
            const codes = new Map(origins
              .filter((origin) => origin.collection === 'codes')
              .map((origin) => [origin.item.id, origin.item]));
            updateBoard((current) => ({
              ...current,
              blocks: current.blocks.map((item) => {
                const origin = blocks.get(item.id);
                if (origin === undefined) return item;
                return {
                  ...item,
                  x: Math.round(clamp(origin.x + deltaX, -SHEET_HALF, SHEET_HALF)),
                  y: Math.round(clamp(origin.y + deltaY, -SHEET_HALF, SHEET_HALF)),
                };
              }),
              codes: current.codes.map((item) => {
                const origin = codes.get(item.id);
                if (origin === undefined) return item;
                return {
                  ...item,
                  x: Math.round(clamp(origin.x + deltaX, -SHEET_HALF, SHEET_HALF)),
                  y: Math.round(clamp(origin.y + deltaY, -SHEET_HALF, SHEET_HALF)),
                };
              }),
            }), gesture, Number.POSITIVE_INFINITY);
            if (collection !== 'codes' || picked.length !== 1) return;
            setDrag({
              kind: 'group',
              codeId: card.id,
              x: moveEvent.clientX,
              y: moveEvent.clientY,
              target: dropTargetAt(moveEvent.clientX, moveEvent.clientY),
            });
          };
          const stop = (upEvent) => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            setDrag(null);
            if (collection !== 'codes' || picked.length !== 1 || !moved) return;
            const target = dropTargetAt(upEvent.clientX, upEvent.clientY);
            if (target !== null) mergeCodeInto(card.id, target, gesture);
          };
          const cancel = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            setDrag(null);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', stop);
          window.addEventListener('pointercancel', cancel);
        }

        function mergeCodeInto(sourceId, target, group) {
          const merged = updateBoard((current) => {
            const source = current.codes.find((code) => code.id === sourceId);
            if (source === undefined || target.codeId === sourceId) return current;
            return {
              ...current,
              codes: current.codes
                .filter((code) => code.id !== sourceId)
                .map((code) => (code.id !== target.codeId ? code : {
                  ...code,
                  blocks: mapStack(code.blocks, target.path, (items) => [
                    ...items.slice(0, target.index),
                    ...source.blocks,
                    ...items.slice(target.index),
                  ]),
                })),
            };
          }, group, Number.POSITIVE_INFINITY);
          if (merged === undefined) return;
          setSelection([{ type: 'code', id: target.codeId }]);
        }

        function beginConnect(event, block) {
          if (mode !== 'select') return;
          if (event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          focusCanvas();
          setSelection([{ type: 'block', id: block.id }]);
          const start = toWorld(event.clientX, event.clientY);
          setConnect({ from: block.id, x: start.x, y: start.y });
          const move = (moveEvent) => {
            const point = toWorld(moveEvent.clientX, moveEvent.clientY);
            setConnect({ from: block.id, x: point.x, y: point.y });
          };
          const stop = (upEvent) => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            const element = document.elementFromPoint?.(upEvent.clientX, upEvent.clientY);
            const target = element?.closest?.('[data-board-card]');
            const to = target?.getAttribute('data-board-block');
            setConnect(null);
            if (typeof to === 'string' && to !== block.id) addLink(block.id, to);
          };
          const cancel = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            setConnect(null);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', stop);
          window.addEventListener('pointercancel', cancel);
        }

        function beginStroke(event) {
          if (event.button !== 0) return;
          event.preventDefault();
          focusCanvas();
          setSelection([]);
          const start = toWorld(event.clientX, event.clientY);
          let points = [roundPoint(start.x), roundPoint(start.y)];
          setDraft({ points });
          const move = (moveEvent) => {
            if (points.length >= MAX_STROKE_POINTS * 2) return;
            const point = toWorld(moveEvent.clientX, moveEvent.clientY);
            const x = roundPoint(point.x);
            const y = roundPoint(point.y);
            const lastX = points[points.length - 2];
            const lastY = points[points.length - 1];
            if (Math.hypot(x - lastX, y - lastY) < MIN_POINT_DISTANCE) return;
            points = [...points, x, y];
            setDraft({ points });
          };
          const stop = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            setDraft(null);
            if (points.length === 2) points = [...points, points[0], points[1]];
            const stroke = { id: newId('s'), points, width: PEN_WIDTH };
            updateBoard((current) => ({ ...current, strokes: [...current.strokes, stroke] }));
          };
          const cancel = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            setDraft(null);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', stop);
          window.addEventListener('pointercancel', cancel);
        }

        function beginErase(event) {
          if (event.button !== 0) return;
          event.preventDefault();
          focusCanvas();
          setSelection([]);
          const gesture = nextGesture();
          let last = null;
          const eraseAt = (clientX, clientY) => {
            const point = toWorld(clientX, clientY);
            const radius = ERASE_RADIUS / viewRef.current.zoom;
            const samples = [];
            if (last === null) {
              samples.push(point);
            } else {
              const dx = point.x - last.x;
              const dy = point.y - last.y;
              const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(ERASE_SAMPLE_MIN, radius / 2)));
              for (let step = 1; step <= steps; step += 1) {
                samples.push({ x: last.x + (dx * step) / steps, y: last.y + (dy * step) / steps });
              }
            }
            last = point;
            updateBoard((current) => {
              let changed = false;
              const strokes = [];
              for (const stroke of current.strokes) {
                let pieces = [stroke];
                for (const sample of samples) {
                  pieces = pieces.flatMap((piece) => splitStroke(piece, sample, radius));
                  if (pieces.length === 0) break;
                }
                if (pieces.length === 1 && pieces[0] === stroke) {
                  strokes.push(stroke);
                  continue;
                }
                changed = true;
                for (const piece of pieces) strokes.push({ ...piece, id: newId('s') });
              }
              return changed ? { ...current, strokes } : current;
            }, gesture, Number.POSITIVE_INFINITY);
          };
          eraseAt(event.clientX, event.clientY);
          const move = (moveEvent) => eraseAt(moveEvent.clientX, moveEvent.clientY);
          const stop = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', stop);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', stop);
          window.addEventListener('pointercancel', stop);
        }

        function mergeMarqueeHits(base, hits) {
          const merged = [];
          const seen = new Set();
          for (const item of [...base, ...hits]) {
            const key = `${item.type}:${item.id}`;
            if (seen.has(key)) continue;
            seen.add(key);
            merged.push(item);
          }
          return merged;
        }

        function cardsInMarquee(rect) {
          const hits = [];
          for (const block of boardRef.current.blocks) {
            if (boxesOverlap(rect, { x: block.x, y: block.y, width: block.w, height: blockHeight(block) })) {
              hits.push({ type: 'block', id: block.id });
            }
          }
          for (const code of boardRef.current.codes) {
            if (boxesOverlap(rect, { x: code.x, y: code.y, width: code.w, height: codeHeight(code) })) {
              hits.push({ type: 'code', id: code.id });
            }
          }
          return hits;
        }

        function beginMarquee(event) {
          if (event.button !== 0) return;
          event.preventDefault();
          focusCanvas();
          const rect = canvasRef.current?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
          const startX = event.clientX;
          const startY = event.clientY;
          const base = event.shiftKey === true ? selection : [];
          if (event.shiftKey !== true) setSelection([]);
          let moved = false;
          const move = (moveEvent) => {
            if (!moved && Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < MARQUEE_THRESHOLD) {
              return;
            }
            moved = true;
            setMarquee({
              left: Math.min(startX, moveEvent.clientX) - rect.left,
              top: Math.min(startY, moveEvent.clientY) - rect.top,
              width: Math.abs(moveEvent.clientX - startX),
              height: Math.abs(moveEvent.clientY - startY),
            });
          };
          const stop = (upEvent) => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            setMarquee(null);
            if (!moved) return;
            const from = toWorld(startX, startY);
            const to = toWorld(upEvent.clientX, upEvent.clientY);
            const world = {
              x: Math.min(from.x, to.x),
              y: Math.min(from.y, to.y),
              width: Math.abs(to.x - from.x),
              height: Math.abs(to.y - from.y),
            };
            setSelection(mergeMarqueeHits(base, cardsInMarquee(world)));
          };
          const cancel = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
            window.removeEventListener('pointercancel', cancel);
            setMarquee(null);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', stop);
          window.addEventListener('pointercancel', cancel);
        }

        function onCanvasPointerDown(event) {
          if (mode === 'pen') return beginStroke(event);
          if (mode === 'erase') return beginErase(event);
          if (event.button === 1 || event.pointerType === 'touch') return beginPan(event);
          return beginMarquee(event);
        }

        function zoomAt(factor, clientX, clientY) {
          const element = canvasRef.current;
          const rect = element?.getBoundingClientRect?.() ?? { left: 0, top: 0, width: 360, height: 320 };
          const current = viewRef.current;
          const next = clamp(current.zoom * factor, MIN_ZOOM, MAX_ZOOM);
          const px = clientX === undefined ? rect.width / 2 : clientX - rect.left;
          const py = clientY === undefined ? rect.height / 2 : clientY - rect.top;
          const worldX = (px - current.x) / current.zoom;
          const worldY = (py - current.y) / current.zoom;
          setView({ zoom: next, x: px - worldX * next, y: py - worldY * next });
        }

        function resetZoom() {
          const current = viewRef.current;
          zoomAt(1 / current.zoom);
        }

        function fitAll() {
          setView(fitViewFor(boardRef.current, viewportSize()));
        }

        function onCanvasDoubleClick(event) {
          if (mode !== 'select') return;
          if (event.target.closest?.('[data-board-card]') || event.target.closest?.('[data-board-link]')) return;
          addBlock('process', toWorld(event.clientX, event.clientY));
        }

        function onCanvasKeyDown(event) {
          const tag = event.target?.tagName;
          if (tag === 'TEXTAREA' || tag === 'INPUT') return;
          if (event.key === 'Delete' || event.key === 'Backspace') {
            if (selection.length === 0) return;
            event.preventDefault();
            removeSelection();
          } else if (event.key === 'Escape') {
            setSelection([]);
            setEditing(null);
            setMode('select');
          }
        }

        function onBoardKeyDown(event) {
          const tag = event.target?.tagName;
          if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || event.target?.isContentEditable === true) {
            return;
          }
          if (event.ctrlKey !== true && event.metaKey !== true) return;
          const key = event.key.toLowerCase();
          if (key === 'z') {
            event.preventDefault();
            if (event.shiftKey === true) redo();
            else undo();
          } else if (key === 'y') {
            event.preventDefault();
            redo();
          }
        }

        React.useEffect(() => {
          const reset = emptyBoard();
          boardRef.current = reset;
          setBoard(reset);
          resetHistory();
          setSelection([]);
          setEditing(null);
          setConnect(null);
          setDraft(null);
          setDrag(null);
          setMarquee(null);
          setConfirmClearStrokes(false);
          setSaveError(null);
          setStatus('loading');
          setLoadError(null);
          pendingRef.current = null;
          let disposed = false;
          const controller = new AbortController();
          (async () => {
            try {
              const result = await ctx.remote.inkboard.load(sessionId, controller.signal);
              if (disposed) return;
              if (result.ok !== true) {
                setStatus('failed');
                setLoadError(result.error?.message ?? t('load.failed'));
                return;
              }
              const next = hydrate(result.value?.board);
              revRef.current = result.value?.rev ?? 0;
              savedRef.current = JSON.stringify(next);
              boardRef.current = next;
              setBoard(next);
              resetHistory();
              setView(fitViewFor(next, viewportSize()));
              setStatus('ready');
            } catch (error) {
              if (disposed) return;
              setStatus('failed');
              setLoadError(error instanceof Error ? error.message : String(error));
            }
          })();
          return () => {
            disposed = true;
            controller.abort();
          };
        }, [sessionId, reload]);

        React.useEffect(() => {
          const element = canvasRef.current;
          if (element === null || element === undefined) return undefined;
          const onWheel = (event) => {
            event.preventDefault();
            if (event.ctrlKey || event.metaKey) {
              zoomAt(Math.exp(-event.deltaY * 0.002), event.clientX, event.clientY);
              return;
            }
            setView((current) => ({
              ...current,
              x: current.x - event.deltaX,
              y: current.y - event.deltaY,
            }));
          };
          element.addEventListener('wheel', onWheel, { passive: false });
          return () => element.removeEventListener('wheel', onWheel);
        }, []);

        function persist(snapshot, json) {
          const session = sessionRef.current;
          const base = savedRef.current;
          const request = saveChainRef.current.then(async () => {
            try {
              const result = await ctx.remote.inkboard.save(session, base, snapshot);
              if (!aliveRef.current || session !== sessionRef.current) return;
              if (result.ok !== true) {
                setSaveError(result.error?.message ?? t('save.failed'));
                return;
              }
              setSaveError(null);
              revRef.current = Math.max(revRef.current, result.value?.rev ?? revRef.current);
              if (JSON.stringify(boardRef.current) !== json) return;
              const merged = hydrate(result.value?.board);
              const mergedJson = JSON.stringify(merged);
              if (mergedJson === savedRef.current) return;
              savedRef.current = mergedJson;
              boardRef.current = merged;
              setBoard(merged);
            } catch (error) {
              if (aliveRef.current) setSaveError(error instanceof Error ? error.message : String(error));
            }
          });
          saveChainRef.current = request.catch(() => {});
          return request;
        }

        function flushSave() {
          const pending = pendingRef.current;
          if (pending === null) return;
          pendingRef.current = null;
          clearTimeout(timerRef.current);
          void persist(pending.board, pending.json);
        }

        React.useEffect(() => {
          if (status !== 'ready') return undefined;
          const json = JSON.stringify(board);
          if (json === savedRef.current) return undefined;
          const snapshot = board;
          pendingRef.current = { board: snapshot, json };
          timerRef.current = setTimeout(() => {
            pendingRef.current = null;
            void persist(snapshot, json);
          }, SAVE_DELAY_MS);
          return () => clearTimeout(timerRef.current);
        }, [board, status, sessionId]);

        React.useEffect(
          () => () => {
            const pending = pendingRef.current;
            pendingRef.current = null;
            if (pending !== null) {
              void ctx.remote.inkboard.save(sessionRef.current, savedRef.current, pending.board).catch(() => {});
            }
          },
          [],
        );

        const POLL_MS = 1000;

        React.useEffect(() => {
          let disposed = false;
          let timer = 0;
          const tick = () => {
            if (disposed) return;
            timer = setTimeout(tick, POLL_MS);
            if (statusRef.current !== 'ready' || busyRef.current) return;
            if (JSON.stringify(boardRef.current) !== savedRef.current) return;
            const session = sessionRef.current;
            void (async () => {
              try {
                const result = await ctx.remote.inkboard.load(session);
                if (disposed || result.ok !== true || session !== sessionRef.current) return;
                const rev = result.value?.rev ?? revRef.current;
                if (rev === revRef.current || busyRef.current) return;
                if (JSON.stringify(boardRef.current) !== savedRef.current) return;
                const next = hydrate(result.value?.board);
                revRef.current = rev;
                savedRef.current = JSON.stringify(next);
                boardRef.current = next;
                setBoard(next);
              } catch {}
            })();
          };
          timer = setTimeout(tick, POLL_MS);
          return () => {
            disposed = true;
            clearTimeout(timer);
          };
        }, []);

        const blockById = new Map(board.blocks.map((block) => [block.id, block]));

        function toolButton(key, label, onClick, extra) {
          return h(
            'button',
            {
              type: 'button',
              className: 'ib-tool',
              title: t(label),
              'aria-label': t(label),
              'data-tool': label,
              onClick,
              ...extra,
            },
            h(key),
          );
        }

        function codeToolButton(type, key, label) {
          return h(
            'button',
            {
              type: 'button',
              className: 'ib-tool',
              title: t(label),
              'aria-label': t(label),
              'data-code-tool': type,
              onPointerDown: (event) =>
                beginBlockDrag(event, { kind: 'code', type }, t(`block.${type}`), () => addCodeBlock(type)),
              onKeyDown: (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                addCodeBlock(type);
              },
            },
            h(key),
          );
        }

        function blockToolButton(kind, key, label) {
          return h(
            'button',
            {
              type: 'button',
              className: 'ib-tool',
              title: t(label),
              'aria-label': t(label),
              'data-tool': label,
              'data-block-tool': kind,
              onPointerDown: (event) =>
                beginBlockDrag(event, { kind: 'block', type: kind }, t(`node.kind.${kind}`), () => addBlock(kind)),
              onKeyDown: (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                addBlock(kind);
              },
            },
            h(key),
          );
        }

        const toolbar = h(
          'div',
          { className: 'ib-toolbar', onPointerDown: (event) => event.stopPropagation() },
          toolButton(IconUndo, 'tool.undo', undo, {
            disabled: historyRef.current.past.length === 0,
          }),
          toolButton(IconRedo, 'tool.redo', redo, {
            disabled: historyRef.current.future.length === 0,
          }),
          h('span', { className: 'ib-sep' }),
          blockToolButton('process', IconProcess, 'tool.addProcess'),
          blockToolButton('decision', IconDecision, 'tool.addDecision'),
          blockToolButton('note', IconNote, 'tool.addNote'),
          h('span', { className: 'ib-sep' }),
          codeToolButton('action', IconAction, 'tool.addAction'),
          codeToolButton('if', IconIf, 'tool.addIf'),
          codeToolButton('loop', IconLoop, 'tool.addLoop'),
          codeToolButton('function', IconFunction, 'tool.addFunction'),
          h('span', { className: 'ib-sep' }),
          toolButton(IconPen, 'tool.pen', () => switchMode('pen'), { 'aria-pressed': mode === 'pen' ? 'true' : 'false' }),
          toolButton(IconEraser, 'tool.eraser', () => switchMode('erase'), { 'aria-pressed': mode === 'erase' ? 'true' : 'false' }),
          toolButton(IconClearStrokes, 'tool.clearStrokes', () => setConfirmClearStrokes(true), {
            disabled: board.strokes.length === 0,
            'aria-pressed': confirmClearStrokes ? 'true' : 'false',
            'data-clear-strokes': '',
          }),
          h('span', { className: 'ib-sep' }),
          toolButton(IconMinus, 'tool.zoomOut', () => zoomAt(1 / 1.25)),
          h(
            'button',
            { type: 'button', className: 'ib-zoom', title: t('tool.resetZoom'), onClick: resetZoom },
            `${String(Math.round(view.zoom * 100))}%`,
          ),
          toolButton(IconPlus, 'tool.zoomIn', () => zoomAt(1.25)),
          toolButton(IconFit, 'tool.fit', fitAll),
          h('span', { className: 'ib-sep' }),
          h(
            'button',
            {
              type: 'button',
              className: 'ib-lang',
              title: t('lang.switch'),
              'aria-label': t('lang.switch'),
              onClick: () => setLanguage(getLanguage() === 'en' ? 'zh' : 'en'),
            },
            getLanguage() === 'en' ? t('lang.name.zh') : t('lang.name.en'),
          ),
          h('span', { className: 'ib-spacer' }),
          h(
            'button',
            {
              type: 'button',
              className: 'ib-tool ib-danger',
              title: t('tool.delete'),
              'aria-label': t('tool.delete'),
              'data-tool': 'tool.delete',
              disabled: selection.length === 0,
              onClick: removeSelection,
            },
            h(IconTrash),
          ),
          h('span', { className: 'ib-sep' }),
          toolButton(IconClear, 'tool.clear', clearBoard, {
            className: 'ib-tool ib-danger',
            disabled: board.blocks.length + board.codes.length + board.strokes.length === 0,
          }),
        );

        if (status === 'failed') {
          return h(
            'div',
            { 'data-inkboard': '' },
            toolbar,
            h(
              'div',
              { className: 'ib-state' },
              h('div', { className: 'ib-state-text' }, loadError ?? t('load.failed')),
              h('button', { type: 'button', className: 'ib-action', onClick: () => setReload((value) => value + 1) }, t('retry')),
            ),
          );
        }

        let gridStep = GRID;
        while (gridStep * view.zoom < MIN_GRID_PIXELS) gridStep *= 2;
        const canvasStyle = {
          backgroundSize: `${String(gridStep * view.zoom)}px ${String(gridStep * view.zoom)}px`,
          backgroundPosition: `${String(view.x)}px ${String(view.y)}px`,
        };

        const viewport = canvasSize;
        const worldLeft = -view.x / view.zoom;
        const worldTop = -view.y / view.zoom;
        const worldWidth = viewport.width / view.zoom;
        const worldHeight = viewport.height / view.zoom;
        const sheetVeil = viewport.width <= 0 || viewport.height <= 0
          ? null
          : h(
              'svg',
              {
                className: 'ib-outside',
                'aria-hidden': 'true',
                style: {
                  left: `${String(worldLeft)}px`,
                  top: `${String(worldTop)}px`,
                  width: `${String(worldWidth)}px`,
                  height: `${String(worldHeight)}px`,
                },
                viewBox: `${String(worldLeft)} ${String(worldTop)} ${String(worldWidth)} ${String(worldHeight)}`,
              },
              h('path', {
                className: 'ib-outside-veil',
                fillRule: 'evenodd',
                d: `M ${String(worldLeft)} ${String(worldTop)} H ${String(worldLeft + worldWidth)} `
                  + `V ${String(worldTop + worldHeight)} H ${String(worldLeft)} Z `
                  + `M ${String(-SHEET_HALF)} ${String(-SHEET_HALF)} H ${String(SHEET_HALF)} `
                  + `V ${String(SHEET_HALF)} H ${String(-SHEET_HALF)} Z`,
              }),
            );

        const connectFrom = connect === null ? null : blockById.get(connect.from);

        const links = board.links.map((link) => {
          const from = blockById.get(link.from);
          const to = blockById.get(link.to);
          if (from === undefined || to === undefined) return null;
          const isSelected = isChosen('link', link.id);
          const d = edgePath(from, to);
          return h(
            'g',
            { key: link.id, className: 'ib-edge', 'data-board-link': link.id, 'data-selected': isSelected ? 'true' : undefined },
            h('path', {
              className: 'ib-edge-hit',
              d,
              onPointerDown: (event) => {
                if (mode !== 'select') return;
                event.preventDefault();
                event.stopPropagation();
                focusCanvas();
                setSelection([{ type: 'link', id: link.id }]);
              },
            }),
            h('path', { className: 'ib-edge-line', d, 'marker-end': 'url(#ib-arrow)' }),
          );
        });

        function stopInSelect(event) {
          if (mode === 'select') event.stopPropagation();
        }

        function renderBlockCard(block) {
          const height = blockHeight(block);
          const isSelected = isChosen('block', block.id);
          const isEditing = editing === block.id;
          const style = { left: block.x, top: block.y, width: block.w, height };
          return h(
            'div',
            {
              key: block.id,
              className: 'ib-node',
              'data-board-card': block.id,
              'data-board-block': block.id,
              'data-kind': block.kind,
              'data-selected': isSelected ? 'true' : undefined,
              style,
              onPointerDown: (event) => beginCardDrag(event, 'blocks', block),
              onDoubleClick: (event) => {
                if (mode !== 'select') return;
                event.stopPropagation();
                setSelection([{ type: 'block', id: block.id }]);
                setEditing(block.id);
              },
            },
            block.kind === 'decision'
              ? h(
                  'svg',
                  { className: 'ib-diamond', viewBox: `0 0 ${String(block.w)} ${String(height)}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
                  h('polygon', {
                    points: `${String(block.w / 2)},1 ${String(block.w - 1)},${String(height / 2)} ${String(block.w / 2)},${String(height - 1)} 1,${String(height / 2)}`,
                  }),
                )
              : null,
            isEditing
              ? h('textarea', {
                  className: 'ib-input',
                  value: block.text,
                  autoFocus: true,
                  spellCheck: false,
                  maxLength: MAX_BLOCK_TEXT,
                  placeholder: t('node.placeholder'),
                  onChange: (event) => updateText(block.id, event.target.value),
                  onBlur: () => finishEditing(),
                  onPointerDown: (event) => event.stopPropagation(),
                  onDoubleClick: (event) => event.stopPropagation(),
                  onKeyDown: (event) => {
                    if (event.key === 'Escape') {
                      event.stopPropagation();
                      event.target.blur();
                    }
                  },
                })
              : h(
                  'div',
                  { className: block.text === '' ? 'ib-node-text ib-node-placeholder' : 'ib-node-text' },
                  block.text === '' ? t('node.placeholder') : block.text,
                ),
            h('button', {
              type: 'button',
              className: 'ib-port',
              'data-board-port': '',
              title: t('port.label'),
              'aria-label': t('port.label'),
              onPointerDown: (event) => beginConnect(event, block),
            }),
          );
        }

        function blockTools(codeId, path, index) {
          return h(
            'div',
            { className: 'ib-block-tools', onPointerDown: stopInSelect },
            h(
              'button',
              {
                type: 'button',
                className: 'ib-block-tool',
                title: t('block.delete'),
                'aria-label': t('block.delete'),
                onPointerDown: stopInSelect,
                onClick: () => removeCodeBlock(codeId, path, index),
              },
              '×',
            ),
          );
        }

        function beginCodeEdit(event, codeId, block) {
          if (mode !== 'select') return;
          event.stopPropagation();
          setSelection([{ type: 'code', id: codeId }]);
          setEditing(block.id);
          requestFocus(block.id);
        }

        function blockInput(block, codeId, path, index, field, placeholder) {
          const isEditing = editing === block.id;
          const value = block[field];
          return [
            isEditing
              ? null
              : h(
                  'span',
                  { key: 'text', className: value === '' ? 'ib-block-text ib-block-placeholder' : 'ib-block-text' },
                  value === '' ? t(placeholder) : value,
                ),
            h('input', {
              key: 'input',
              className: 'ib-block-input',
              value,
              maxLength: MAX_FIELD_TEXT,
              placeholder: t(placeholder),
              spellCheck: false,
              ref: codeInputRef(block.id),
              'data-board-input': block.id,
              style: isEditing ? undefined : { display: 'none' },
              onChange: (event) => setCodeField(codeId, path, index, field, event.target.value),
              onPointerDown: (event) => {
                stopInSelect(event);
                setSelection([{ type: 'code', id: codeId }]);
              },
              onBlur: () => finishCodeEditing(block.id),
              onDoubleClick: (event) => event.stopPropagation(),
              onKeyDown: (event) => onCodeKeyDown(event, codeId, path, index, block, field),
            }),
          ];
        }

        function blockHandle(codeId, path, index, block) {
          return h('span', {
            className: 'ib-handle',
            title: t('block.drag'),
            'data-drag-handle': '',
            onPointerDown: (event) => {
              setSelection([{ type: 'code', id: codeId }]);
              beginBlockDrag(event, { kind: 'row', codeId, path, index, type: block.type }, blockLabel(block));
            },
          });
        }

        function dropEdge(target, index, count) {
          if (target === null) return null;
          if (target === index) return 'before';
          if (target === count && index === count - 1) return 'after';
          return null;
        }

        function renderStack(codeId, blocks, path) {
          const target = drag !== null && drag.target !== null && drag.target.codeId === codeId
            && pathKey(drag.target.path) === pathKey(path)
            ? drag.target.index
            : null;
          return h(
            'div',
            {
              className: 'ib-stack',
              'data-drop-stack': '',
              'data-drop-code': codeId,
              'data-drop-path': JSON.stringify(path),
              'data-drop-count': blocks.length,
            },
            blocks.flatMap((block, index) => [
              renderCodeBlock(codeId, blocks, block, path, index, dropEdge(target, index, blocks.length)),
              addRowButton(codeId, path, index + 1, false, false),
            ]),
            blocks.length === 0 ? addRowButton(codeId, path, 0, true, target === 0) : null,
          );
        }

        function addRowButton(codeId, path, index, empty, drop) {
          return h(
            'button',
            {
              key: `add${index}`,
              type: 'button',
              className: 'ib-add-row',
              title: t('block.addStep'),
              'aria-label': t('block.addStep'),
              'data-empty': empty ? 'true' : undefined,
              'data-drop': drop ? 'true' : undefined,
              onPointerDown: stopInSelect,
              onClick: () => {
                insertBlock(codeId, path, index, 'action');
                setSelection([{ type: 'code', id: codeId }]);
              },
            },
            '+',
          );
        }

        function renderCodeBlock(codeId, stack, block, path, index, edge) {
          const count = stack.length;
          const dragging = drag !== null && drag.kind === 'row' && drag.codeId === codeId
            && drag.index === index && pathKey(drag.path) === pathKey(path);
          const rowProps = {
            'data-drop-row': '',
            'data-drop-code': codeId,
            'data-drop-path': JSON.stringify(path),
            'data-drop-index': index,
            'data-drop': edge === null ? undefined : edge,
            'data-dragging': dragging ? 'true' : undefined,
          };
          if (block.type === 'action') {
            return h(
              'div',
              {
                key: block.id,
                className: 'ib-block ib-block-action',
                ...rowProps,
                onDoubleClick: (event) => beginCodeEdit(event, codeId, block),
              },
              blockHandle(codeId, path, index, block),
              blockInput(block, codeId, path, index, 'text', 'block.actionPlaceholder'),
              blockTools(codeId, path, index),
            );
          }
          const isIf = block.type === 'if';
          const isFunction = block.type === 'function';
          const children = [
            h(
              'div',
              {
                key: 'head',
                className: 'ib-block-head',
                onDoubleClick: (event) => beginCodeEdit(event, codeId, block),
              },
              blockHandle(codeId, path, index, block),
              h('span', { className: 'ib-block-key' }, t(`block.${block.type}`)),
              isFunction
                ? blockInput(block, codeId, path, index, 'name', 'block.functionPlaceholder')
                : blockInput(block, codeId, path, index, 'cond', isIf ? 'block.condPlaceholder' : 'block.loopPlaceholder'),
              isIf ? h('span', { className: 'ib-block-key' }, t('block.then')) : null,
              blockTools(codeId, path, index),
            ),
            h(
              'div',
              { key: 'body', className: 'ib-block-c' },
              renderStack(codeId, codeBody(block), [...path, { i: index, branch: codeBranch(block) }]),
            ),
          ];
          if (isIf) {
            if (block.else === null) {
              children.push(
                h(
                  'button',
                  {
                    key: 'else-add',
                    type: 'button',
                    className: 'ib-else-add',
                    onPointerDown: stopInSelect,
                    onClick: () => {
                      const child = newCodeBlock('action');
                      setCodeElse(codeId, path, index, [child]);
                      focusCodeBlock(child.id);
                    },
                  },
                  t('block.addElse'),
                ),
              );
            } else {
              children.push(
                h(
                  'div',
                  { key: 'else-head', className: 'ib-block-head' },
                  h('span', { className: 'ib-block-key' }, t('block.else')),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ib-else-remove',
                      title: t('block.removeElse'),
                      'aria-label': t('block.removeElse'),
                      onPointerDown: stopInSelect,
                      onClick: () => setCodeElse(codeId, path, index, null),
                    },
                    '×',
                  ),
                ),
                h(
                  'div',
                  { key: 'else-body', className: 'ib-block-c' },
                  renderStack(codeId, block.else, [...path, { i: index, branch: 'else' }]),
                ),
              );
            }
          }
          children.push(h('div', { key: 'foot', className: 'ib-block-foot' }));
          return h(
            'div',
            { key: block.id, className: `ib-block ib-block-${block.type}`, ...rowProps },
            children,
          );
        }

        function renderCodeSegment(code) {
          const isSelected = isChosen('code', code.id);
          const isDragging = drag !== null && drag.kind === 'group' && drag.codeId === code.id;
          return h(
            'div',
            {
              key: code.id,
              className: 'ib-code',
              'data-board-card': code.id,
              'data-kind': 'code',
              'data-selected': isSelected ? 'true' : undefined,
              'data-dragging': isDragging ? 'true' : undefined,
              'data-drop-active': drag !== null && drag.target !== null && drag.target.codeId === code.id
                ? 'true'
                : undefined,
              style: { left: code.x, top: code.y, width: code.w, minHeight: codeHeight(code) },
              onPointerDown: (event) => beginCardDrag(event, 'codes', code),
              onDoubleClick: (event) => event.stopPropagation(),
            },
            renderStack(code.id, code.blocks, []),
          );
        }

        const strokeLayer = h(
          'svg',
          { className: 'ib-strokes', 'aria-hidden': 'true' },
          board.strokes.map((stroke) =>
            h('polyline', { key: stroke.id, className: 'ib-stroke', points: strokePoints(stroke), strokeWidth: stroke.width }),
          ),
          draft === null ? null : h('polyline', { className: 'ib-stroke', points: strokePoints(draft), strokeWidth: PEN_WIDTH }),
        );

        return h(
          'div',
          { 'data-inkboard': '', onKeyDown: onBoardKeyDown },
          toolbar,
          confirmClearStrokes
            ? h(
                'div',
                {
                  className: 'ib-confirm',
                  role: 'dialog',
                  'aria-label': t('strokes.clear.title'),
                  'data-confirm-clear-strokes': '',
                },
                h('span', { className: 'ib-confirm-text' }, t('strokes.clear.title')),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ib-confirm-button',
                    onClick: () => setConfirmClearStrokes(false),
                    'data-confirm-stroke-cancel': '',
                  },
                  t('strokes.clear.cancel'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ib-confirm-button ib-danger',
                    onClick: clearStrokes,
                    'data-confirm-stroke-clear': '',
                  },
                  t('strokes.clear.confirm'),
                ),
              )
            : null,
          saveError === null
            ? null
            : h(
                'div',
                { className: 'ib-banner' },
                h('span', { className: 'ib-banner-text' }, saveError),
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => {
                      const snapshot = boardRef.current;
                      void persist(snapshot, JSON.stringify(snapshot));
                    },
                  },
                  t('retry'),
                ),
              ),
          h(
            'div',
            {
              ref: canvasRef,
              className: 'ib-canvas',
              'data-mode': mode,
              style: canvasStyle,
              tabIndex: 0,
              onPointerDown: onCanvasPointerDown,
              onDoubleClick: onCanvasDoubleClick,
              onKeyDown: onCanvasKeyDown,
            },
            h(
              'div',
              { className: 'ib-world', style: { transform: `translate(${String(view.x)}px, ${String(view.y)}px) scale(${String(view.zoom)})` } },
              sheetVeil,
              h('div', {
                className: 'ib-sheet',
                style: {
                  left: `${String(-SHEET_HALF)}px`,
                  top: `${String(-SHEET_HALF)}px`,
                  width: `${String(SHEET_HALF * 2)}px`,
                  height: `${String(SHEET_HALF * 2)}px`,
                },
              }),
              h(
                'svg',
                { className: 'ib-edges', 'aria-hidden': 'true' },
                h(
                  'defs',
                  null,
                  h(
                    'marker',
                    {
                      id: 'ib-arrow',
                      viewBox: '0 0 10 10',
                      refX: 9,
                      refY: 5,
                      markerWidth: 7,
                      markerHeight: 7,
                      orient: 'auto',
                    },
                    h('path', { className: 'ib-arrow', d: 'M 0 0 L 10 5 L 0 10 z' }),
                  ),
                ),
                links,
                connectFrom === undefined || connectFrom === null || connect === null
                  ? null
                  : h('path', { className: 'ib-edge-preview', d: previewPath(connectFrom, connect) }),
              ),
              board.blocks.map((block) => renderBlockCard(block)),
              board.codes.map((code) => renderCodeSegment(code)),
              strokeLayer,
            ),
            marquee === null
              ? null
              : h('div', {
                  className: 'ib-marquee',
                  style: {
                    left: `${String(marquee.left)}px`,
                    top: `${String(marquee.top)}px`,
                    width: `${String(marquee.width)}px`,
                    height: `${String(marquee.height)}px`,
                  },
                }),
            board.blocks.length === 0 && board.codes.length === 0 && board.strokes.length === 0 && status === 'ready'
              ? h(
                  'div',
                  { className: 'ib-empty' },
                  h('div', { className: 'ib-empty-title' }, t('empty.title')),
                  h('div', { className: 'ib-empty-hint' }, t('empty.hint')),
                )
              : null,
            status === 'loading'
              ? h('div', { className: 'ib-empty' }, h('div', { className: 'ib-empty-hint' }, t('loading')))
              : null,
          ),
          drag === null || drag.kind === 'group'
            ? null
            : h(
                'div',
                {
                  className: `ib-drag-ghost ib-drag-${drag.type}`,
                  'data-drag-ghost': '',
                  style: { left: `${String(drag.x)}px`, top: `${String(drag.y)}px` },
                },
                drag.label,
              ),
        );
      }

      function BoardTitle() {
        const t = useTranslate();
        return t('tab.title');
      }

      function HeaderButton() {
        const t = useTranslate();
        return h(
          'button',
          {
            type: 'button',
            className: 'ib-header-button',
            title: t('header.open'),
            'aria-label': t('header.open'),
            onClick: () => ctx.sidebarRight.openTab(TAB_KIND),
          },
          h(IconBoard, { size: 16 }),
        );
      }

      ctx.effect(() => {
        const style = document.createElement('style');
        style.dataset.plugin = 'inkboard';
        style.textContent = CSS;
        document.head.appendChild(style);
        return () => style.remove();
      }, 'inkboard: styles');
      ctx.effect(
        () =>
          ctx.sidebarRightTabs.register({
            id: TAB_ID,
            kind: TAB_KIND,
            keepMounted: true,
            title: () => translate(getLanguage(), 'tab.title'),
            guide: [
              {
                id: 'board',
                order: 10,
                title: () => translate(getLanguage(), 'guide.title'),
                description: () => translate(getLanguage(), 'guide.description'),
                icon: IconBoard,
              },
            ],
          }),
        'inkboard: tab type',
      );
      ctx.slots.inject('sidebar.right.pane.tab', () =>
        ctx.slots.register(
          {
            name: 'sidebar.right.pane.tab',
            key: TAB_ID,
          },
          BoardTab,
        ),
      );
      ctx.slots.inject('sidebar.right.pane.tab.title', () =>
        ctx.slots.register(
          {
            name: 'sidebar.right.pane.tab.title',
            key: TAB_ID,
          },
          BoardTitle,
        ),
      );
      ctx.slots.inject('conversation.session.header.utilities', () =>
        ctx.slots.register(
          {
            name: 'conversation.session.header.utilities',
            id: 'inkboard',
            order: -6,
          },
          HeaderButton,
        ),
      );
    }

    return {
      inject: ['remote', 'slots', 'sidebarRightTabs', 'sidebarRight'],
      async apply(ctx) {
        const unmountRemote = await ctx.remote.$mount(REMOTE);
        const ui = ctx.inject(['remote.inkboard'], (inner) => {
          registerUi(inner);
        });
        try {
          await ui;
        } catch (error) {
          await ui.dispose();
          await unmountRemote();
          throw error;
        }
        return async () => {
          await ui.dispose();
          await unmountRemote();
        };
      },
    };
  },
});
