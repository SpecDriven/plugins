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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();

// plugins/time-tracking/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/time-tracking/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/time-tracking/node_modules/lucide-react/dist/esm/Icon.mjs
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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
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

// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/sparkles.mjs
var __iconData = {
  name: "sparkles",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
        key: "1s2grr"
      }
    ],
    ["path", { d: "M20 2v4", key: "1rf3ol" }],
    ["path", { d: "M22 4h-4", key: "gwowj6" }],
    ["circle", { cx: "4", cy: "20", r: "2", key: "6kqj1y" }]
  ],
  aliases: ["stars"]
};
__iconData.node;
var Sparkles = createLucideIcon(__iconData);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/check.mjs
var __iconData2 = {
  name: "check",
  size: 24,
  node: [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]
};
__iconData2.node;
var Check = createLucideIcon(__iconData2);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/chevron-left.mjs
var __iconData3 = {
  name: "chevron-left",
  size: 24,
  node: [["path", { d: "m15 18-6-6 6-6", key: "1wnfg3" }]]
};
__iconData3.node;
var ChevronLeft = createLucideIcon(__iconData3);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/chevron-right.mjs
var __iconData4 = {
  name: "chevron-right",
  size: 24,
  node: [["path", { d: "m9 18 6-6-6-6", key: "mthhwq" }]]
};
__iconData4.node;
var ChevronRight = createLucideIcon(__iconData4);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/circle.mjs
var __iconData5 = {
  name: "circle",
  size: 24,
  node: [["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }]]
};
__iconData5.node;
var Circle = createLucideIcon(__iconData5);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/download.mjs
var __iconData6 = {
  name: "download",
  size: 24,
  node: [
    ["path", { d: "M12 15V3", key: "m9g1x1" }],
    ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "ih7n3h" }],
    ["path", { d: "m7 10 5 5 5-5", key: "brsn70" }]
  ]
};
__iconData6.node;
var Download = createLucideIcon(__iconData6);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/play.mjs
var __iconData7 = {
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
__iconData7.node;
var Play = createLucideIcon(__iconData7);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/refresh-cw.mjs
var __iconData8 = {
  name: "refresh-cw",
  size: 24,
  node: [
    ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", key: "v9h5vc" }],
    ["path", { d: "M21 3v5h-5", key: "1q7to0" }],
    ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", key: "3uifl3" }],
    ["path", { d: "M8 16H3v5", key: "1cv678" }]
  ]
};
__iconData8.node;
var RefreshCw = createLucideIcon(__iconData8);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/square.mjs
var __iconData9 = {
  name: "square",
  size: 24,
  node: [["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }]]
};
__iconData9.node;
var Square = createLucideIcon(__iconData9);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/timer.mjs
var __iconData10 = {
  name: "timer",
  size: 24,
  node: [
    ["line", { x1: "10", x2: "14", y1: "2", y2: "2", key: "14vaq8" }],
    ["line", { x1: "12", x2: "15", y1: "14", y2: "11", key: "17fdiu" }],
    ["circle", { cx: "12", cy: "14", r: "8", key: "1e1u0o" }]
  ]
};
__iconData10.node;
var Timer = createLucideIcon(__iconData10);
// plugins/time-tracking/node_modules/lucide-react/dist/esm/icons/x.mjs
var __iconData11 = {
  name: "x",
  size: 24,
  node: [
    ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
    ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
  ]
};
__iconData11.node;
var X = createLucideIcon(__iconData11);
// plugins/time-tracking/src/shared.ts
function isDay(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m)
    return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d;
}
var two = (n) => String(n).padStart(2, "0");
function dayOf(date) {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
function dayStart(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function shiftDay(day, n) {
  const start = dayStart(day);
  return dayOf(new Date(start.getFullYear(), start.getMonth(), start.getDate() + n));
}
function recentDays(last, count) {
  return Array.from({ length: count }, (_, i) => shiftDay(last, -i));
}
function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0)
    return "0m";
  if (seconds < 60)
    return `${Math.max(1, Math.round(seconds))}s`;
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0)
    return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${two(m)}m`;
}
var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayLabel(day, today) {
  if (day === today)
    return "Today";
  if (day === shiftDay(today, -1))
    return "Yesterday";
  const date = dayStart(day);
  const year = day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${date.getFullYear()}`;
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}${year}`;
}
var DEFAULT_SETTINGS = {
  activityWatchUrl: "http://localhost:5600",
  lmStudioUrl: "http://localhost:1234",
  model: "",
  minSeconds: 60
};
var MAX_MIN_SECONDS = 3600;
var INSTALL_BUSY = ["downloading", "installing", "starting"];
function formatMegabytes(bytes) {
  return `${Math.max(1, Math.round(bytes / 1e6))} MB`;
}

// plugins/time-tracking/src/ui/time.css
var time_default = `/* The Time tracking tab. The app's own classes carry the layout (the page
   shell, the sidebar rows, the buttons); what is here is the day's three
   figures, the time-per-task bars and the activity table. */

.tt-pane .app-page-body {
  padding-top: 0.5rem;
}

.tt-pane .page-actions .btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.tt-content {
  max-width: 56rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.tt-content p {
  margin: 0;
}

.tt-progress {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.7rem;
  font-size: 0.82rem;
  color: var(--text-1);
  background: var(--accent-soft);
  border-radius: var(--radius-md);
}

.tt-problem {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.tt-content .tt-note {
  margin-top: -0.5rem;
}

/* ---- The day's figures ---- */

.tt-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}

.tt-stat {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.8rem 0.95rem;
  background: var(--surface-1);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.tt-stat-value {
  font-size: 1.4rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--text-1);
}

.tt-stat-label {
  font-size: 0.78rem;
  color: var(--text-2);
}

.tt-stat-hint {
  font-size: 0.72rem;
  color: var(--text-3);
}

/* ---- Time per task ---- */

.tt-heading {
  margin: 0 0 0.6rem;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-2);
}

.tt-heading-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.6rem;
}

.tt-heading-row .tt-heading {
  margin: 0;
}

.tt-heading-row .btn {
  font-size: 0.78rem;
}

.tt-tasks {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.tt-task {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.tt-task-head {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  min-width: 0;
}

.tt-task-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-1);
  text-decoration: none;
}

a.tt-task-name:hover {
  color: var(--accent);
  text-decoration: underline;
}

.tt-task-time {
  flex: none;
  margin-left: auto;
  font-size: 0.9rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--text-1);
}

.tt-chip {
  flex: none;
  padding: 0.05rem 0.4rem;
  font-size: 0.6875rem;
  color: var(--text-2);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 999px;
  white-space: nowrap;
}

.tt-chip-warn {
  color: var(--danger-fg);
  background: var(--danger-bg);
  border-color: var(--danger-border);
}

.tt-bar {
  display: block;
  height: 0.4rem;
  background: var(--surface-2);
  border-radius: 999px;
  overflow: hidden;
}

.tt-bar > span {
  display: block;
  height: 100%;
  background: var(--accent);
  border-radius: 999px;
}

.tt-task-sub {
  font-size: 0.72rem;
  color: var(--text-3);
}

/* ---- The activities ---- */

.tt-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 0.82rem;
}

.tt-table th {
  padding: 0 0.5rem 0.4rem;
  font-size: 0.72rem;
  font-weight: 500;
  text-align: left;
  color: var(--text-3);
  border-bottom: 1px solid var(--border);
}

.tt-table td {
  padding: 0.45rem 0.5rem;
  vertical-align: middle;
  border-bottom: 1px solid var(--border);
}

.tt-table th:first-child,
.tt-table td:first-child {
  padding-left: 0;
}

.tt-table th:last-child,
.tt-table td:last-child {
  padding-right: 0;
}

.tt-table .tt-col-time {
  width: 5rem;
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--text-1);
  white-space: nowrap;
}

.tt-table .tt-col-task {
  width: 17rem;
}

.tt-activity {
  min-width: 0;
}

.tt-app,
.tt-title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tt-app {
  font-weight: 500;
  color: var(--text-1);
}

.tt-title {
  font-size: 0.76rem;
  color: var(--text-2);
}

.tt-link {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.app-page select.tt-picker {
  flex: 1;
  min-width: 0;
  max-width: 100%;
  font-size: 0.8rem;
}

.app-page select.tt-picker-undecided {
  color: var(--text-3);
}

.tt-by {
  flex: none;
  display: inline-flex;
  width: 0.9rem;
  color: var(--accent);
}

.tt-content .tt-short {
  margin-top: 0.6rem;
}

/* ---- The sidebar ---- */

.tt-jump input[type="date"] {
  width: 100%;
  padding: 0.3rem 0.5rem;
  font: inherit;
  font-size: 0.8rem;
  color: var(--text-1);
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
}

.tt-entry {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.tt-entry-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tt-entry-time {
  flex: none;
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: var(--text-3);
}

.tt-dot {
  flex: none;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 50%;
  background: transparent;
  border: 1px solid var(--border-strong);
}

.tt-dot-linked {
  background: var(--accent);
  border-color: var(--accent);
}

/* ---- Settings → Time tracking ---- */

.tt-service {
  color: var(--status-published);
}

.tt-service-down {
  color: var(--danger-fg);
}

@media (max-width: 640px) {
  .tt-stats {
    grid-template-columns: 1fr;
  }

  .tt-table .tt-col-task {
    width: 9.5rem;
  }
}

/* ---- Installing ActivityWatch, and the checks that end it ---- */

.tt-setup {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin-top: 0.4rem;
}

.tt-setup-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tt-setup-actions .btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.tt-checks {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.82rem;
}

.tt-check {
  display: flex;
  align-items: flex-start;
  gap: 0.45rem;
  color: var(--text-1);
}

.tt-check svg {
  flex: none;
  margin-top: 0.2rem;
}

.tt-check-ok svg {
  color: var(--status-published);
}

.tt-check-failed svg {
  color: var(--danger-fg);
}

.tt-check-waiting {
  color: var(--text-3, var(--text-2));
}

.tt-check-label,
.tt-check-hint {
  display: block;
  overflow-wrap: anywhere;
}

.tt-check-hint {
  font-size: 0.75rem;
  line-height: 1.45;
  color: var(--text-2);
}

/* In Settings the row's label holds the list; its buttons sit beside it, at the top. */
.tt-setup-row {
  align-items: flex-start;
}

.tt-setup-row .settings-row-label {
  gap: 0.45rem;
}

.tt-setup-row .tt-setup-actions {
  flex-direction: column;
  align-items: stretch;
}

.tt-setup-row .tt-progress,
.tt-setup-row .hint,
.tt-setup-row .error,
.tt-setup-row .tt-checks {
  margin: 0;
  max-width: 24rem;
  font-size: 0.75rem;
}

.tt-setup-row .tt-check-hint {
  font-size: 0.6875rem;
}

/* ---- The timeline ----
   The categorical palette in its fixed order, each step chosen for its
   theme's surface (light-dark, as the app's own tokens are). Light mode's
   orange, aqua, yellow and pink sit under 3:1 on white, so a colour never
   names an app alone: the legend names every one, hovering says it too. */

.tt-timeline {
  --tt-c1: light-dark(#257de0, #338ced);
  --tt-c2: light-dark(#f47230, #e76624);
  --tt-c3: light-dark(#00b894, #00a888);
  --tt-c4: light-dark(#f2a600, #d28e05);
  --tt-c5: light-dark(#ee7fac, #e24d8b);
  --tt-c6: light-dark(#008a17, #0aac23);
  --tt-c7: light-dark(#6a4ce2, #9887ef);
  --tt-other: light-dark(#b4b8bf, #5a5d63);
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.tt-track {
  position: relative;
  height: 2rem;
  background: var(--surface-1);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  cursor: crosshair;
}

.tt-span {
  position: absolute;
  top: 3px;
  bottom: 3px;
  min-width: 1px;
  border-radius: 2px;
  /* A hair of surface between two stretches that touch. */
  box-shadow: inset -1px 0 0 var(--surface-1);
}

.tt-span-hover {
  top: 0;
  bottom: 0;
  box-shadow: 0 0 0 2px var(--surface-0);
  z-index: 1;
}

[data-slot="1"] { background: var(--tt-c1); }
[data-slot="2"] { background: var(--tt-c2); }
[data-slot="3"] { background: var(--tt-c3); }
[data-slot="4"] { background: var(--tt-c4); }
[data-slot="5"] { background: var(--tt-c5); }
[data-slot="6"] { background: var(--tt-c6); }
[data-slot="7"] { background: var(--tt-c7); }
[data-slot="other"] { background: var(--tt-other); }

.tt-tip {
  position: absolute;
  top: calc(100% + 6px);
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 12rem;
  max-width: 24rem;
  padding: 0.45rem 0.6rem;
  font-size: 0.75rem;
  color: var(--text-1);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
  pointer-events: none;
  transform: translateX(-0.75rem);
}

.tt-tip-left {
  transform: translateX(calc(-100% + 0.75rem));
}

.tt-tip-time {
  color: var(--text-2);
  font-variant-numeric: tabular-nums;
}

.tt-tip-app {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-weight: 500;
}

.tt-tip-title {
  color: var(--text-2);
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.tt-ticks {
  position: relative;
  height: 1rem;
  font-size: 0.68rem;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}

.tt-ticks > span {
  position: absolute;
  transform: translateX(-50%);
}

.tt-ticks > span:first-child {
  transform: none;
}

.tt-ticks > span:last-child {
  transform: translateX(-100%);
}

.tt-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.75rem;
  color: var(--text-2);
}

.tt-legend > li {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
}

.tt-legend-app {
  color: var(--text-1);
  max-width: 14rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tt-legend-time {
  font-variant-numeric: tabular-nums;
}

.tt-swatch {
  flex: none;
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 2px;
}
`;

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
var featurePath = m2.featurePath;
var fetchConfluenceTokens = m2.fetchConfluenceTokens;
var markText = m2.markText;
var normalizeJiraBase = m2.normalizeJiraBase;
var normalizeQtestBase = m2.normalizeQtestBase;
var parseModuleUrl = m2.parseModuleUrl;
var pauseSecondsFromDraft = m2.pauseSecondsFromDraft;
var postConfluencePublish = m2.postConfluencePublish;
var sameQtestBase = m2.sameQtestBase;
var slugify = m2.slugify;
var toast = m2.toast;
var useAppDialog = m2.useAppDialog;
var useFocusTrap = m2.useFocusTrap;

// plugins/time-tracking/src/route.ts
var TIME_PATH = "time-tracking";
function parseTimeRoute(pathname) {
  const segs = pathname.split("/").filter(Boolean);
  if (segs[0] !== TIME_PATH || segs.length > 2)
    return null;
  if (segs[1] === undefined)
    return { day: null };
  return isDay(segs[1]) ? { day: segs[1] } : null;
}
function timePath(view) {
  return view.day ? `/${TIME_PATH}/${view.day}` : `/${TIME_PATH}`;
}
function taskHref(fileName) {
  const stem = fileName.replace(/^tasks\//, "").replace(/\.md$/, "");
  return `/tasks/${stem.split("/").map(encodeURIComponent).join("/")}`;
}

// plugins/time-tracking/src/ui/store.ts
var ROUTE = "/api/time-tracking";
var EMPTY = { reports: {}, errors: {}, loading: {}, status: null, linkedDays: [], run: null };
var state = EMPTY;
var listeners = new Set;
function set(next) {
  state = next;
  for (const l of listeners)
    l();
}
var subscribe = (l) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
function useTime() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
function timeState() {
  return state;
}
async function call(path, init) {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers ?? {} }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}
var without = (record, key) => {
  const { [key]: _gone, ...rest } = record;
  return rest;
};
function putReport(report) {
  set({
    ...state,
    reports: { ...state.reports, [report.day]: report },
    errors: without(state.errors, report.day),
    loading: without(state.loading, report.day)
  });
}
var dayRoute = (day) => `${ROUTE}/days/${day}`;
var time = {
  subscribe,
  async loadDay(day) {
    if (state.loading[day])
      return;
    set({ ...state, loading: { ...state.loading, [day]: true } });
    try {
      putReport(await call(dayRoute(day)));
    } catch (e) {
      set({
        ...state,
        errors: { ...state.errors, [day]: e.message },
        loading: without(state.loading, day)
      });
    }
  },
  async loadStatus() {
    try {
      const status = await call(`${ROUTE}/status`);
      set({ ...state, status });
    } catch {}
  },
  async loadDays() {
    try {
      const { days } = await call(`${ROUTE}/days`);
      set({ ...state, linkedDays: days });
    } catch {}
  },
  async infer(day) {
    if (state.run)
      return;
    set({ ...state, run: { day, decided: 0, stopping: false } });
    let decided = 0;
    try {
      for (;; ) {
        const step = await call(`${dayRoute(day)}/infer`, { method: "POST" });
        decided += step.decided;
        putReport(step.report);
        const run = timeState().run;
        if (!run || run.stopping || step.decided === 0 || step.report.pending === 0)
          break;
        set({ ...state, run: { ...run, decided } });
      }
      if (decided === 0)
        toast.success("Every activity is decided already.");
    } catch (e) {
      toast.error(e.message);
    } finally {
      set({ ...state, run: null });
      time.loadDays();
    }
  },
  stop() {
    if (state.run)
      set({ ...state, run: { ...state.run, stopping: true } });
  },
  async link(day, activity, task) {
    await time.change(day, `${dayRoute(day)}/link`, "PUT", { ...activity, task });
  },
  async unlink(day, activity) {
    await time.change(day, `${dayRoute(day)}/link`, "DELETE", activity);
  },
  async forgetInferred(day) {
    await time.change(day, `${dayRoute(day)}/links`, "DELETE");
  },
  async change(day, path, method, body) {
    try {
      putReport(await call(path, { method, ...body === undefined ? {} : { body: JSON.stringify(body) } }));
      time.loadDays();
    } catch (e) {
      toast.error(e.message);
      time.loadDay(day);
    }
  },
  reset() {
    set(EMPTY);
  }
};
async function fetchSettings() {
  try {
    return (await call(`${ROUTE}/settings`)).settings;
  } catch {
    return null;
  }
}
async function saveSettings(patch) {
  return (await call(`${ROUTE}/settings`, { method: "PUT", body: JSON.stringify(patch) })).settings;
}

// plugins/time-tracking/src/ui/setupStore.ts
var EMPTY2 = { view: null, validation: null, checking: false, watching: false, gaveUp: false };
var pace = { install: 700, check: 2000, giveUpAfter: 10 * 60000 };
var state2 = EMPTY2;
var turn = 0;
var listeners2 = new Set;
function set2(next) {
  state2 = next;
  for (const l of listeners2)
    l();
}
var subscribe2 = (l) => {
  listeners2.add(l);
  return () => {
    listeners2.delete(l);
  };
};
function useSetup() {
  return useSyncExternalStore(subscribe2, () => state2, () => state2);
}
var sleep = (ms) => new Promise((done) => setTimeout(done, ms));
var busy = (view) => !!view && INSTALL_BUSY.includes(view.phase);
var PASSED = "ActivityWatch is running and recording window titles.";
function readable(validation) {
  const passed = (id) => validation.checks.find((c) => c.id === id)?.ok === true;
  return passed("server") && passed("window");
}
async function follow(onReady) {
  const mine = ++turn;
  while (busy(state2.view)) {
    await sleep(pace.install);
    if (mine !== turn)
      return;
    try {
      const view = await call(`${ROUTE}/install`);
      if (mine !== turn)
        return;
      set2({ ...state2, view });
    } catch {}
  }
  if (state2.view?.phase === "started")
    await setup.watch(onReady);
}
var setup = {
  subscribe: subscribe2,
  async load(onReady) {
    try {
      const view = await call(`${ROUTE}/install`);
      set2({ ...state2, view });
      if (busy(view) && !state2.watching)
        follow(onReady);
    } catch {}
  },
  async install(onReady) {
    if (busy(state2.view))
      return;
    try {
      const view = await call(`${ROUTE}/install`, { method: "POST" });
      set2({ ...state2, view, gaveUp: false });
      await follow(onReady);
    } catch (e) {
      toast.error(e.message);
    }
  },
  async check(onReady) {
    if (state2.checking)
      return false;
    set2({ ...state2, checking: true });
    try {
      const validation = await call(`${ROUTE}/check`);
      set2({ ...state2, validation, checking: false, gaveUp: false });
      if (onReady && readable(validation))
        onReady();
      if (onReady && validation.ok)
        toast.success(PASSED);
      return validation.ok;
    } catch {
      set2({ ...state2, checking: false });
      return false;
    }
  },
  async watch(onReady) {
    const mine = ++turn;
    const until = Date.now() + pace.giveUpAfter;
    let told = false;
    set2({ ...state2, watching: true, gaveUp: false });
    for (;; ) {
      try {
        const validation = await call(`${ROUTE}/check`);
        if (mine !== turn)
          return;
        set2({ ...state2, validation });
        if (!told && readable(validation)) {
          told = true;
          onReady?.();
        }
        if (validation.ok) {
          set2({ ...state2, watching: false });
          toast.success(PASSED);
          return;
        }
      } catch {
        if (mine !== turn)
          return;
      }
      if (Date.now() >= until) {
        set2({ ...state2, watching: false, gaveUp: true });
        return;
      }
      await sleep(pace.check);
      if (mine !== turn)
        return;
    }
  },
  stop() {
    turn++;
    if (state2.watching)
      set2({ ...state2, watching: false });
  },
  reset() {
    turn++;
    set2(EMPTY2);
  }
};

// specdriven-shim:react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/time-tracking/src/ui/Setup.tsx
function installNote(view) {
  if (view.installed)
    return `ActivityWatch is on this computer (${view.installed}) but is not answering. This starts it.`;
  const size = view.sizeBytes ? ` (${formatMegabytes(view.sizeBytes)})` : "";
  const fetched = `This downloads ActivityWatch ${view.version}${size} from github.com/ActivityWatch and opens it only if it is the release this plugin was checked against`;
  return view.kind === "app" ? `${fetched}, then puts it in Applications and starts it.` : `${fetched}, then opens its installer for you to go through.`;
}
function progressLine(view) {
  switch (view.phase) {
    case "downloading":
      return view.totalBytes ? `Downloading ActivityWatch ${view.version}… ${formatMegabytes(view.receivedBytes ?? 0)} of ${formatMegabytes(view.totalBytes)}` : `Downloading ActivityWatch ${view.version}…`;
    case "installing":
      return "Putting ActivityWatch in Applications…";
    case "starting":
      return view.kind === "installer" ? "Opening ActivityWatch’s installer…" : "Starting ActivityWatch…";
    default:
      return null;
  }
}
function serverDown(validation) {
  return validation?.checks.find((c) => c.id === "server")?.ok === false;
}
function waitingLine(store) {
  if (store.gaveUp)
    return "Still not recording. Check again once the lines below are seen to.";
  if (!store.watching)
    return null;
  if (store.view?.phase === "started" && store.view.kind === "installer" && serverDown(store.validation)) {
    return "Go through ActivityWatch’s installer, then start ActivityWatch if it does not start by itself. Checking every few seconds…";
  }
  return "Waiting for ActivityWatch to record… checking every few seconds.";
}
function CheckLine({ check }) {
  const state = check.ok === null ? "waiting" : check.ok ? "ok" : "failed";
  const Icon = check.ok === null ? Circle : check.ok ? Check : X;
  const said = state === "ok" ? "Passed" : state === "failed" ? "Failed" : "Not checked yet";
  return /* @__PURE__ */ jsxs("li", {
    className: `tt-check tt-check-${state}`,
    children: [
      /* @__PURE__ */ jsx(Icon, {
        size: 13,
        role: "img",
        "aria-label": said
      }),
      /* @__PURE__ */ jsxs("span", {
        children: [
          /* @__PURE__ */ jsx("span", {
            className: "tt-check-label",
            children: check.label
          }),
          check.hint && /* @__PURE__ */ jsx("span", {
            className: "tt-check-hint",
            children: check.hint
          })
        ]
      })
    ]
  });
}
function SetupChecks({ validation }) {
  if (!validation)
    return null;
  return /* @__PURE__ */ jsx("ul", {
    className: "tt-checks",
    "aria-label": "ActivityWatch checks",
    children: validation.checks.map((check) => /* @__PURE__ */ jsx(CheckLine, {
      check
    }, check.id))
  });
}
function SetupActions({ store, onReady }) {
  const { view, validation } = store;
  if (!view)
    return null;
  const installing = INSTALL_BUSY.includes(view.phase);
  const offer = view.supported && serverDown(validation) && !installing && !store.watching;
  return /* @__PURE__ */ jsxs("div", {
    className: "tt-setup-actions",
    children: [
      offer && /* @__PURE__ */ jsxs("button", {
        type: "button",
        className: "btn btn-primary",
        onClick: () => void setup.install(onReady),
        children: [
          view.installed ? /* @__PURE__ */ jsx(Play, {
            size: 13,
            "aria-hidden": "true"
          }) : /* @__PURE__ */ jsx(Download, {
            size: 13,
            "aria-hidden": "true"
          }),
          view.installed ? "Start ActivityWatch" : "Install ActivityWatch"
        ]
      }),
      store.watching ? /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "btn btn-secondary",
        onClick: () => setup.stop(),
        children: "Stop checking"
      }) : /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "btn btn-secondary",
        disabled: installing || store.checking,
        onClick: () => void setup.check(onReady),
        children: store.checking ? "Checking…" : "Check ActivityWatch"
      })
    ]
  });
}
function SetupNote({ store }) {
  const { view, validation } = store;
  if (!view)
    return null;
  const progress = progressLine(view);
  const waiting = waitingLine(store);
  const down = serverDown(validation);
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      progress && /* @__PURE__ */ jsxs("p", {
        className: "tt-progress",
        role: "status",
        children: [
          /* @__PURE__ */ jsx(Download, {
            size: 13,
            "aria-hidden": "true"
          }),
          " ",
          progress
        ]
      }),
      view.phase === "failed" && /* @__PURE__ */ jsxs("p", {
        className: "error",
        children: [
          view.error,
          " ",
          /* @__PURE__ */ jsxs("a", {
            href: view.page,
            target: "_blank",
            rel: "noreferrer",
            children: [
              "Get ActivityWatch ",
              view.version,
              " yourself"
            ]
          })
        ]
      }),
      waiting && /* @__PURE__ */ jsx("p", {
        className: "hint",
        role: "status",
        children: waiting
      }),
      !progress && !store.watching && down && view.supported && /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: installNote(view)
      }),
      !progress && down && !view.supported && /* @__PURE__ */ jsxs("p", {
        className: "hint",
        children: [
          "The plugin does not install ActivityWatch on this kind of computer.",
          " ",
          /* @__PURE__ */ jsxs("a", {
            href: view.page,
            target: "_blank",
            rel: "noreferrer",
            children: [
              "Get ActivityWatch ",
              view.version
            ]
          }),
          ", start it, then check again."
        ]
      })
    ]
  });
}
function ActivityWatchSetup({ onReady }) {
  const store = useSetup();
  useEffect(() => {
    setup.load(onReady);
    setup.check();
    return () => setup.stop();
  }, []);
  return /* @__PURE__ */ jsxs("div", {
    className: "tt-setup",
    children: [
      /* @__PURE__ */ jsx(SetupNote, {
        store
      }),
      /* @__PURE__ */ jsx(SetupActions, {
        store,
        onReady
      }),
      /* @__PURE__ */ jsx(SetupChecks, {
        validation: store.validation
      })
    ]
  });
}

// plugins/time-tracking/src/ui/Timeline.tsx
var COLOURED_APPS = 7;
var OTHER = "Other";
var HOUR = 3600000;
var two2 = (n) => String(n).padStart(2, "0");
function clock(ms) {
  const d = new Date(ms);
  return `${two2(d.getHours())}:${two2(d.getMinutes())}`;
}
function appTotals(spans) {
  const totals = new Map;
  for (const s of spans)
    totals.set(s.app, (totals.get(s.app) ?? 0) + (s.end - s.start) / 1000);
  return [...totals].map(([app, seconds]) => ({ app, seconds })).sort((a, b) => b.seconds - a.seconds || a.app.localeCompare(b.app));
}
function timelineRange(spans) {
  if (spans.length === 0)
    return null;
  const first = new Date(Math.min(...spans.map((s) => s.start)));
  first.setMinutes(0, 0, 0);
  const last = new Date(Math.max(...spans.map((s) => s.end)));
  if (last.getMinutes() !== 0 || last.getSeconds() !== 0 || last.getMilliseconds() !== 0) {
    last.setMinutes(0, 0, 0);
    last.setTime(last.getTime() + HOUR);
  }
  const from = first.getTime();
  const to = Math.max(last.getTime(), from + HOUR);
  const hours = Math.round((to - from) / HOUR);
  const step = hours <= 12 ? 1 : hours <= 24 ? 2 : 3;
  const ticks = [];
  for (let h = 0;h <= hours; h += step)
    ticks.push(from + h * HOUR);
  return { from, to, ticks };
}
function Timeline({ spans }) {
  const [hover, setHover] = useState(null);
  const range = timelineRange(spans);
  if (!range)
    return null;
  const totals = appTotals(spans);
  const coloured = totals.slice(0, COLOURED_APPS).map((t) => t.app);
  const slot = (app) => {
    const i = coloured.indexOf(app);
    return i === -1 ? "other" : String(i + 1);
  };
  const others = totals.slice(COLOURED_APPS);
  const legend = [
    ...totals.slice(0, COLOURED_APPS).map((t) => ({ ...t, slot: slot(t.app) })),
    ...others.length > 0 ? [{ app: others.length === 1 ? others[0].app : `${OTHER} (${others.length} apps)`, seconds: others.reduce((s, t) => s + t.seconds, 0), slot: "other" }] : []
  ];
  const width = range.to - range.from;
  const pos = (ms) => (ms - range.from) / width * 100;
  const track = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    const at = range.from + x * width;
    const slack = 4 / box.width * width;
    let best = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const s of spans) {
      const distance = at < s.start ? s.start - at : at > s.end ? at - s.end : 0;
      if (distance < bestDistance) {
        best = s;
        bestDistance = distance;
      }
    }
    setHover(best && bestDistance <= slack ? { span: best, x } : null);
  };
  return /* @__PURE__ */ jsxs("section", {
    className: "tt-timeline",
    "aria-label": "Timeline",
    children: [
      /* @__PURE__ */ jsxs("div", {
        className: "tt-track",
        role: "img",
        "aria-label": `From ${clock(range.from)} to ${clock(range.to)}: ${legend.map((l) => `${l.app} ${formatDuration(l.seconds)}`).join(", ")}`,
        onMouseMove: track,
        onMouseLeave: () => setHover(null),
        children: [
          spans.map((s) => /* @__PURE__ */ jsx("span", {
            className: `tt-span${hover?.span === s ? " tt-span-hover" : ""}`,
            "data-slot": slot(s.app),
            style: { left: `${pos(s.start)}%`, width: `${Math.max(0, pos(s.end) - pos(s.start))}%` }
          }, s.start)),
          hover && /* @__PURE__ */ jsxs("div", {
            className: `tt-tip${hover.x > 0.6 ? " tt-tip-left" : ""}`,
            role: "tooltip",
            style: { left: `${hover.x * 100}%` },
            children: [
              /* @__PURE__ */ jsxs("span", {
                className: "tt-tip-time",
                children: [
                  clock(hover.span.start),
                  "–",
                  clock(hover.span.end),
                  " · ",
                  formatDuration((hover.span.end - hover.span.start) / 1000)
                ]
              }),
              /* @__PURE__ */ jsxs("span", {
                className: "tt-tip-app",
                children: [
                  /* @__PURE__ */ jsx("span", {
                    className: "tt-swatch",
                    "data-slot": slot(hover.span.app),
                    "aria-hidden": "true"
                  }),
                  hover.span.app
                ]
              }),
              hover.span.title && /* @__PURE__ */ jsx("span", {
                className: "tt-tip-title",
                children: hover.span.title
              })
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx("div", {
        className: "tt-ticks",
        "aria-hidden": "true",
        children: range.ticks.map((t) => /* @__PURE__ */ jsx("span", {
          style: { left: `${pos(t)}%` },
          children: clock(t)
        }, t))
      }),
      /* @__PURE__ */ jsx("ul", {
        className: "tt-legend",
        "aria-label": "Apps",
        children: legend.map((l) => /* @__PURE__ */ jsxs("li", {
          children: [
            /* @__PURE__ */ jsx("span", {
              className: "tt-swatch",
              "data-slot": l.slot,
              "aria-hidden": "true"
            }),
            /* @__PURE__ */ jsx("span", {
              className: "tt-legend-app",
              children: l.app
            }),
            /* @__PURE__ */ jsx("span", {
              className: "tt-legend-time",
              children: formatDuration(l.seconds)
            })
          ]
        }, l.app))
      })
    ]
  });
}

// plugins/time-tracking/src/ui/TimePane.tsx
var TITLE = "Time tracking";
var RECENT_DAYS = 14;
function spaClick(e, go) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
    return;
  e.preventDefault();
  go();
}
var UNDECIDED = "";
var NO_TASK = "none";
function taskGroups(tasks) {
  const groups = new Map;
  for (const task of tasks) {
    const key = task.project ?? null;
    groups.set(key, [...groups.get(key) ?? [], task]);
  }
  return [...groups].map(([project, list]) => ({ project, tasks: list })).sort((a, b) => Number(a.project !== null) - Number(b.project !== null));
}
var optionLabel = (task) => task.done ? `${task.name} (done)` : task.name;
function TaskPicker({
  day,
  activity,
  tasks,
  tasksOn,
  disabled
}) {
  const link = activity.link;
  const value = !link ? UNDECIDED : link.task === null ? NO_TASK : link.task;
  const gone = link?.task && !tasks.some((t) => t.fileName === link.task) ? link.task : null;
  const pick = (next) => {
    const ref = { app: activity.app, title: activity.title };
    if (next === UNDECIDED)
      time.unlink(day, ref);
    else
      time.link(day, ref, next === NO_TASK ? null : next);
  };
  return /* @__PURE__ */ jsxs("select", {
    className: `tt-picker${value === UNDECIDED ? " tt-picker-undecided" : ""}`,
    "aria-label": `Task for ${activity.app}${activity.title ? `: ${activity.title}` : ""}`,
    value,
    disabled,
    onChange: (e) => pick(e.target.value),
    children: [
      /* @__PURE__ */ jsx("option", {
        value: UNDECIDED,
        children: "Not decided"
      }),
      /* @__PURE__ */ jsx("option", {
        value: NO_TASK,
        children: "No task"
      }),
      gone && /* @__PURE__ */ jsxs("option", {
        value: gone,
        children: [
          gone.replace(/^tasks\//, "").replace(/\.md$/, ""),
          tasksOn ? " (no longer a task)" : ""
        ]
      }),
      taskGroups(tasks).map(({ project, tasks: list }) => project === null ? list.map((t) => /* @__PURE__ */ jsx("option", {
        value: t.fileName,
        children: optionLabel(t)
      }, t.fileName)) : /* @__PURE__ */ jsx("optgroup", {
        label: project,
        children: list.map((t) => /* @__PURE__ */ jsx("option", {
          value: t.fileName,
          children: optionLabel(t)
        }, t.fileName))
      }, project))
    ]
  });
}
function Stat({ label, seconds, hint }) {
  return /* @__PURE__ */ jsxs("div", {
    className: "tt-stat",
    children: [
      /* @__PURE__ */ jsx("span", {
        className: "tt-stat-value",
        children: formatDuration(seconds)
      }),
      /* @__PURE__ */ jsx("span", {
        className: "tt-stat-label",
        children: label
      }),
      hint && /* @__PURE__ */ jsx("span", {
        className: "tt-stat-hint",
        children: hint
      })
    ]
  });
}
function TaskTotals({ tasks, total }) {
  const longest = Math.max(1, ...tasks.map((t) => t.seconds));
  return /* @__PURE__ */ jsx("ul", {
    className: "tt-tasks",
    children: tasks.map((task) => /* @__PURE__ */ jsxs("li", {
      className: "tt-task",
      children: [
        /* @__PURE__ */ jsxs("span", {
          className: "tt-task-head",
          children: [
            task.missing ? /* @__PURE__ */ jsx("span", {
              className: "tt-task-name",
              children: task.name
            }) : /* @__PURE__ */ jsx("a", {
              className: "tt-task-name",
              href: taskHref(task.fileName),
              children: task.name
            }),
            task.project && /* @__PURE__ */ jsx("span", {
              className: "tt-chip",
              children: task.project
            }),
            task.done && /* @__PURE__ */ jsx("span", {
              className: "tt-chip",
              children: "Done"
            }),
            task.missing && /* @__PURE__ */ jsx("span", {
              className: "tt-chip tt-chip-warn",
              children: "No longer a task"
            }),
            /* @__PURE__ */ jsx("span", {
              className: "tt-task-time",
              children: formatDuration(task.seconds)
            })
          ]
        }),
        /* @__PURE__ */ jsx("span", {
          className: "tt-bar",
          "aria-hidden": "true",
          children: /* @__PURE__ */ jsx("span", {
            style: { width: `${Math.max(2, Math.round(task.seconds / longest * 100))}%` }
          })
        }),
        /* @__PURE__ */ jsxs("span", {
          className: "tt-task-sub",
          children: [
            task.activities === 1 ? "1 activity" : `${task.activities} activities`,
            total > 0 && ` · ${Math.round(task.seconds / total * 100)}% of the day`,
            task.estimate !== undefined && ` · estimated ${formatDuration(task.estimate * 60)}`
          ]
        })
      ]
    }, task.fileName))
  });
}
var AFK_STUCK_NOTE = "ActivityWatch’s AFK watcher saw nobody at the keyboard all day while the window in front kept changing, so it is stuck and was left out: the day counts every window that was in front, except the lock screen.";
function linkingNote(report, status) {
  if (!report.tasksOn)
    return "Tasks is switched off. Switch it on in Settings → Plugins to link activities to tasks.";
  if (report.taskList.length === 0)
    return "There are no tasks to link to yet. Add one on the Tasks tab.";
  if (status && !status.lmStudio.ok && report.pending > 0) {
    return `${status.lmStudio.error ?? "LM Studio is not answering."} You can still link activities by hand below.`;
  }
  return null;
}
function DayBody({ report, status, busy }) {
  const note = linkingNote(report, status);
  const inferred = report.activities.filter((a) => a.link?.source === "inferred").length;
  if (report.total === 0) {
    return /* @__PURE__ */ jsx("p", {
      className: "empty",
      children: "ActivityWatch recorded nothing on this day."
    });
  }
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      report.afk === "stuck" && /* @__PURE__ */ jsx("p", {
        className: "hint tt-afk-note",
        children: AFK_STUCK_NOTE
      }),
      /* @__PURE__ */ jsx(Timeline, {
        spans: report.timeline
      }),
      /* @__PURE__ */ jsxs("section", {
        className: "tt-stats",
        "aria-label": "The day",
        children: [
          /* @__PURE__ */ jsx(Stat, {
            label: "At the computer",
            seconds: report.total
          }),
          /* @__PURE__ */ jsx(Stat, {
            label: "Linked to tasks",
            seconds: report.linked
          }),
          /* @__PURE__ */ jsx(Stat, {
            label: "Not linked",
            seconds: Math.max(0, report.total - report.linked),
            ...report.pending > 0 ? { hint: `${report.pending} not decided yet` } : {}
          })
        ]
      }),
      note && /* @__PURE__ */ jsx("p", {
        className: "hint tt-note",
        children: note
      }),
      /* @__PURE__ */ jsxs("section", {
        "aria-label": "Time per task",
        children: [
          /* @__PURE__ */ jsx("h2", {
            className: "tt-heading",
            children: "Time per task"
          }),
          report.tasks.length > 0 ? /* @__PURE__ */ jsx(TaskTotals, {
            tasks: report.tasks,
            total: report.total
          }) : /* @__PURE__ */ jsxs("p", {
            className: "empty",
            children: [
              "No activity is linked to a task yet.",
              report.tasksOn && report.taskList.length > 0 && " “Link to tasks” asks the model in LM Studio which task each activity was work on."
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsxs("section", {
        "aria-label": "Activities",
        children: [
          /* @__PURE__ */ jsxs("div", {
            className: "tt-heading-row",
            children: [
              /* @__PURE__ */ jsx("h2", {
                className: "tt-heading",
                children: "Activities"
              }),
              inferred > 0 && /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn btn-ghost",
                disabled: busy,
                onClick: () => void time.forgetInferred(report.day),
                children: "Forget the model’s links"
              })
            ]
          }),
          /* @__PURE__ */ jsxs("table", {
            className: "tt-table",
            children: [
              /* @__PURE__ */ jsx("thead", {
                children: /* @__PURE__ */ jsxs("tr", {
                  children: [
                    /* @__PURE__ */ jsx("th", {
                      scope: "col",
                      children: "Activity"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      scope: "col",
                      className: "tt-col-time",
                      children: "Time"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      scope: "col",
                      className: "tt-col-task",
                      children: "Task"
                    })
                  ]
                })
              }),
              /* @__PURE__ */ jsx("tbody", {
                children: report.activities.map((activity) => /* @__PURE__ */ jsxs("tr", {
                  children: [
                    /* @__PURE__ */ jsxs("td", {
                      className: "tt-activity",
                      children: [
                        /* @__PURE__ */ jsx("span", {
                          className: "tt-app",
                          children: activity.app
                        }),
                        /* @__PURE__ */ jsx("span", {
                          className: "tt-title",
                          title: activity.title,
                          children: activity.title || "(no title)"
                        })
                      ]
                    }),
                    /* @__PURE__ */ jsx("td", {
                      className: "tt-col-time",
                      children: formatDuration(activity.seconds)
                    }),
                    /* @__PURE__ */ jsx("td", {
                      className: "tt-col-task",
                      children: /* @__PURE__ */ jsxs("span", {
                        className: "tt-link",
                        children: [
                          /* @__PURE__ */ jsx(TaskPicker, {
                            day: report.day,
                            activity,
                            tasks: report.taskList,
                            tasksOn: report.tasksOn,
                            disabled: busy
                          }),
                          activity.link?.source === "inferred" ? /* @__PURE__ */ jsx(Tooltip, {
                            label: activity.link.reason ? `The model: ${activity.link.reason}` : "Linked by the model",
                            children: /* @__PURE__ */ jsx("span", {
                              className: "tt-by",
                              role: "img",
                              "aria-label": "Linked by the model",
                              children: /* @__PURE__ */ jsx(Sparkles, {
                                size: 13,
                                "aria-hidden": "true"
                              })
                            })
                          }) : /* @__PURE__ */ jsx("span", {
                            className: "tt-by",
                            "aria-hidden": "true"
                          })
                        ]
                      })
                    })
                  ]
                }, `${activity.app}
${activity.title}`))
              })
            ]
          }),
          report.short.count > 0 && /* @__PURE__ */ jsxs("p", {
            className: "hint tt-short",
            children: [
              report.short.count === 1 ? "1 shorter activity" : `${report.short.count} shorter activities`,
              ", ",
              formatDuration(report.short.seconds),
              " ",
              "together, are not listed and count as not linked."
            ]
          })
        ]
      })
    ]
  });
}
function TimePane({ day, onNavigate, today = dayOf(new Date) }) {
  const store = useTime();
  useEffect(() => {
    time.loadDay(day);
  }, [day]);
  useEffect(() => {
    time.loadStatus();
    time.loadDays();
  }, []);
  const report = store.reports[day];
  const error = store.errors[day];
  const running = store.run?.day === day ? store.run : null;
  const { validation } = useSetup();
  const setupOpen = !!validation && !validation.ok || day === today && report?.total === 0;
  const go = (to) => onNavigate(to === today ? null : to, { push: true });
  const canLink = !!report && report.tasksOn && report.taskList.length > 0 && report.pending > 0 && !store.run;
  return /* @__PURE__ */ jsxs("div", {
    className: "app-page tt-pane",
    children: [
      /* @__PURE__ */ jsxs("header", {
        className: "editor-bar page-header",
        children: [
          /* @__PURE__ */ jsx(Breadcrumbs, {
            items: [{ label: TITLE }],
            tail: /* @__PURE__ */ jsx("span", {
              className: "crumb current plain",
              children: dayLabel(day, today)
            })
          }),
          /* @__PURE__ */ jsxs("div", {
            className: "editor-actions page-actions",
            children: [
              /* @__PURE__ */ jsx(Tooltip, {
                label: "The day before",
                children: /* @__PURE__ */ jsx("button", {
                  type: "button",
                  className: "ibtn",
                  "aria-label": "The day before",
                  onClick: () => go(shiftDay(day, -1)),
                  children: /* @__PURE__ */ jsx(ChevronLeft, {
                    size: 15,
                    "aria-hidden": "true"
                  })
                })
              }),
              /* @__PURE__ */ jsx(Tooltip, {
                label: "The day after",
                children: /* @__PURE__ */ jsx("button", {
                  type: "button",
                  className: "ibtn",
                  "aria-label": "The day after",
                  disabled: day >= today,
                  onClick: () => go(shiftDay(day, 1)),
                  children: /* @__PURE__ */ jsx(ChevronRight, {
                    size: 15,
                    "aria-hidden": "true"
                  })
                })
              }),
              /* @__PURE__ */ jsx(Tooltip, {
                label: "Read the day again",
                children: /* @__PURE__ */ jsx("button", {
                  type: "button",
                  className: "ibtn",
                  "aria-label": "Read the day again",
                  disabled: !!store.loading[day] || !!running,
                  onClick: () => {
                    time.loadDay(day);
                    time.loadStatus();
                  },
                  children: /* @__PURE__ */ jsx(RefreshCw, {
                    size: 14,
                    "aria-hidden": "true"
                  })
                })
              }),
              running ? /* @__PURE__ */ jsxs("button", {
                type: "button",
                className: "btn btn-secondary",
                disabled: running.stopping,
                onClick: () => time.stop(),
                children: [
                  /* @__PURE__ */ jsx(Square, {
                    size: 13,
                    "aria-hidden": "true"
                  }),
                  " ",
                  running.stopping ? "Stopping…" : "Stop"
                ]
              }) : /* @__PURE__ */ jsxs("button", {
                type: "button",
                className: "btn btn-primary",
                disabled: !canLink,
                onClick: () => void time.infer(day),
                children: [
                  /* @__PURE__ */ jsx(Sparkles, {
                    size: 14,
                    "aria-hidden": "true"
                  }),
                  " Link to tasks"
                ]
              })
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx("div", {
        className: "app-page-body",
        children: /* @__PURE__ */ jsxs("div", {
          className: "tt-content",
          children: [
            running && /* @__PURE__ */ jsxs("p", {
              className: "tt-progress",
              role: "status",
              children: [
                /* @__PURE__ */ jsx(Sparkles, {
                  size: 13,
                  "aria-hidden": "true"
                }),
                " Asking ",
                store.status?.lmStudio.model ?? "the model",
                " which task each activity was work on…",
                " ",
                report ? `${report.pending} to go.` : ""
              ]
            }),
            (error || setupOpen) && /* @__PURE__ */ jsxs("div", {
              className: "tt-problem",
              children: [
                error && /* @__PURE__ */ jsx("p", {
                  className: "error",
                  children: error
                }),
                error && /* @__PURE__ */ jsx("p", {
                  className: "hint",
                  children: "The day’s activity is read from ActivityWatch on this computer, which has to be running; its address is in Settings → Time tracking."
                }),
                /* @__PURE__ */ jsx(ActivityWatchSetup, {
                  onReady: () => {
                    time.loadDay(day);
                    time.loadStatus();
                  }
                }, day)
              ]
            }),
            report ? /* @__PURE__ */ jsx(DayBody, {
              report,
              status: store.status,
              busy: !!store.run
            }) : !error && /* @__PURE__ */ jsx(PageSkeleton, {
              cards: 2
            })
          ]
        })
      })
    ]
  });
}
function sidebarDays(today, linked, active) {
  const days = new Set(recentDays(today, RECENT_DAYS));
  for (const { day } of linked)
    days.add(day);
  if (active)
    days.add(active);
  return [...days].sort((a, b) => b.localeCompare(a));
}
function TimeSidebar({ active, onNavigate, today = dayOf(new Date) }) {
  const store = useTime();
  useEffect(() => {
    time.loadDays();
  }, []);
  const linked = new Map(store.linkedDays.map((d) => [d.day, d.linked]));
  const go = (day) => onNavigate(day === today ? null : day, { push: true });
  return /* @__PURE__ */ jsxs("div", {
    className: "side-panel page-list",
    role: "tabpanel",
    id: "side-panel-time-tracking",
    "aria-labelledby": "side-tab-time-tracking",
    children: [
      /* @__PURE__ */ jsx("div", {
        className: "sidebar-actions tt-jump",
        children: /* @__PURE__ */ jsx("input", {
          type: "date",
          "aria-label": "Go to a day",
          max: today,
          value: active ?? today,
          onChange: (e) => {
            if (isDay(e.target.value) && e.target.value <= today)
              go(e.target.value);
          }
        })
      }),
      /* @__PURE__ */ jsx("div", {
        className: "page-rows",
        children: sidebarDays(today, store.linkedDays, active).map((day) => {
          const report = store.reports[day];
          const count = linked.get(day) ?? 0;
          return /* @__PURE__ */ jsx("div", {
            className: "page-row",
            children: /* @__PURE__ */ jsxs("a", {
              href: timePath({ day: day === today ? null : day }),
              className: `page-entry tt-entry${day === active ? " active" : ""}`,
              "aria-current": day === active ? "page" : undefined,
              title: count > 0 ? `${count === 1 ? "1 activity" : `${count} activities`} linked to tasks` : undefined,
              onClick: (e) => spaClick(e, () => go(day)),
              children: [
                /* @__PURE__ */ jsx("span", {
                  className: `tt-dot${count > 0 ? " tt-dot-linked" : ""}`,
                  "aria-hidden": "true"
                }),
                /* @__PURE__ */ jsx("span", {
                  className: "tt-entry-name",
                  children: dayLabel(day, today)
                }),
                report && /* @__PURE__ */ jsx("span", {
                  className: "tt-entry-time",
                  children: formatDuration(report.total)
                })
              ]
            })
          }, day);
        })
      })
    ]
  });
}

// plugins/time-tracking/src/ui/TimeSettings.tsx
function serviceLine(name, state, detail) {
  if (!state)
    return `Checking ${name}…`;
  if (!state.ok)
    return state.error ?? `${name} is not answering.`;
  return `Answering${detail ? `: ${detail}` : "."}`;
}
function AddressField({ label, value, fallback, onSave }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    const next = draft.trim();
    if (next !== value)
      onSave(next);
    if (!next)
      setDraft(fallback);
  };
  return /* @__PURE__ */ jsx("input", {
    type: "text",
    "aria-label": label,
    spellCheck: false,
    placeholder: fallback,
    value: draft,
    onChange: (e) => setDraft(e.target.value),
    onBlur: commit,
    onKeyDown: (e) => {
      if (e.key === "Enter")
        e.currentTarget.blur();
    }
  });
}
function TimeSettings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [status, setStatus] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [seconds, setSeconds] = useState(String(DEFAULT_SETTINGS.minSeconds));
  const check = () => call(`${ROUTE}/status`).then(setStatus, () => setStatus(null));
  const installing = useSetup();
  useEffect(() => {
    let live = true;
    fetchSettings().then((kept) => {
      if (live && kept) {
        setSettings(kept);
        setSeconds(String(kept.minSeconds));
      }
    });
    check();
    setup.load(check);
    setup.check();
    return () => {
      live = false;
      setup.stop();
    };
  }, []);
  const save = (patch) => saveSettings(patch).then((kept) => {
    setSettings(kept);
    setSeconds(String(kept.minSeconds));
    check();
    setup.check();
  }, (e) => {
    toast.error(e.message);
    setSeconds(String(settings.minSeconds));
    setAttempt((n) => n + 1);
  });
  const commitSeconds = () => {
    const n = Number(seconds);
    if (seconds.trim() === "" || !Number.isFinite(n))
      return setSeconds(String(settings.minSeconds));
    const next = Math.min(MAX_MIN_SECONDS, Math.max(0, Math.round(n)));
    setSeconds(String(next));
    if (next !== settings.minSeconds)
      save({ minSeconds: next });
  };
  const aw = status?.activityWatch;
  const lm = status?.lmStudio;
  const models = lm?.models ?? [];
  const awDetail = [aw?.version ? `ActivityWatch ${aw.version}` : "", aw?.hostname ? `on ${aw.hostname}` : ""].filter(Boolean).join(" ");
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsxs("label", {
        className: "settings-row",
        children: [
          /* @__PURE__ */ jsxs("span", {
            className: "settings-row-label",
            children: [
              "ActivityWatch address",
              /* @__PURE__ */ jsxs("span", {
                className: "settings-row-hint",
                children: [
                  "ActivityWatch records which app and window is in front on this computer. The plugin reads a day from its window and AFK watchers and writes nothing to it. The default is ",
                  DEFAULT_SETTINGS.activityWatchUrl,
                  "."
                ]
              }),
              /* @__PURE__ */ jsx("span", {
                className: `settings-row-hint tt-service${aw && !aw.ok ? " tt-service-down" : ""}`,
                children: serviceLine("ActivityWatch", aw, awDetail)
              })
            ]
          }),
          /* @__PURE__ */ jsx(AddressField, {
            label: "ActivityWatch address",
            value: settings.activityWatchUrl,
            fallback: DEFAULT_SETTINGS.activityWatchUrl,
            onSave: (next) => void save({ activityWatchUrl: next })
          }, `aw-${attempt}`)
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "settings-row tt-setup-row",
        children: [
          /* @__PURE__ */ jsxs("div", {
            className: "settings-row-label",
            children: [
              "ActivityWatch on this computer",
              /* @__PURE__ */ jsx("span", {
                className: "settings-row-hint",
                children: "Whether ActivityWatch is running and recording window titles, which is what a day is read from. Where it is not there, the plugin can install it."
              }),
              /* @__PURE__ */ jsx(SetupNote, {
                store: installing
              }),
              /* @__PURE__ */ jsx(SetupChecks, {
                validation: installing.validation
              })
            ]
          }),
          /* @__PURE__ */ jsx(SetupActions, {
            store: installing,
            onReady: () => void check()
          })
        ]
      }),
      /* @__PURE__ */ jsxs("label", {
        className: "settings-row",
        children: [
          /* @__PURE__ */ jsxs("span", {
            className: "settings-row-label",
            children: [
              "LM Studio address",
              /* @__PURE__ */ jsxs("span", {
                className: "settings-row-hint",
                children: [
                  "The model that links activities to tasks runs in LM Studio, with its local server started. A day’s window titles and your tasks’ names and first lines are sent to this address and nowhere else. The default is ",
                  DEFAULT_SETTINGS.lmStudioUrl,
                  "."
                ]
              }),
              /* @__PURE__ */ jsx("span", {
                className: `settings-row-hint tt-service${lm && !lm.ok ? " tt-service-down" : ""}`,
                children: serviceLine("LM Studio", lm, lm?.model ? `asking ${lm.model}` : undefined)
              })
            ]
          }),
          /* @__PURE__ */ jsx(AddressField, {
            label: "LM Studio address",
            value: settings.lmStudioUrl,
            fallback: DEFAULT_SETTINGS.lmStudioUrl,
            onSave: (next) => void save({ lmStudioUrl: next })
          }, `lm-${attempt}`)
        ]
      }),
      /* @__PURE__ */ jsxs("label", {
        className: "settings-row",
        children: [
          /* @__PURE__ */ jsxs("span", {
            className: "settings-row-label",
            children: [
              "Model",
              /* @__PURE__ */ jsx("span", {
                className: "settings-row-hint",
                children: "Which of LM Studio’s models to ask. Left to LM Studio, it is the one that is loaded, or the first it lists. A model of 7B parameters or more links more reliably than a smaller one."
              })
            ]
          }),
          /* @__PURE__ */ jsxs("select", {
            "aria-label": "Model",
            value: settings.model,
            onChange: (e) => void save({ model: e.target.value }),
            children: [
              /* @__PURE__ */ jsx("option", {
                value: "",
                children: "Whichever LM Studio has loaded"
              }),
              settings.model && !models.includes(settings.model) && /* @__PURE__ */ jsxs("option", {
                value: settings.model,
                children: [
                  settings.model,
                  " (not in LM Studio now)"
                ]
              }),
              models.map((id) => /* @__PURE__ */ jsx("option", {
                value: id,
                children: id
              }, id))
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsxs("label", {
        className: "settings-row",
        children: [
          /* @__PURE__ */ jsxs("span", {
            className: "settings-row-label",
            children: [
              "Shortest activity listed (seconds)",
              /* @__PURE__ */ jsxs("span", {
                className: "settings-row-hint",
                children: [
                  "A window that was in front for less than this in a day is not listed and not sent to the model; its time counts as not linked. The default is ",
                  DEFAULT_SETTINGS.minSeconds,
                  "."
                ]
              })
            ]
          }),
          /* @__PURE__ */ jsx("input", {
            type: "number",
            "aria-label": "Shortest activity listed, in seconds",
            min: 0,
            max: MAX_MIN_SECONDS,
            step: 10,
            value: seconds,
            onChange: (e) => setSeconds(e.target.value),
            onBlur: commitSeconds,
            onKeyDown: (e) => {
              if (e.key === "Enter")
                e.currentTarget.blur();
            }
          })
        ]
      })
    ]
  });
}

// plugins/time-tracking/src/client.tsx
var ID = "time-tracking";
var TITLE2 = "Time tracking";
var today = () => dayOf(new Date);
var tab = {
  id: ID,
  title: TITLE2,
  icon: Timer,
  order: 95,
  route: {
    match: parseTimeRoute,
    path: timePath,
    key: (view) => view.day ?? TIME_PATH,
    title: (view) => view.day ? `${dayLabel(view.day, today())} · ${TITLE2}` : TITLE2,
    home: { day: null }
  },
  Sidebar: ({ view, navigate }) => /* @__PURE__ */ jsx(TimeSidebar, {
    active: view ? view.day ?? today() : null,
    onNavigate: (day, opts) => navigate({ day }, opts)
  }),
  Pane: ({ view, navigate }) => /* @__PURE__ */ jsx(TimePane, {
    day: view.day ?? today(),
    onNavigate: (day, opts) => navigate({ day }, opts)
  }),
  subscribe: time.subscribe
};
function addStyles() {
  const style = document.createElement("style");
  style.dataset.plugin = ID;
  style.textContent = time_default;
  document.head.append(style);
  return () => style.remove();
}
var plugin = {
  name: ID,
  inject: ["tabs", "settings"],
  apply(ctx, config) {
    if (config?.demo)
      return;
    if (typeof document !== "undefined")
      ctx.effect(addStyles);
    ctx.effect(() => ctx.need("tabs").add(tab));
    ctx.effect(() => ctx.need("settings").add({
      id: ID,
      title: TITLE2,
      hint: "A day’s computer activity from ActivityWatch, linked to tasks by a model in LM Studio. Both run on this computer.",
      order: 760,
      when: ({ demo, hosted }) => !demo && !hosted,
      Component: TimeSettings
    }));
    ctx.effect(() => () => time.reset());
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=75646CD43AD7D40964756E2164756E21
//# sourceMappingURL=client.js.map
