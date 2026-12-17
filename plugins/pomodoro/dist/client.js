// specdriven-shim:react
var m = globalThis.__specdriven?.modules?.["react"];
if (!m)
  throw new Error("SpecDriven did not publish react for plugins");
var react_default = m.default ?? m;
var Activity = m.Activity;
var Children = m.Children;
var Component = m.Component;
var Fragment = m.Fragment;
var Profiler = m.Profiler;
var PureComponent = m.PureComponent;
var StrictMode = m.StrictMode;
var Suspense = m.Suspense;
var ViewTransition = m.ViewTransition;
var act = m.act;
var addTransitionType = m.addTransitionType;
var cache = m.cache;
var cacheSignal = m.cacheSignal;
var captureOwnerStack = m.captureOwnerStack;
var cloneElement = m.cloneElement;
var createContext = m.createContext;
var createElement = m.createElement;
var createRef = m.createRef;
var forwardRef = m.forwardRef;
var isValidElement = m.isValidElement;
var lazy = m.lazy;
var memo = m.memo;
var startTransition = m.startTransition;
var unstable_useCacheRefresh = m.unstable_useCacheRefresh;
var use = m.use;
var useActionState = m.useActionState;
var useCallback = m.useCallback;
var useContext = m.useContext;
var useDebugValue = m.useDebugValue;
var useDeferredValue = m.useDeferredValue;
var useEffect = m.useEffect;
var useEffectEvent = m.useEffectEvent;
var useId = m.useId;
var useImperativeHandle = m.useImperativeHandle;
var useInsertionEffect = m.useInsertionEffect;
var useLayoutEffect = m.useLayoutEffect;
var useMemo = m.useMemo;
var useOptimistic = m.useOptimistic;
var useReducer = m.useReducer;
var useRef = m.useRef;
var useState = m.useState;
var useSyncExternalStore = m.useSyncExternalStore;
var useTransition = m.useTransition;
var version = m.version;

// plugins/pomodoro/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();

// plugins/pomodoro/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
function toLucideIconData(iconName, iconNode, aliases = []) {
  if (iconNode == null) {
    throw new Error("[lucide]: iconNode is required when icon name is used");
  }
  return {
    name: toKebabCase(iconName),
    size: 24,
    node: iconNode,
    ...aliases.length > 0 ? { aliases } : {}
  };
}

// plugins/pomodoro/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
var toCamelCase = (string) => {
  let out = "";
  let upperNext = false;
  for (const ch of string) {
    if (ch === "-" || ch === "_" || ch <= " ") {
      upperNext = out.length > 0;
      continue;
    }
    if (out.length === 0) {
      out += ch.toLowerCase();
    } else {
      out += upperNext ? ch.toUpperCase() : ch;
    }
    upperNext = false;
  }
  return out;
};

// plugins/pomodoro/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/pomodoro/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
var mergeClasses = (...classes) => {
  const tokens = /* @__PURE__ */ new Set;
  for (const cls of classes) {
    if (typeof cls !== "string")
      continue;
    for (const token of cls.split(/\s+/)) {
      if (token)
        tokens.add(token);
    }
  }
  return [...tokens].join(" ");
};

// plugins/pomodoro/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": 2,
  "stroke-linecap": "round",
  "stroke-linejoin": "round"
};

// plugins/pomodoro/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
function isDefined(value) {
  return value !== null && value !== undefined;
}
function buildLucideIconNode(icon, params = {}) {
  const attributeNames = params.attributeNames ?? {};
  const getAttributeName = (attributeName) => attributeNames[attributeName] ?? attributeName;
  const viewBoxWidth = icon.size ?? icon.width ?? defaultAttributes["width"];
  const viewBoxHeight = icon.size ?? icon.height ?? defaultAttributes["height"];
  const aliasClassNames = icon.aliases?.filter((alias) => typeof alias === "string" && alias.trim() !== "").map((alias) => `lucide-${alias}`) ?? [];
  const iconClassNames = [...icon.name ? [`lucide-${icon.name}`] : [], ...aliasClassNames];
  const classNamesFromClassName = params.className?.split(" ").filter(Boolean) ?? [];
  const className = params.includeDefaultClasses === false ? mergeClasses(...classNamesFromClassName) : mergeClasses("lucide", ...iconClassNames, ...classNamesFromClassName);
  let calculatedStrokeWidth = params.strokeWidth ?? defaultAttributes["stroke-width"];
  if (params.absoluteStrokeWidth) {
    const scaled = Number(calculatedStrokeWidth) * Number(icon.size ?? icon.width ?? defaultAttributes["width"]) / Number(params.size ?? params.width ?? defaultAttributes["width"]);
    if (Number.isFinite(scaled))
      calculatedStrokeWidth = scaled;
  }
  const attributes = {
    ...Object.entries(defaultAttributes).reduce((attrs, [attrName, value]) => {
      attrs[getAttributeName(attrName)] = value;
      return attrs;
    }, {}),
    ..."color" in params && params.color && {
      [getAttributeName("stroke")]: params.color
    },
    ..."size" in params && isDefined(params.size) && {
      [getAttributeName("width")]: params.size,
      [getAttributeName("height")]: params.size
    },
    ..."width" in params && isDefined(params.width) && {
      [getAttributeName("width")]: params.width
    },
    ..."height" in params && isDefined(params.height) && {
      [getAttributeName("height")]: params.height
    },
    [getAttributeName("stroke-width")]: calculatedStrokeWidth,
    ...className && {
      [getAttributeName("class")]: className
    },
    [getAttributeName("viewBox")]: `0 0 ${viewBoxWidth} ${viewBoxHeight}`,
    ...params.hasA11yProp === false ? {
      [getAttributeName("aria-hidden")]: "true"
    } : {},
    ..."attributes" in params && params.attributes
  };
  return [
    "svg",
    attributes,
    icon.node.map((child) => {
      const [name, attrs, children] = child;
      const nextAttrs = params.nonScalingStroke ? { [getAttributeName("vector-effect")]: "non-scaling-stroke", ...attrs } : attrs;
      return children ? [name, nextAttrs, children] : [name, nextAttrs];
    })
  ];
}

// plugins/pomodoro/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
function buildLucideIconForReact(icon, params = {}) {
  return buildLucideIconNode(icon, {
    ...params,
    attributeNames: {
      ...params.attributeNames,
      class: "className",
      "stroke-width": "strokeWidth",
      "stroke-linecap": "strokeLinecap",
      "stroke-linejoin": "strokeLinejoin",
      "vector-effect": "vectorEffect"
    }
  });
}

// plugins/pomodoro/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
var hasA11yProp = (props) => {
  if (props == null || typeof props !== "object") {
    return false;
  }
  for (const prop in props) {
    if (Object.prototype.hasOwnProperty.call(props, prop) && (prop.startsWith("aria-") || prop === "role" || prop === "title") && props[prop] != null) {
      return true;
    }
  }
  return false;
};

// plugins/pomodoro/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/pomodoro/node_modules/lucide-react/dist/esm/Icon.mjs
"use client";
var Icon = forwardRef(({
  color,
  size,
  width,
  height,
  strokeWidth,
  absoluteStrokeWidth,
  nonScalingStroke,
  className = "",
  children,
  iconNode = [],
  icon = {
    node: iconNode,
    aliases: [],
    size: 24
  },
  ...rest
}, ref) => {
  const {
    size: contextSize = 24,
    strokeWidth: contextStrokeWidth = 2,
    absoluteStrokeWidth: contextAbsoluteStrokeWidth = false,
    nonScalingStroke: contextNonScalingStroke = false,
    color: contextColor = "currentColor",
    className: contextClass = ""
  } = useLucideContext() ?? {};
  const hasAccessibleProp = hasA11yProp(rest);
  const [name, svgAttributes, builtIconNode = []] = buildLucideIconForReact(icon, {
    color: color ?? contextColor,
    width: width ?? size ?? contextSize,
    height: height ?? size ?? contextSize,
    strokeWidth: strokeWidth ?? contextStrokeWidth,
    absoluteStrokeWidth: absoluteStrokeWidth ?? contextAbsoluteStrokeWidth,
    nonScalingStroke: nonScalingStroke ?? contextNonScalingStroke,
    className: mergeClasses(contextClass, className),
    hasA11yProp: hasAccessibleProp,
    attributes: rest
  });
  return createElement(name, {
    ref,
    ...svgAttributes
  }, [
    ...builtIconNode.map(([tag, attrs]) => createElement(tag, attrs)),
    ...Array.isArray(children) ? children : [children]
  ]);
});

// plugins/pomodoro/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
function createLucideIcon(iconDataOrName, iconNode = [], aliases = []) {
  const iconData = typeof iconDataOrName === "string" ? toLucideIconData(iconDataOrName, iconNode, aliases) : iconDataOrName;
  const Component = forwardRef(({ className, ...props }, ref) => createElement(Icon, {
    ref,
    icon: iconData,
    className,
    ...props
  }));
  if (iconData.name) {
    Component.displayName = toPascalCase(iconData.name);
  }
  return Component;
}

// plugins/pomodoro/node_modules/lucide-react/dist/esm/icons/ellipsis.mjs
var __iconData = {
  name: "ellipsis",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "12", r: "1", key: "41hilf" }],
    ["circle", { cx: "19", cy: "12", r: "1", key: "1wjl8i" }],
    ["circle", { cx: "5", cy: "12", r: "1", key: "1pcz8c" }]
  ],
  aliases: ["more-horizontal"]
};
__iconData.node;
var Ellipsis = createLucideIcon(__iconData);
// plugins/pomodoro/node_modules/lucide-react/dist/esm/icons/chevron-down.mjs
var __iconData2 = {
  name: "chevron-down",
  size: 24,
  node: [["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]]
};
__iconData2.node;
var ChevronDown = createLucideIcon(__iconData2);
// plugins/pomodoro/node_modules/lucide-react/dist/esm/icons/coffee.mjs
var __iconData3 = {
  name: "coffee",
  size: 24,
  node: [
    ["path", { d: "M10 2v2", key: "7u0qdc" }],
    ["path", { d: "M14 2v2", key: "6buw04" }],
    [
      "path",
      {
        d: "M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1",
        key: "pwadti"
      }
    ],
    ["path", { d: "M6 2v2", key: "colzsn" }]
  ]
};
__iconData3.node;
var Coffee = createLucideIcon(__iconData3);
// plugins/pomodoro/node_modules/lucide-react/dist/esm/icons/play.mjs
var __iconData4 = {
  name: "play",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",
        key: "10ikf1"
      }
    ]
  ]
};
__iconData4.node;
var Play = createLucideIcon(__iconData4);
// plugins/pomodoro/node_modules/lucide-react/dist/esm/icons/settings-2.mjs
var __iconData5 = {
  name: "settings-2",
  size: 24,
  node: [
    ["path", { d: "M14 17H5", key: "gfn3mx" }],
    ["path", { d: "M19 7h-9", key: "6i9tg" }],
    ["circle", { cx: "17", cy: "17", r: "3", key: "18b49y" }],
    ["circle", { cx: "7", cy: "7", r: "3", key: "dfmy0x" }]
  ]
};
__iconData5.node;
var Settings2 = createLucideIcon(__iconData5);
// plugins/pomodoro/node_modules/lucide-react/dist/esm/icons/square.mjs
var __iconData6 = {
  name: "square",
  size: 24,
  node: [["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }]]
};
__iconData6.node;
var Square = createLucideIcon(__iconData6);
// plugins/pomodoro/node_modules/lucide-react/dist/esm/icons/timer.mjs
var __iconData7 = {
  name: "timer",
  size: 24,
  node: [
    ["line", { x1: "10", x2: "14", y1: "2", y2: "2", key: "14vaq8" }],
    ["line", { x1: "12", x2: "15", y1: "14", y2: "11", key: "17fdiu" }],
    ["circle", { cx: "12", cy: "14", r: "8", key: "1e1u0o" }]
  ]
};
__iconData7.node;
var Timer = createLucideIcon(__iconData7);
// specdriven-shim:@specdriven/client
var m2 = globalThis.__specdriven?.modules?.["@specdriven/client"];
if (!m2)
  throw new Error("SpecDriven did not publish @specdriven/client for plugins");
var client_default = m2.default ?? m2;
var Breadcrumbs = m2.Breadcrumbs;
var CONFLUENCE_PUBLISH_SCOPES = m2.CONFLUENCE_PUBLISH_SCOPES;
var CORE_SETTINGS_ORDER = m2.CORE_SETTINGS_ORDER;
var ConfluenceConflictNotice = m2.ConfluenceConflictNotice;
var FailureLine = m2.FailureLine;
var MAX_PAUSE_SECONDS = m2.MAX_PAUSE_SECONDS;
var Menu = m2.Menu;
var PageSkeleton = m2.PageSkeleton;
var PromptChoices = m2.PromptChoices;
var SaveIndicator = m2.SaveIndicator;
var Tooltip = m2.Tooltip;
var backdropDismiss = m2.backdropDismiss;
var confluenceParentUrlProblem = m2.confluenceParentUrlProblem;
var createPromiseQueue = m2.createPromiseQueue;
var dispositionFileName = m2.dispositionFileName;
var featurePath = m2.featurePath;
var fetchConfluenceTokens = m2.fetchConfluenceTokens;
var markText = m2.markText;
var normalizeConfluenceBase = m2.normalizeConfluenceBase;
var normalizeJiraBase = m2.normalizeJiraBase;
var normalizeQtestBase = m2.normalizeQtestBase;
var parseModuleUrl = m2.parseModuleUrl;
var pauseSecondsFromDraft = m2.pauseSecondsFromDraft;
var postConfluencePublish = m2.postConfluencePublish;
var sameQtestBase = m2.sameQtestBase;
var saveBlob = m2.saveBlob;
var slugify = m2.slugify;
var toast = m2.toast;
var useAppDialog = m2.useAppDialog;
var useFocusTrap = m2.useFocusTrap;
var useRepoReadOnly = m2.useRepoReadOnly;
var whenText = m2.whenText;

// plugins/pomodoro/src/timer/rules.ts
var INTERVAL_LABEL = {
  work: "Focus",
  shortBreak: "Short break",
  longBreak: "Long break"
};
var DEFAULT_POMODORO = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakEvery: 4
};
var POMODORO_MINUTES_MAX = 180;
var POMODORO_EVERY_MAX = 12;

class PomodoroError extends Error {
  constructor(message) {
    super(message);
    this.name = "PomodoroError";
  }
}
function plannedMs(kind, settings) {
  const minutes = kind === "work" ? settings.workMinutes : kind === "shortBreak" ? settings.shortBreakMinutes : settings.longBreakMinutes;
  return minutes * 60000;
}
function plannedEnd(interval, settings) {
  return Date.parse(interval.startedAt) + plannedMs(interval.kind, settings);
}
function openInterval(timer) {
  const last = timer.intervals[timer.intervals.length - 1];
  return last && last.endedAt === undefined ? last : null;
}
function completedSinceLongBreak(intervals) {
  let count = 0;
  for (const interval of intervals) {
    if (interval.kind === "longBreak")
      count = 0;
    else if (interval.kind === "work" && interval.outcome === "completed")
      count += 1;
  }
  return count;
}
function nextIntervalKind(timer) {
  const last = timer.intervals[timer.intervals.length - 1];
  if (!last || last.kind !== "work" || last.outcome !== "completed")
    return "work";
  const done = completedSinceLongBreak(timer.intervals);
  const every = Math.max(1, timer.settings.longBreakEvery);
  return done > 0 && done % every === 0 ? "longBreak" : "shortBreak";
}
function cycleDots(timer) {
  const total = Math.max(1, timer.settings.longBreakEvery);
  return { filled: Math.min(completedSinceLongBreak(timer.intervals), total), total };
}
function spanMs(interval, now) {
  const end = interval.endedAt !== undefined ? Date.parse(interval.endedAt) : now?.getTime();
  if (end === undefined)
    return 0;
  return Math.max(0, end - Date.parse(interval.startedAt));
}
function computeTotals(intervals, now) {
  const totals = { workMs: 0, breakMs: 0, completedPomodoros: 0 };
  for (const interval of intervals) {
    const span = spanMs(interval, now);
    if (interval.kind === "work") {
      totals.workMs += span;
      if (interval.outcome === "completed")
        totals.completedPomodoros += 1;
    } else {
      totals.breakMs += span;
    }
  }
  return totals;
}
function appendInterval(timer, kind, now) {
  if (openInterval(timer))
    throw new PomodoroError("An interval is already running");
  return { ...timer, intervals: [...timer.intervals, { kind, startedAt: now.toISOString() }] };
}
function closeInterval(timer, outcome, now, endedAt) {
  const open = openInterval(timer);
  if (!open)
    throw new PomodoroError("No interval is running");
  const end = endedAt ?? now.toISOString();
  const endMs = Date.parse(end);
  if (Number.isNaN(endMs))
    throw new PomodoroError("endedAt is not a date");
  if (endMs < Date.parse(open.startedAt)) {
    throw new PomodoroError("endedAt is before the interval started");
  }
  if (endMs > now.getTime() + 5000)
    throw new PomodoroError("endedAt is in the future");
  return { ...timer, intervals: [...timer.intervals.slice(0, -1), { ...open, endedAt: end, outcome }] };
}

// plugins/pomodoro/src/timer/sounds.ts
var SOUND_NAMES = ["bell", "chime", "ding", "woodblock", "none"];
var SOUND_LABEL = {
  bell: "Bell",
  chime: "Chime",
  ding: "Ding",
  woodblock: "Wood block",
  none: "None"
};
function normalizeSoundName(value) {
  return SOUND_NAMES.includes(value) ? value : null;
}
var ctx = null;
var factory = null;
function hasAudio() {
  return factory !== null || typeof AudioContext !== "undefined";
}
function unlock() {
  if (!hasAudio())
    return;
  if (!ctx)
    ctx = factory ? factory() : new AudioContext;
  if (ctx.state !== "running")
    ctx.resume().catch(() => {
      return;
    });
}
function tone(c, t) {
  const osc = c.createOscillator();
  osc.type = t.type;
  osc.frequency.setValueAtTime(t.freq, t.at);
  if (t.to !== undefined)
    osc.frequency.exponentialRampToValueAtTime(t.to, t.at + 0.04);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t.at);
  gain.gain.linearRampToValueAtTime(t.gain, t.at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t.at + t.dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t.at);
  osc.stop(t.at + t.dur + 0.05);
}
var PRESETS = {
  bell: (at) => [
    { type: "sine", freq: 880, at, dur: 1.2, gain: 0.35 },
    { type: "sine", freq: 1760, at, dur: 0.9, gain: 0.15 },
    { type: "sine", freq: 2637, at, dur: 0.6, gain: 0.08 }
  ],
  chime: (at) => [
    { type: "sine", freq: 523.25, at, dur: 0.8, gain: 0.25 },
    { type: "sine", freq: 659.25, at: at + 0.12, dur: 0.8, gain: 0.25 },
    { type: "sine", freq: 783.99, at: at + 0.24, dur: 0.8, gain: 0.25 }
  ],
  ding: (at) => [{ type: "triangle", freq: 1318.5, at, dur: 0.5, gain: 0.3 }],
  woodblock: (at) => [{ type: "square", freq: 800, to: 400, at, dur: 0.09, gain: 0.4 }]
};
function play(name) {
  if (name === "none" || !ctx)
    return;
  const at = ctx.currentTime;
  for (const t of PRESETS[name](at))
    tone(ctx, t);
}
function tick() {
  if (!ctx)
    return;
  tone(ctx, { type: "sine", freq: 2000, at: ctx.currentTime, dur: 0.015, gain: 0.05 });
}
function preview(name) {
  unlock();
  play(name);
}
var sounds = { unlock, play, tick };

// plugins/pomodoro/src/timer/store.ts
var DEFAULT_PREFS = {
  ...DEFAULT_POMODORO,
  sound: "bell",
  tick: false,
  autoStart: false
};
var PREFS_KEY = "sd-pomodoro-prefs";
function readLocal(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeLocal(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
function clampMinutes(value, fallback, max = POMODORO_MINUTES_MAX) {
  const n = typeof value === "string" ? value.trim() === "" ? NaN : Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n))
    return fallback;
  return Math.min(max, Math.max(1, Math.round(n)));
}
function normalizePrefs(value) {
  const raw = typeof value === "object" && value !== null ? value : {};
  return {
    workMinutes: clampMinutes(raw.workMinutes, DEFAULT_PREFS.workMinutes),
    shortBreakMinutes: clampMinutes(raw.shortBreakMinutes, DEFAULT_PREFS.shortBreakMinutes),
    longBreakMinutes: clampMinutes(raw.longBreakMinutes, DEFAULT_PREFS.longBreakMinutes),
    longBreakEvery: clampMinutes(raw.longBreakEvery, DEFAULT_PREFS.longBreakEvery, POMODORO_EVERY_MAX),
    sound: normalizeSoundName(raw.sound) ?? DEFAULT_PREFS.sound,
    tick: raw.tick === true,
    autoStart: raw.autoStart === true
  };
}
function readPrefs() {
  const text = readLocal(PREFS_KEY);
  if (!text)
    return { ...DEFAULT_PREFS };
  try {
    return normalizePrefs(JSON.parse(text));
  } catch {
    return { ...DEFAULT_PREFS };
  }
}
function writePrefs(prefs) {
  writeLocal(PREFS_KEY, JSON.stringify(prefs));
}
function settingsOf(prefs) {
  const { workMinutes, shortBreakMinutes, longBreakMinutes, longBreakEvery } = prefs;
  return { workMinutes, shortBreakMinutes, longBreakMinutes, longBreakEvery };
}
function initialState() {
  return { timer: null, now: 0, prefs: { ...DEFAULT_PREFS }, flashUntil: 0, error: null };
}
var state = initialState();
var listeners = new Set;
function set(patch) {
  state = { ...state, ...patch };
  for (const l of listeners)
    l();
}
var subscribe = (l) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
function usePomodoro() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
function pomodoroState() {
  return state;
}
var defaultDeps = {
  now: () => Date.now(),
  sounds,
  schedule: (fn) => {
    const timer = setInterval(fn, 1000);
    return () => clearInterval(timer);
  },
  notify: (message, action) => void toast.info(message, { action })
};
var deps = defaultDeps;
var cancelTicks = null;
function schedule() {
  if (!cancelTicks)
    cancelTicks = deps.schedule(() => pomodoro.tick());
}
function unschedule() {
  cancelTicks?.();
  cancelTicks = null;
}
function remainingMs(timer, now) {
  const open = timer ? openInterval(timer) : null;
  if (!timer || !open)
    return 0;
  return Math.max(0, plannedEnd(open, timer.settings) - now);
}
function progressOf(timer, now) {
  const open = timer ? openInterval(timer) : null;
  if (!timer || !open)
    return 0;
  const total = plannedMs(open.kind, timer.settings);
  return total > 0 ? Math.min(1, Math.max(0, 1 - remainingMs(timer, now) / total)) : 1;
}
function formatClock(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const mm = Math.floor(seconds / 60);
  const ss = seconds % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}
function formatDuration(ms) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60)
    return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}
function titlePrefix(timer, now) {
  const open = timer ? openInterval(timer) : null;
  if (!open)
    return null;
  return `${formatClock(remainingMs(timer, now))} · ${INTERVAL_LABEL[open.kind]}`;
}
function totalWorkMs(timer, now) {
  return timer ? computeTotals(timer.intervals, new Date(now)).workMs : 0;
}
function startLabel(kind) {
  return kind === "work" ? "Start pomodoro" : kind === "shortBreak" ? "Start break" : "Start long break";
}
function complete(timer, endMs) {
  const ended = closeInterval(timer, "completed", new Date(deps.now()), new Date(endMs).toISOString());
  unschedule();
  set({ timer: ended, flashUntil: deps.now() + 2000 });
  deps.sounds.play(state.prefs.sound);
  const kind = nextIntervalKind(ended);
  const last = timer.intervals[timer.intervals.length - 1];
  deps.notify(`${INTERVAL_LABEL[last.kind]} over`, {
    label: startLabel(kind),
    run: () => pomodoro.startInterval(kind)
  });
  if (state.prefs.autoStart)
    pomodoro.startInterval(kind);
}
function abandonOpen(want) {
  const timer = state.timer;
  const open = timer ? openInterval(timer) : null;
  if (!timer || !open)
    return;
  if (open.kind === "work" !== (want === "work"))
    return;
  try {
    set({ timer: closeInterval(timer, "abandoned", new Date(deps.now())), flashUntil: 0, error: null });
    unschedule();
  } catch (e) {
    set({ error: e.message });
  }
}
var pomodoro = {
  start(prefs = readPrefs()) {
    deps.sounds.unlock();
    if (state.timer)
      return;
    writePrefs(prefs);
    const now = deps.now();
    set({
      prefs,
      timer: { startedAt: now, settings: settingsOf(prefs), intervals: [] },
      now,
      flashUntil: 0,
      error: null
    });
    pomodoro.startInterval("work");
  },
  startInterval(kind) {
    const timer = state.timer;
    if (!timer)
      return;
    deps.sounds.unlock();
    try {
      const next = appendInterval(timer, kind ?? nextIntervalKind(timer), new Date(deps.now()));
      set({ timer: next, now: deps.now(), flashUntil: 0, error: null });
      schedule();
    } catch (e) {
      set({ error: e.message });
    }
  },
  abandon() {
    abandonOpen("work");
  },
  skipBreak() {
    abandonOpen("break");
  },
  stop() {
    unschedule();
    set({ timer: null, flashUntil: 0, error: null });
  },
  savePrefs(prefs) {
    writePrefs(prefs);
    set({ prefs });
  },
  tick(now = deps.now()) {
    set({ now });
    const timer = state.timer;
    const open = timer ? openInterval(timer) : null;
    if (!timer || !open)
      return;
    if (now >= plannedEnd(open, timer.settings)) {
      unschedule();
      try {
        complete(timer, plannedEnd(open, timer.settings));
      } catch (e) {
        set({ error: e.message });
      }
      return;
    }
    if (state.prefs.tick && open.kind === "work")
      deps.sounds.tick();
  },
  load() {
    set({ prefs: readPrefs(), now: deps.now() });
  }
};

// plugins/pomodoro/src/timer/shown.ts
var SHOWN_KEY = "sd-pomodoro-shown";
var EVENT = "sd-pomodoro-pref-change";
function readFlag(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (stored === "on")
      return true;
    if (stored === "off")
      return false;
  } catch {}
  return fallback;
}
function writeFlag(key, on) {
  try {
    localStorage.setItem(key, on ? "on" : "off");
  } catch {}
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event(EVENT));
}
function readPomodoroShown() {
  return readFlag(SHOWN_KEY, true);
}
function applyPomodoroShown(on) {
  writeFlag(SHOWN_KEY, on);
}
function subscribe2(onChange) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
function usePomodoroShown() {
  return useSyncExternalStore(subscribe2, readPomodoroShown, readPomodoroShown);
}

// specdriven-shim:react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/pomodoro/src/ui/PomodoroBar.tsx
function PomodoroBarView(p) {
  const clock = formatClock(p.remainingMs);
  const label = p.phase ? INTERVAL_LABEL[p.phase] : "Between pomodoros";
  const onBreak = p.phase === "shortBreak" || p.phase === "longBreak";
  if (p.compact) {
    return /* @__PURE__ */ jsx(Tooltip, {
      label: p.phase ? `${label} — ${clock} left` : `Pomodoro: ${startLabel(p.nextKind).toLowerCase()}`,
      children: /* @__PURE__ */ jsx("button", {
        type: "button",
        className: `rail-btn pomodoro-chip${onBreak ? " break" : ""}${p.flash ? " flash" : ""}`,
        "aria-label": p.phase ? `Pomodoro: ${clock} ${label}` : "Pomodoro: between intervals",
        onClick: p.onExpand,
        children: p.phase ? clock : /* @__PURE__ */ jsx(Timer, {
          size: 16,
          "aria-hidden": "true"
        })
      })
    });
  }
  return /* @__PURE__ */ jsxs("div", {
    className: `pomodoro-bar${onBreak ? " break" : ""}${p.flash ? " flash" : ""}`,
    role: "group",
    "aria-label": "Pomodoro",
    children: [
      /* @__PURE__ */ jsxs("div", {
        className: "pomodoro-head",
        children: [
          /* @__PURE__ */ jsxs("span", {
            className: "pomodoro-phase",
            children: [
              onBreak ? /* @__PURE__ */ jsx(Coffee, {
                size: 12,
                "aria-hidden": "true"
              }) : /* @__PURE__ */ jsx(Timer, {
                size: 12,
                "aria-hidden": "true"
              }),
              label
            ]
          }),
          /* @__PURE__ */ jsx(Menu, {
            open: p.menuOpen === true,
            onClose: () => p.onMenu?.(false),
            label: "Pomodoro menu",
            className: "pomodoro-menu",
            containerSelector: ".pomodoro-bar",
            items: [
              {
                id: "settings",
                label: "Pomodoro settings…",
                icon: /* @__PURE__ */ jsx(Settings2, {
                  size: 13
                }),
                onSelect: () => p.onSettings?.()
              },
              {
                id: "stop",
                label: "Stop Pomodoro",
                icon: /* @__PURE__ */ jsx(Square, {
                  size: 13
                }),
                danger: true,
                onSelect: () => p.onStop?.()
              }
            ]
          }),
          /* @__PURE__ */ jsx("button", {
            type: "button",
            className: "ibtn pomodoro-menu-btn",
            "aria-label": "Pomodoro menu",
            "aria-haspopup": "menu",
            "aria-expanded": p.menuOpen === true,
            onClick: () => p.onMenu?.(!p.menuOpen),
            children: /* @__PURE__ */ jsx(Ellipsis, {
              size: 14,
              "aria-hidden": "true"
            })
          }),
          /* @__PURE__ */ jsx("button", {
            type: "button",
            className: "ibtn pomodoro-hide-btn",
            "aria-label": "Hide the Pomodoro bar",
            title: "Hide the bar — the timer keeps running",
            onClick: p.onHide,
            children: /* @__PURE__ */ jsx(ChevronDown, {
              size: 14,
              "aria-hidden": "true"
            })
          })
        ]
      }),
      /* @__PURE__ */ jsx("time", {
        className: "pomodoro-clock",
        "aria-live": "off",
        children: p.phase ? clock : "--:--"
      }),
      /* @__PURE__ */ jsx("div", {
        className: "pomodoro-progress",
        "aria-hidden": "true",
        children: /* @__PURE__ */ jsx("i", {
          style: { width: `${Math.round(p.progress * 100)}%` }
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "pomodoro-meta",
        children: [
          /* @__PURE__ */ jsx("span", {
            className: "pomodoro-dots",
            role: "img",
            "aria-label": `${p.dots.filled} of ${p.dots.total} pomodoros`,
            children: Array.from({ length: p.dots.total }, (_, i) => /* @__PURE__ */ jsx("i", {
              className: `dot${i < p.dots.filled ? " on" : ""}`
            }, i))
          }),
          /* @__PURE__ */ jsxs("span", {
            className: "pomodoro-total",
            children: [
              "Focus ",
              formatDuration(p.totalWorkMs)
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx("div", {
        className: "pomodoro-actions",
        children: p.phase === "work" ? /* @__PURE__ */ jsx("button", {
          type: "button",
          disabled: p.busy,
          onClick: p.onAbandon,
          title: "Void this pomodoro — it does not count",
          children: "Abandon"
        }) : onBreak ? /* @__PURE__ */ jsx("button", {
          type: "button",
          disabled: p.busy,
          onClick: p.onSkip,
          title: "Cut the break short",
          children: "Skip"
        }) : /* @__PURE__ */ jsx("button", {
          type: "button",
          className: "next",
          disabled: p.busy,
          onClick: p.onStartNext,
          children: startLabel(p.nextKind)
        })
      })
    ]
  });
}
function PomodoroIdleView(p) {
  const label = `Start a pomodoro — ${p.workMinutes} ${p.workMinutes === 1 ? "minute" : "minutes"} of focus`;
  if (p.compact) {
    return /* @__PURE__ */ jsx(Tooltip, {
      label,
      children: /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "rail-btn pomodoro-chip idle",
        "aria-label": label,
        onClick: p.onStart,
        children: /* @__PURE__ */ jsx(Timer, {
          size: 16,
          "aria-hidden": "true"
        })
      })
    });
  }
  return /* @__PURE__ */ jsxs("div", {
    className: "pomodoro-bar idle",
    role: "group",
    "aria-label": "Pomodoro",
    children: [
      /* @__PURE__ */ jsxs("button", {
        type: "button",
        className: "pomodoro-start",
        title: label,
        onClick: p.onStart,
        children: [
          /* @__PURE__ */ jsx(Play, {
            size: 12,
            "aria-hidden": "true"
          }),
          "Start a pomodoro",
          /* @__PURE__ */ jsxs("span", {
            className: "pomodoro-start-mins",
            children: [
              p.workMinutes,
              "m"
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx(Menu, {
        open: p.menuOpen === true,
        onClose: () => p.onMenu?.(false),
        label: "Pomodoro menu",
        className: "pomodoro-menu",
        containerSelector: ".pomodoro-bar",
        items: [
          {
            id: "settings",
            label: "Pomodoro settings…",
            icon: /* @__PURE__ */ jsx(Settings2, {
              size: 13
            }),
            onSelect: () => p.onSettings?.()
          }
        ]
      }),
      /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "ibtn pomodoro-menu-btn",
        "aria-label": "Pomodoro menu",
        "aria-haspopup": "menu",
        "aria-expanded": p.menuOpen === true,
        onClick: () => p.onMenu?.(!p.menuOpen),
        children: /* @__PURE__ */ jsx(Ellipsis, {
          size: 14,
          "aria-hidden": "true"
        })
      }),
      /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "ibtn pomodoro-hide-btn",
        "aria-label": "Hide the Pomodoro bar",
        title: "Hide the bar",
        onClick: p.onHide,
        children: /* @__PURE__ */ jsx(ChevronDown, {
          size: 14,
          "aria-hidden": "true"
        })
      })
    ]
  });
}
function PomodoroToggleView(p) {
  const phase = p.phase ?? null;
  const onBreak = phase === "shortBreak" || phase === "longBreak";
  const clock = phase ? formatClock(p.remainingMs ?? 0) : null;
  const what = p.shown ? "Hide" : "Show";
  const label = phase ? `${what} the Pomodoro — ${INTERVAL_LABEL[phase]}, ${clock} left` : `${what} the Pomodoro`;
  const className = `ibtn pomodoro-toggle${p.shown ? " active" : ""}` + `${onBreak ? " break" : ""}${p.flash ? " flash" : ""}`;
  return /* @__PURE__ */ jsx(Tooltip, {
    label,
    children: /* @__PURE__ */ jsxs("button", {
      type: "button",
      className,
      "aria-label": label,
      "aria-pressed": p.shown === true,
      onClick: p.onToggle,
      children: [
        onBreak ? /* @__PURE__ */ jsx(Coffee, {
          size: 15,
          "aria-hidden": "true"
        }) : /* @__PURE__ */ jsx(Timer, {
          size: 15,
          "aria-hidden": "true"
        }),
        clock && /* @__PURE__ */ jsx("span", {
          className: "pomodoro-toggle-clock",
          children: clock
        })
      ]
    })
  });
}
function PomodoroToggle() {
  const store = usePomodoro();
  const shown = usePomodoroShown();
  const running = store.timer ? openInterval(store.timer) : null;
  return /* @__PURE__ */ jsx(PomodoroToggleView, {
    phase: running?.kind ?? null,
    remainingMs: store.timer ? remainingMs(store.timer, store.now) : 0,
    flash: store.now < store.flashUntil,
    shown,
    onToggle: () => applyPomodoroShown(!shown)
  });
}
function PomodoroBar({
  compact,
  onExpand,
  onOpenSettings
}) {
  const store = usePomodoro();
  const shown = usePomodoroShown();
  const [menuOpen, setMenuOpen] = useState(false);
  const timer = store.timer;
  if (!shown && !compact)
    return null;
  const openSettings = () => {
    setMenuOpen(false);
    onOpenSettings?.();
  };
  if (!timer) {
    return /* @__PURE__ */ jsx(PomodoroIdleView, {
      workMinutes: store.prefs.workMinutes,
      compact,
      menuOpen,
      onMenu: setMenuOpen,
      onStart: () => pomodoro.start(readPrefs()),
      onSettings: openSettings,
      onHide: () => applyPomodoroShown(false)
    });
  }
  const running = openInterval(timer);
  return /* @__PURE__ */ jsx(PomodoroBarView, {
    phase: running?.kind ?? null,
    nextKind: nextIntervalKind(timer),
    remainingMs: remainingMs(timer, store.now),
    progress: progressOf(timer, store.now),
    dots: cycleDots(timer),
    totalWorkMs: totalWorkMs(timer, store.now),
    flash: store.now < store.flashUntil,
    compact,
    menuOpen,
    onMenu: setMenuOpen,
    onAbandon: () => pomodoro.abandon(),
    onSkip: () => pomodoro.skipBreak(),
    onStartNext: () => pomodoro.startInterval(),
    onStop: () => {
      setMenuOpen(false);
      pomodoro.stop();
    },
    onSettings: openSettings,
    onHide: () => applyPomodoroShown(false),
    onExpand
  });
}

// plugins/pomodoro/src/ui/PomodoroSettings.tsx
function formOf(prefs) {
  return {
    workMinutes: String(prefs.workMinutes),
    shortBreakMinutes: String(prefs.shortBreakMinutes),
    longBreakMinutes: String(prefs.longBreakMinutes),
    longBreakEvery: String(prefs.longBreakEvery),
    sound: prefs.sound,
    tick: prefs.tick
  };
}
function parsePomodoroForm(draft, base) {
  return {
    workMinutes: clampMinutes(draft.workMinutes, base.workMinutes),
    shortBreakMinutes: clampMinutes(draft.shortBreakMinutes, base.shortBreakMinutes),
    longBreakMinutes: clampMinutes(draft.longBreakMinutes, base.longBreakMinutes),
    longBreakEvery: clampMinutes(draft.longBreakEvery, base.longBreakEvery, POMODORO_EVERY_MAX),
    sound: normalizeSoundName(draft.sound) ?? base.sound,
    tick: draft.tick,
    autoStart: base.autoStart
  };
}
function PomodoroSettingsForm({ prefs, running, onSave, onPreview = preview }) {
  const [form, setForm] = useState(() => formOf(prefs));
  const field = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const minutes = (key, label) => /* @__PURE__ */ jsxs("label", {
    className: "pomodoro-field",
    children: [
      /* @__PURE__ */ jsx("span", {
        children: label
      }),
      /* @__PURE__ */ jsx("input", {
        type: "number",
        inputMode: "numeric",
        min: 1,
        max: POMODORO_MINUTES_MAX,
        value: form[key],
        "aria-label": `${label} minutes`,
        onChange: field(key)
      })
    ]
  });
  return /* @__PURE__ */ jsxs("div", {
    className: "pomodoro-settings",
    children: [
      /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: running ? "The pomodoro that is running keeps the lengths it started with; these apply to the next one." : "Focus for one pomodoro at a time, then take a break; a pomodoro cannot be paused, only abandoned."
      }),
      /* @__PURE__ */ jsxs("form", {
        className: "modal-form",
        onSubmit: (e) => {
          e.preventDefault();
          onSave(parsePomodoroForm(form, prefs));
        },
        children: [
          /* @__PURE__ */ jsxs("div", {
            className: "pomodoro-fields",
            children: [
              minutes("workMinutes", "Focus"),
              minutes("shortBreakMinutes", "Short break"),
              minutes("longBreakMinutes", "Long break"),
              /* @__PURE__ */ jsxs("label", {
                className: "pomodoro-field",
                children: [
                  /* @__PURE__ */ jsx("span", {
                    children: "Long break every"
                  }),
                  /* @__PURE__ */ jsx("input", {
                    type: "number",
                    inputMode: "numeric",
                    min: 1,
                    max: POMODORO_EVERY_MAX,
                    value: form.longBreakEvery,
                    "aria-label": "Pomodoros between long breaks",
                    onChange: field("longBreakEvery")
                  })
                ]
              })
            ]
          }),
          /* @__PURE__ */ jsxs("label", {
            className: "pomodoro-field sound-row",
            children: [
              /* @__PURE__ */ jsx("span", {
                children: "Sound when an interval ends"
              }),
              /* @__PURE__ */ jsxs("span", {
                className: "sound-pick",
                children: [
                  /* @__PURE__ */ jsx("select", {
                    value: form.sound,
                    "aria-label": "Sound",
                    onChange: field("sound"),
                    children: SOUND_NAMES.map((s) => /* @__PURE__ */ jsx("option", {
                      value: s,
                      children: SOUND_LABEL[s]
                    }, s))
                  }),
                  /* @__PURE__ */ jsx("button", {
                    type: "button",
                    className: "ibtn",
                    "aria-label": "Preview sound",
                    title: "Preview",
                    disabled: form.sound === "none",
                    onClick: () => onPreview(form.sound),
                    children: /* @__PURE__ */ jsx(Play, {
                      size: 13,
                      "aria-hidden": "true"
                    })
                  })
                ]
              })
            ]
          }),
          /* @__PURE__ */ jsxs("label", {
            className: "pomodoro-switch-row",
            children: [
              /* @__PURE__ */ jsxs("span", {
                children: [
                  "Tick during focus",
                  /* @__PURE__ */ jsx("span", {
                    className: "hint",
                    children: "A soft tick each second, the way the kitchen timer did."
                  })
                ]
              }),
              /* @__PURE__ */ jsxs("span", {
                className: "switch",
                children: [
                  /* @__PURE__ */ jsx("input", {
                    type: "checkbox",
                    role: "switch",
                    checked: form.tick,
                    onChange: (e) => setForm((f) => ({ ...f, tick: e.target.checked }))
                  }),
                  /* @__PURE__ */ jsx("span", {
                    className: "switch-track",
                    "aria-hidden": "true"
                  })
                ]
              })
            ]
          }),
          /* @__PURE__ */ jsx("div", {
            className: "dialog-actions",
            children: /* @__PURE__ */ jsx("button", {
              type: "submit",
              className: "btn btn-primary",
              children: "Save"
            })
          })
        ]
      })
    ]
  });
}
function PomodoroSettingsSection() {
  const store = usePomodoro();
  const running = store.timer !== null && openInterval(store.timer) !== null;
  return /* @__PURE__ */ jsx(PomodoroSettingsForm, {
    prefs: store.prefs,
    running,
    onSave: (prefs) => {
      pomodoro.savePrefs(prefs);
      toast.success("Pomodoro settings saved");
    }
  }, JSON.stringify(store.prefs));
}

// plugins/pomodoro/src/ui/styles.ts
var POMODORO_CSS = `
/* The four interval lengths in a 2×2 grid, each a caption over a number. */
.pomodoro-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem 0.8rem;
}

.pomodoro-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.8125rem;
  color: var(--text-1);
}

.pomodoro-field > span:first-child {
  font-size: 0.75rem;
  color: var(--text-2);
}

.pomodoro-field input[type="number"],
.pomodoro-field select {
  width: 100%;
  min-width: 0;
  padding: 0.35rem 0.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-1);
  color: var(--text-1);
  font: inherit;
  font-size: 0.8125rem;
}

.pomodoro-field input[type="number"]:focus-visible,
.pomodoro-field select:focus-visible {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--ring);
}

/* The sound: a select and the ▶ that previews it, side by side. */
.sound-pick {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.sound-pick select {
  flex: 1;
}

/* The tick switch: caption and hint left, the switch right (a settings row). */
.pomodoro-switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.8125rem;
  color: var(--text-1);
  cursor: pointer;
}

.pomodoro-switch-row > span:first-child {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.pomodoro-switch-row .hint {
  font-size: 0.75rem;
  color: var(--text-3);
}

/* The Pomodoro bar, under the sidebar header where its icon opens it: phase,
   clock, progress, the cycle's dots, and the one action the moment allows.
   The aside's own flex gap spaces it, so it carries no margin of its own. */
.pomodoro-bar {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  flex: none;
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-2);
  font-size: 0.75rem;
}

/* No timer running: the bar is one wide button that starts a pomodoro, with
   the ⋯ for the settings tucked in the corner the way the running bar has it. */
.pomodoro-bar.idle {
  flex-direction: row;
  align-items: center;
  gap: 0.25rem;
  padding: 0.3rem 0.35rem;
  background: transparent;
  border-style: dashed;
}

.pomodoro-start {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.4rem;
  padding: 0.25rem 0.4rem;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-2);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.pomodoro-start:hover {
  background: var(--surface-3);
  color: var(--text-1);
}

.pomodoro-start-mins {
  margin-left: auto;
  color: var(--text-3);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.pomodoro-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pomodoro-phase {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--text-2);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.pomodoro-clock {
  font-family: var(--font-mono);
  font-size: 1.25rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--text-1);
  line-height: 1.2;
}

.pomodoro-progress {
  height: 3px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}

.pomodoro-progress > i {
  display: block;
  height: 100%;
  background: var(--accent);
  transition: width 0.5s linear;
}

.pomodoro-bar.break .pomodoro-progress > i {
  background: var(--status-published);
}

.pomodoro-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pomodoro-dots {
  display: inline-flex;
  gap: 0.25rem;
}

.pomodoro-dots .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  border: 1px solid var(--text-3);
}

.pomodoro-dots .dot.on {
  background: var(--accent);
  border-color: var(--accent);
}

.pomodoro-total {
  color: var(--text-3);
  font-size: 0.6875rem;
}

.pomodoro-actions {
  display: flex;
  gap: 0.35rem;
}

.pomodoro-actions > button {
  flex: 1;
  padding: 0.3rem 0.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-2);
  font-size: 0.75rem;
  font-weight: 500;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}

.pomodoro-actions > button:hover:not(:disabled) {
  background: var(--hover);
  border-color: var(--border-strong);
  color: var(--text-1);
}

.pomodoro-actions > button.next {
  border-color: var(--accent);
  color: var(--accent-strong);
}

.pomodoro-actions > button:disabled {
  opacity: 0.6;
}

/* The bar sits near the top of the sidebar now, so its ⋯ menu drops down
   rather than popping up the way it did at the foot. */
.pomodoro-menu {
  position: absolute;
  top: calc(100% + 0.35rem);
  right: 0;
  min-width: 10rem;
}

/* Fold the bar away. Sits left of the ⋯ in the running bar's head and at the
   end of the idle bar; quiet until the bar is hovered, like the ⋯. */
.pomodoro-hide-btn {
  flex: none;
}

/* The header's icon, left of the coding agent's Bot: the whole feature when
   the bar is closed, carrying the clock while a pomodoro runs so closing the
   bar never hides the timer. An .ibtn, so it sits in the header's icon row;
   the clock makes it wider than a square when there is one. */
.pomodoro-toggle {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  width: auto;
  flex-shrink: 0;
}

/* A pomodoro is running: the clock, in the same tabular mono as the rail chip. */
.pomodoro-toggle-clock {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--accent-strong);
}

.pomodoro-toggle.break .pomodoro-toggle-clock {
  color: var(--status-published);
}

.pomodoro-toggle.flash {
  animation: pomodoro-flash 600ms ease-out 3;
}

/* An interval just ended: the bar pulses on the accent tint three times. */
.pomodoro-bar.flash {
  animation: pomodoro-flash 600ms ease-out 3;
}

@keyframes pomodoro-flash {
  50% {
    background: var(--accent-soft);
    border-color: var(--accent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pomodoro-bar.flash,
  .pomodoro-toggle.flash {
    animation: none;
    border-color: var(--accent);
  }
}

/* The collapsed sidebar's chip: the clock alone, in the rail's button. */
aside.rail .rail-btn.pomodoro-chip {
  width: auto;
  padding: 0 0.35rem;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--accent-strong);
}

/* Idle: the plain rail icon, since there is no time to show yet. */
aside.rail .rail-btn.pomodoro-chip.idle {
  padding: 0;
  color: inherit;
}

aside.rail .rail-btn.pomodoro-chip.break {
  color: var(--status-published);
}

aside.rail .rail-btn.pomodoro-chip.flash {
  animation: pomodoro-flash 600ms ease-out 3;
}

`;

// plugins/pomodoro/src/client.tsx
var ID = "pomodoro";
var plugin = {
  name: ID,
  inject: ["shellWidgets", "commands", "titlePrefixes", "settings"],
  apply(ctx) {
    pomodoro.load();
    ctx.effect(() => () => pomodoro.stop());
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = ID;
        style.textContent = POMODORO_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    ctx.effect(() => ctx.need("shellWidgets").add({
      id: ID,
      order: 100,
      SidebarHeader: () => /* @__PURE__ */ jsx(PomodoroToggle, {}),
      SidebarPanel: ({ app }) => /* @__PURE__ */ jsx(PomodoroBar, {
        onOpenSettings: () => app.openSettings(ID)
      }),
      Rail: ({ app }) => /* @__PURE__ */ jsx(PomodoroBar, {
        compact: true,
        onExpand: () => app.expandSidebar(),
        onOpenSettings: () => app.openSettings(ID)
      })
    }));
    const commands = ctx.need("commands");
    ctx.effect(() => commands.add({
      id: "pomodoro",
      keys: "p",
      label: "Start a pomodoro",
      group: "Create",
      icon: /* @__PURE__ */ jsx(Timer, {
        size: 14
      }),
      order: 100,
      when: () => pomodoroState().timer === null,
      run: () => {
        pomodoro.start();
        toast.success("Pomodoro started");
      }
    }));
    ctx.effect(() => commands.add({
      id: "pomodoro-stop",
      keys: [],
      label: "Stop Pomodoro",
      icon: /* @__PURE__ */ jsx(Timer, {
        size: 14
      }),
      order: 110,
      when: () => pomodoroState().timer !== null,
      run: () => pomodoro.stop()
    }));
    ctx.effect(() => commands.add({
      id: "pomodoro-settings",
      keys: [],
      label: "Pomodoro settings…",
      icon: /* @__PURE__ */ jsx(Timer, {
        size: 14
      }),
      order: 120,
      run: (app) => app.openSettings(ID)
    }));
    ctx.effect(() => ctx.need("titlePrefixes").add({
      id: ID,
      order: 100,
      read: () => {
        const { timer, now } = pomodoroState();
        return titlePrefix(timer, now);
      },
      subscribe
    }));
    ctx.effect(() => ctx.need("settings").add({
      id: ID,
      title: "Pomodoro",
      hint: /* @__PURE__ */ jsxs(Fragment2, {
        children: [
          "Times your own work in pomodoros: the timer icon in the sidebar header opens the bar, and ",
          /* @__PURE__ */ jsx("kbd", {
            children: "p"
          }),
          " ",
          "starts one. Remembered on this device."
        ]
      }),
      order: 150,
      Component: PomodoroSettingsSection
    }));
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=3E477CFD45D5439664756E2164756E21
//# sourceMappingURL=client.js.map
