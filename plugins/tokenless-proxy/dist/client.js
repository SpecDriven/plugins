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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/Icon.mjs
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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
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

// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/icons/ellipsis.mjs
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
// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/icons/trash.mjs
var __iconData2 = {
  name: "trash",
  size: 24,
  node: [
    ["path", { d: "M10 11v6", key: "nco0om" }],
    ["path", { d: "M14 11v6", key: "outv1u" }],
    ["path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6", key: "miytrc" }],
    ["path", { d: "M3 6h18", key: "d0wm0j" }],
    ["path", { d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2", key: "e791ji" }]
  ],
  aliases: ["trash-2"]
};
__iconData2.node;
var Trash = createLucideIcon(__iconData2);
// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/icons/cable.mjs
var __iconData3 = {
  name: "cable",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M17 19a1 1 0 0 1-1-1v-2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2a1 1 0 0 1-1 1z",
        key: "trhst0"
      }
    ],
    ["path", { d: "M17 21v-2", key: "ds4u3f" }],
    ["path", { d: "M19 14V6.5a1 1 0 0 0-7 0v11a1 1 0 0 1-7 0V10", key: "1mo9zo" }],
    ["path", { d: "M21 21v-2", key: "eo0ou" }],
    ["path", { d: "M3 5V3", key: "1k5hjh" }],
    [
      "path",
      { d: "M4 10a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a2 2 0 0 1-2 2z", key: "1dd30t" }
    ],
    ["path", { d: "M7 5V3", key: "1t1388" }]
  ]
};
__iconData3.node;
var Cable = createLucideIcon(__iconData3);
// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/icons/chevron-down.mjs
var __iconData4 = {
  name: "chevron-down",
  size: 24,
  node: [["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]]
};
__iconData4.node;
var ChevronDown = createLucideIcon(__iconData4);
// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/icons/chevron-right.mjs
var __iconData5 = {
  name: "chevron-right",
  size: 24,
  node: [["path", { d: "m9 18 6-6-6-6", key: "mthhwq" }]]
};
__iconData5.node;
var ChevronRight = createLucideIcon(__iconData5);
// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/icons/copy.mjs
var __iconData6 = {
  name: "copy",
  size: 24,
  node: [
    ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
    ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
  ]
};
__iconData6.node;
var Copy = createLucideIcon(__iconData6);
// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/icons/play.mjs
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
// plugins/tokenless-proxy/node_modules/lucide-react/dist/esm/icons/square.mjs
var __iconData8 = {
  name: "square",
  size: 24,
  node: [["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }]]
};
__iconData8.node;
var Square = createLucideIcon(__iconData8);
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

// plugins/tokenless-proxy/src/ui/proxy.css
var proxy_default = `/* The Tokenless proxy tab. The app's own classes carry the layout (the
   page shell, the settings rows, the sidebar rows); what is here is the
   state dot, the command line and the form's widths. */

.tp-pane .app-page-body {
  padding-top: 0.5rem;
}

.tp-content {
  max-width: 46rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.tp-status {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.tp-status p {
  margin: 0;
}

.tp-state {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.86rem;
  font-weight: 500;
  color: var(--text-1);
}

.tp-dot {
  flex: none;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--text-3);
}

.tp-dot-open {
  background: var(--status-published);
}

.tp-dot-opening,
.tp-dot-setting-up {
  background: var(--status-proposed);
}

.tp-dot-error {
  background: var(--danger-solid);
}

.tp-curl {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.tp-code {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0.5rem 0.7rem;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--text-1);
  background: var(--code-bg);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  white-space: pre;
}

.tp-form {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.tp-form .settings-row input[type="text"],
.tp-form .settings-row textarea {
  width: 22rem;
  max-width: 55%;
}

/* The app styles a page's inputs but not its textareas: the same box. */
.tp-form .settings-row textarea {
  padding: 0.5rem 0.7rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--text-1);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  line-height: 1.5;
  resize: vertical;
}

.tp-form .settings-row textarea:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--ring);
}

.tp-form .settings-row input[type="number"] {
  width: 6.5rem;
}

.tp-row-top {
  align-items: flex-start;
}

.tp-form-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.tp-spacer {
  flex: 1;
}

.tp-entry {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.tp-entry-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tp-entry-port {
  flex: none;
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: var(--text-3);
}

.tp-welcome {
  max-width: 34rem;
  margin: 12vh auto 0;
  padding: 0 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.8rem;
  color: var(--text-2);
}

.tp-welcome h1 {
  margin: 0;
  font-size: 1.25rem;
  color: var(--text-1);
}

.tp-welcome p {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.55;
}

.tp-welcome .tp-code {
  flex: none;
  align-self: stretch;
}

.tp-welcome-actions {
  display: flex;
  gap: 0.5rem;
}

/* Recent calls: a row per call, its request and answer under it when opened. */

.tp-traces {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.tp-traces p {
  margin: 0;
}

.tp-traces-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.tp-traces-head h2 {
  margin: 0;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--text-1);
}

.tp-trace-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  max-height: 32rem;
  overflow-y: auto;
}

.tp-trace-list > li + li {
  border-top: 1px solid var(--border);
}

.tp-trace-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  padding: 0.35rem 0.6rem;
  border: 0;
  background: none;
  color: var(--text-2);
  font: inherit;
  font-size: 0.78rem;
  text-align: left;
  cursor: pointer;
}

.tp-trace-row:hover,
.tp-trace-list > li.open > .tp-trace-row {
  background: var(--surface-2);
}

.tp-trace-row svg {
  flex: none;
  color: var(--text-3);
}

.tp-trace-time,
.tp-trace-ms {
  flex: none;
  font-variant-numeric: tabular-nums;
  color: var(--text-3);
}

.tp-trace-method {
  flex: none;
  width: 3.6rem;
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--text-1);
}

.tp-trace-status {
  flex: none;
  min-width: 2.2rem;
  font-family: var(--font-mono);
  font-weight: 600;
}

.tp-trace-status-2xx {
  color: var(--status-published);
}

.tp-trace-status-3xx {
  color: var(--status-proposed);
}

.tp-trace-status-4xx,
.tp-trace-status-5xx,
.tp-trace-status-proxy {
  color: var(--danger-solid);
}

.tp-trace-by {
  font-family: inherit;
  font-weight: 400;
  color: var(--text-3);
}

.tp-trace-url {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-mono);
}

.tp-trace-detail {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 0.6rem 0.8rem 0.9rem;
  border-top: 1px solid var(--border);
}

.tp-trace-message {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
}

.tp-trace-message h3 {
  margin: 0;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-1);
}

.tp-trace-line {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--text-1);
  overflow-wrap: anywhere;
}

.tp-trace-headers {
  border-collapse: collapse;
  font-family: var(--font-mono);
  font-size: 0.75rem;
}

.tp-trace-headers th,
.tp-trace-headers td {
  padding: 0.1rem 0.8rem 0.1rem 0;
  vertical-align: top;
  text-align: left;
  overflow-wrap: anywhere;
}

.tp-trace-headers th {
  font-weight: 500;
  color: var(--text-3);
  white-space: nowrap;
}

.tp-trace-headers td {
  color: var(--text-1);
}

.tp-trace-body {
  max-height: 24rem;
  overflow: auto;
}

.tp-trace-headers tr.tp-trace-dropped th,
.tp-trace-headers tr.tp-trace-dropped td {
  color: var(--text-3);
  text-decoration: line-through;
}
`;

// plugins/tokenless-proxy/src/route.ts
var PROXY_PATH = "tokenless-proxy";
function parseProxyRoute(pathname) {
  const segs = pathname.split("/").filter(Boolean);
  if (segs[0] !== PROXY_PATH || segs.length > 2)
    return null;
  return { id: segs[1] && /^[a-z0-9-]+$/.test(segs[1]) ? segs[1] : null };
}
function proxyPath(view) {
  return view.id ? `/${PROXY_PATH}/${view.id}` : `/${PROXY_PATH}`;
}

// plugins/tokenless-proxy/src/ui/store.ts
var ROUTE = "/api/tokenless-proxy/sessions";
var POLL_MS = 2000;
var EMPTY = { sessions: [], loaded: false, error: null };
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
function useProxy() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
function proxyState() {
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
function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
function put(session) {
  const known = state.sessions.some((s) => s.id === session.id);
  set({
    ...state,
    sessions: known ? state.sessions.map((s) => s.id === session.id ? session : s) : [...state.sessions, session]
  });
}
var watchers = 0;
var timer = null;
var proxy = {
  subscribe,
  async load() {
    try {
      const data = await call(ROUTE);
      if (state.loaded && state.error === null && same(state.sessions, data.sessions))
        return;
      set({ sessions: data.sessions, loaded: true, error: null });
    } catch (e) {
      const error = e.message;
      if (state.loaded && state.error === error)
        return;
      set({ ...state, loaded: true, error });
    }
  },
  async create(name) {
    try {
      const { session } = await call(ROUTE, { method: "POST", body: JSON.stringify({ name }) });
      put(session);
      return session.id;
    } catch (e) {
      toast.error(e.message);
      return null;
    }
  },
  async update(id, patch) {
    try {
      const { session } = await call(`${ROUTE}/${id}`, { method: "PUT", body: JSON.stringify(patch) });
      put(session);
      return session;
    } catch (e) {
      toast.error(e.message);
      return null;
    }
  },
  async open(id) {
    const before = state.sessions.find((s) => s.id === id);
    if (before && before.state !== "open") {
      const { error: _cleared, ...rest } = before;
      put({ ...rest, state: "opening" });
    }
    try {
      const { session } = await call(`${ROUTE}/${id}/open`, { method: "POST" });
      put(session);
    } catch (e) {
      toast.error(e.message);
      await proxy.load();
    }
  },
  async close(id) {
    try {
      const { session } = await call(`${ROUTE}/${id}/close`, { method: "POST" });
      put(session);
    } catch (e) {
      toast.error(e.message);
      await proxy.load();
    }
  },
  async remove(id) {
    try {
      await call(`${ROUTE}/${id}`, { method: "DELETE" });
      set({ ...state, sessions: state.sessions.filter((s) => s.id !== id) });
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    }
  },
  watch() {
    watchers += 1;
    if (watchers === 1) {
      proxy.load();
      timer = setInterval(() => void proxy.load(), POLL_MS);
    }
    return () => {
      watchers -= 1;
      if (watchers === 0 && timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };
  },
  reset() {
    set(EMPTY);
  }
};
function useProxyWatch() {
  useEffect(() => proxy.watch(), []);
}

// plugins/tokenless-proxy/src/server/traces.ts
var TRACE_BODY_BYTES = 256 * 1024;
var TRACE_BUDGET_BYTES = 16 * 1024 * 1024;
var decoder = new TextDecoder("utf-8", { fatal: true });

// plugins/tokenless-proxy/src/ui/traces.ts
var POLL_MS2 = 2000;
var EMPTY2 = { traces: [], loaded: false, error: null };
function useTraces(sessionId) {
  const [state, setState] = useState(EMPTY2);
  const load = useCallback(async () => {
    try {
      const { traces } = await call(`${ROUTE}/${sessionId}/traces`);
      setState((s) => s.loaded && s.error === null && JSON.stringify(s.traces) === JSON.stringify(traces) ? s : { traces, loaded: true, error: null });
    } catch (e) {
      const error = e.message;
      setState((s) => s.loaded && s.error === error ? s : { ...s, loaded: true, error });
    }
  }, [sessionId]);
  useEffect(() => {
    setState(EMPTY2);
    load();
    const timer = setInterval(() => void load(), POLL_MS2);
    return () => clearInterval(timer);
  }, [load]);
  const clear = useCallback(async () => {
    try {
      await call(`${ROUTE}/${sessionId}/traces`, { method: "DELETE" });
      setState({ traces: [], loaded: true, error: null });
    } catch (e) {
      toast.error(e.message);
    }
  }, [sessionId]);
  return { ...state, clear };
}
async function fetchTrace(sessionId, traceId) {
  const { trace } = await call(`${ROUTE}/${sessionId}/traces/${traceId}`);
  return trace;
}
function shortUrl(url) {
  try {
    const u = new URL(url);
    return `${u.host}${u.pathname}${u.search}`;
  } catch {
    return url;
  }
}
function sizeLabel(bytes) {
  if (bytes < 1024)
    return `${bytes} B`;
  const tenths = (unit) => Math.round(bytes * 10 / unit) / 10;
  if (bytes < 1024 * 1024)
    return `${tenths(1024)} KB`;
  return `${tenths(1024 * 1024)} MB`;
}
function statusClass(trace) {
  if (trace.refused !== undefined)
    return "proxy";
  return `${Math.floor(trace.status / 100)}xx`;
}
function bodyText(body, headers) {
  if (body.binary || body.text === undefined)
    return null;
  const type = headers.find(([n]) => n.toLowerCase() === "content-type")?.[1] ?? "";
  if (!body.truncated && /[/+]json\b/i.test(type)) {
    try {
      return JSON.stringify(JSON.parse(body.text), null, 2);
    } catch {}
  }
  return body.text;
}
function bodyNote(body) {
  if (body.binary)
    return `Binary, ${sizeLabel(body.size)}.`;
  if (body.truncated)
    return `The first ${sizeLabel(TRACE_BODY_BYTES)} of ${sizeLabel(body.size)}.`;
  return null;
}

// specdriven-shim:react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/tokenless-proxy/src/ui/TracesPanel.tsx
function TracesPanel({ session }) {
  const { traces, loaded, error, clear } = useTraces(session.id);
  const [open, setOpen] = useState(null);
  return /* @__PURE__ */ jsxs("section", {
    className: "tp-traces",
    "aria-label": "Recent calls",
    children: [
      /* @__PURE__ */ jsxs("div", {
        className: "tp-traces-head",
        children: [
          /* @__PURE__ */ jsx("h2", {
            children: "Recent calls"
          }),
          /* @__PURE__ */ jsx("span", {
            className: "tp-spacer"
          }),
          traces.length > 0 && /* @__PURE__ */ jsx("button", {
            type: "button",
            className: "btn btn-secondary",
            onClick: () => void clear().then(() => setOpen(null)),
            children: "Clear"
          })
        ]
      }),
      error && /* @__PURE__ */ jsx("p", {
        className: "error",
        children: error
      }),
      loaded && !error && traces.length === 0 && /* @__PURE__ */ jsxs("p", {
        className: "hint",
        children: [
          "No calls yet. Calls through port ",
          session.port,
          " show here, newest first, until the app restarts."
        ]
      }),
      traces.length > 0 && /* @__PURE__ */ jsx("ul", {
        className: "tp-trace-list",
        children: traces.map((t) => /* @__PURE__ */ jsxs("li", {
          className: open === t.id ? "open" : undefined,
          children: [
            /* @__PURE__ */ jsx(TraceRow, {
              trace: t,
              open: open === t.id,
              onToggle: () => setOpen((o) => o === t.id ? null : t.id)
            }),
            open === t.id && /* @__PURE__ */ jsx(TraceDetail, {
              sessionId: session.id,
              traceId: t.id
            })
          ]
        }, t.id))
      })
    ]
  });
}
function TraceRow({ trace, open, onToggle }) {
  const kind = statusClass(trace);
  return /* @__PURE__ */ jsxs("button", {
    type: "button",
    className: "tp-trace-row",
    "aria-expanded": open,
    title: trace.refused ?? trace.url,
    onClick: onToggle,
    children: [
      open ? /* @__PURE__ */ jsx(ChevronDown, {
        size: 13,
        "aria-hidden": "true"
      }) : /* @__PURE__ */ jsx(ChevronRight, {
        size: 13,
        "aria-hidden": "true"
      }),
      /* @__PURE__ */ jsx("span", {
        className: "tp-trace-time",
        children: new Date(trace.at).toLocaleTimeString()
      }),
      /* @__PURE__ */ jsx("span", {
        className: "tp-trace-method",
        children: trace.method
      }),
      /* @__PURE__ */ jsxs("span", {
        className: `tp-trace-status tp-trace-status-${kind}`,
        children: [
          trace.status,
          kind === "proxy" && /* @__PURE__ */ jsx("span", {
            className: "tp-trace-by",
            children: " proxy"
          })
        ]
      }),
      /* @__PURE__ */ jsx("span", {
        className: "tp-trace-url",
        children: shortUrl(trace.url)
      }),
      /* @__PURE__ */ jsxs("span", {
        className: "tp-trace-ms",
        children: [
          trace.ms,
          " ms"
        ]
      })
    ]
  });
}
function TraceDetail({ sessionId, traceId }) {
  const [trace, setTrace] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let current = true;
    fetchTrace(sessionId, traceId).then((t) => current && setTrace(t), (e) => current && setError(e.message));
    return () => {
      current = false;
    };
  }, [sessionId, traceId]);
  if (error)
    return /* @__PURE__ */ jsx("p", {
      className: "error tp-trace-detail",
      children: error
    });
  if (!trace)
    return /* @__PURE__ */ jsx("p", {
      className: "hint tp-trace-detail",
      children: "Loading…"
    });
  const { request, response } = trace;
  return /* @__PURE__ */ jsxs("div", {
    className: "tp-trace-detail",
    children: [
      trace.refused && /* @__PURE__ */ jsxs("p", {
        className: "error",
        children: [
          "Answered by the proxy: ",
          trace.refused
        ]
      }),
      /* @__PURE__ */ jsx(Message, {
        title: "Request",
        line: `${request.method} ${request.url}`,
        message: request,
        dimmed: request.notPassedOn,
        note: request.notPassedOn ? "Greyed headers were not passed on to the site. The browser sets its own Host, User-Agent and length, and adds its cookies; those are not shown." : "The browser adds its cookies and its User-Agent; they are not shown."
      }),
      /* @__PURE__ */ jsx(Message, {
        title: trace.refused ? "Answer (the proxy’s)" : "Response",
        line: `${response.status}${response.statusText ? ` ${response.statusText}` : ""} · ${trace.ms} ms · ${sizeLabel(response.body.size)}`,
        message: response
      })
    ]
  });
}
function Message({
  title,
  line,
  message,
  note,
  dimmed = []
}) {
  const text = bodyText(message.body, message.headers);
  const about = bodyNote(message.body);
  return /* @__PURE__ */ jsxs("div", {
    className: "tp-trace-message",
    children: [
      /* @__PURE__ */ jsx("h3", {
        children: title
      }),
      /* @__PURE__ */ jsx("p", {
        className: "tp-trace-line",
        children: line
      }),
      message.headers.length > 0 && /* @__PURE__ */ jsx("table", {
        className: "tp-trace-headers",
        children: /* @__PURE__ */ jsx("tbody", {
          children: message.headers.map(([name, value], i) => /* @__PURE__ */ jsxs("tr", {
            className: dimmed.includes(name.toLowerCase()) ? "tp-trace-dropped" : undefined,
            children: [
              /* @__PURE__ */ jsx("th", {
                scope: "row",
                children: name
              }),
              /* @__PURE__ */ jsx("td", {
                children: value
              })
            ]
          }, i))
        })
      }),
      note && /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: note
      }),
      about && /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: about
      }),
      text ? /* @__PURE__ */ jsx("pre", {
        className: "tp-code tp-trace-body",
        children: text
      }) : !about && /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: "No body."
      })
    ]
  });
}

// plugins/tokenless-proxy/src/ui/ProxyPane.tsx
function spaClick(e, go) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
    return;
  e.preventDefault();
  go();
}
var STATE_LABEL = {
  closed: "Closed",
  "setting-up": "Setting up (first time only)…",
  opening: "Opening the browser…",
  open: "Open",
  error: "Could not open"
};
var busy = (state) => state === "opening" || state === "setting-up";
function StateDot({ state }) {
  return /* @__PURE__ */ jsx("span", {
    className: `tp-dot tp-dot-${state}`,
    role: "img",
    "aria-label": STATE_LABEL[state]
  });
}
async function newSession(prompt) {
  const name = await prompt({
    title: "New browser session",
    hint: "A name for it, such as the site you will sign in to. It gets its own browser profile and its own port.",
    placeholder: "Company portal",
    confirmLabel: "Create"
  });
  if (!name?.trim())
    return null;
  return proxy.create(name.trim());
}
async function removeSession(session, confirm) {
  const ok = await confirm({
    title: "Delete session",
    body: `“${session.name}” and its browser profile will be deleted from this computer. Its sign-in goes with it. This cannot be undone.`,
    confirmLabel: "Delete"
  });
  return ok ? proxy.remove(session.id) : false;
}
function curlLine(session) {
  const host = session.hosts.find((h) => !h.startsWith("*.")) ?? session.hosts[0]?.replace(/^\*\./, "") ?? "portal.example.com";
  return `curl http://localhost:${session.port}/https://${host}/`;
}
function Welcome({ onCreate, error }) {
  return /* @__PURE__ */ jsxs("div", {
    className: "tp-welcome",
    children: [
      /* @__PURE__ */ jsx(Cable, {
        size: 32,
        "aria-hidden": "true"
      }),
      /* @__PURE__ */ jsx("h1", {
        children: "Tokenless proxy"
      }),
      /* @__PURE__ */ jsx("p", {
        children: "Call a site from a script with the cookies of a browser you signed in to, without holding a token. Each session is a browser with its own profile and its own local port: sign in once in its window, then put the site’s url after the port."
      }),
      /* @__PURE__ */ jsx("pre", {
        className: "tp-code",
        children: "curl http://localhost:8888/https://portal.example.com/api/some-endpoint"
      }),
      error ? /* @__PURE__ */ jsx("p", {
        className: "error",
        children: error
      }) : /* @__PURE__ */ jsx("div", {
        className: "tp-welcome-actions",
        children: /* @__PURE__ */ jsx("button", {
          type: "button",
          className: "btn btn-primary",
          onClick: onCreate,
          children: "New session"
        })
      })
    ]
  });
}
var draftOf = (s) => ({
  name: s.name,
  port: String(s.port),
  hosts: s.hosts.join(`
`),
  startUrl: s.startUrl ?? ""
});
var sameDraft = (a, b) => a.name === b.name && a.port === b.port && a.hosts === b.hosts && a.startUrl === b.startUrl;
function SessionPane({ id, confirm, onClosed }) {
  useProxyWatch();
  const store = useProxy();
  const session = store.sessions.find((s) => s.id === id);
  if (!session) {
    if (!store.loaded)
      return /* @__PURE__ */ jsx(PageSkeleton, {
        cards: 1
      });
    return /* @__PURE__ */ jsx("div", {
      className: "tp-welcome",
      children: /* @__PURE__ */ jsx("p", {
        className: "empty",
        children: store.error ?? "This session is no longer there."
      })
    });
  }
  return /* @__PURE__ */ jsx(SessionForm, {
    session,
    confirm,
    onClosed
  }, session.id);
}
function SessionForm({ session, confirm, onClosed }) {
  const kept = draftOf(session);
  const [base, setBase] = useState(kept);
  const [draft, setDraft] = useState(kept);
  const [saving, setSaving] = useState(false);
  if (!sameDraft(kept, base)) {
    if (sameDraft(draft, base))
      setDraft(kept);
    setBase(kept);
  }
  const dirty = !sameDraft(draft, base);
  const live = session.state !== "closed" && session.state !== "error";
  const line = curlLine(session);
  const save = async () => {
    setSaving(true);
    try {
      const saved = await proxy.update(session.id, {
        name: draft.name,
        ...draft.port !== base.port ? { port: draft.port } : {},
        hosts: draft.hosts.split(`
`),
        startUrl: draft.startUrl
      });
      if (saved) {
        setDraft(draftOf(saved));
        setBase(draftOf(saved));
      }
    } finally {
      setSaving(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(line);
      toast.success("Copied.");
    } catch {
      toast.error("Could not copy. Select the line and copy it by hand.");
    }
  };
  const remove = async () => {
    if (await removeSession(session, confirm))
      onClosed();
  };
  const field = (key) => ({
    value: draft[key],
    onChange: (e) => setDraft((d) => ({ ...d, [key]: e.target.value }))
  });
  return /* @__PURE__ */ jsxs("div", {
    className: "app-page tp-pane",
    children: [
      /* @__PURE__ */ jsxs("header", {
        className: "editor-bar page-header",
        children: [
          /* @__PURE__ */ jsx(Breadcrumbs, {
            items: [{ label: "Tokenless proxy" }],
            tail: /* @__PURE__ */ jsx("span", {
              className: "crumb current plain",
              children: session.name
            })
          }),
          /* @__PURE__ */ jsx("div", {
            className: "editor-actions page-actions",
            children: live ? /* @__PURE__ */ jsx("button", {
              type: "button",
              className: "btn btn-secondary",
              disabled: busy(session.state),
              onClick: () => void proxy.close(session.id),
              children: "Close browser"
            }) : /* @__PURE__ */ jsx("button", {
              type: "button",
              className: "btn btn-primary",
              onClick: () => void proxy.open(session.id),
              children: "Open browser"
            })
          })
        ]
      }),
      /* @__PURE__ */ jsx("div", {
        className: "app-page-body",
        children: /* @__PURE__ */ jsxs("div", {
          className: "tp-content",
          children: [
            /* @__PURE__ */ jsxs("section", {
              className: "tp-status",
              "aria-label": "State",
              children: [
                /* @__PURE__ */ jsxs("p", {
                  className: "tp-state",
                  children: [
                    /* @__PURE__ */ jsx(StateDot, {
                      state: session.state
                    }),
                    /* @__PURE__ */ jsx("span", {
                      children: session.state === "open" ? `Open in ${session.browser ?? "the browser"}, forwarding on port ${session.port}` : STATE_LABEL[session.state]
                    })
                  ]
                }),
                session.state === "error" && session.error && /* @__PURE__ */ jsx("p", {
                  className: "error",
                  children: session.error
                }),
                session.state === "open" && /* @__PURE__ */ jsx("p", {
                  className: "hint",
                  children: "Sign in to the site in the browser window. Calls through the port then carry that sign-in. Closing the window closes the port; the sign-in is kept for the next time."
                }),
                /* @__PURE__ */ jsxs("div", {
                  className: "tp-curl",
                  children: [
                    /* @__PURE__ */ jsx("pre", {
                      className: "tp-code",
                      children: line
                    }),
                    /* @__PURE__ */ jsx(Tooltip, {
                      label: "Copy",
                      children: /* @__PURE__ */ jsx("button", {
                        type: "button",
                        className: "ibtn",
                        "aria-label": "Copy the command",
                        onClick: () => void copy(),
                        children: /* @__PURE__ */ jsx(Copy, {
                          size: 14,
                          "aria-hidden": "true"
                        })
                      })
                    })
                  ]
                }),
                session.hosts.length === 0 && /* @__PURE__ */ jsx("p", {
                  className: "hint",
                  children: "This session allows no hosts yet, so every call is refused. Add the site’s host below."
                })
              ]
            }),
            /* @__PURE__ */ jsx(TracesPanel, {
              session
            }),
            /* @__PURE__ */ jsxs("form", {
              className: "tp-form",
              onSubmit: (e) => {
                e.preventDefault();
                if (dirty && !saving)
                  save();
              },
              children: [
                /* @__PURE__ */ jsxs("div", {
                  className: "settings-group",
                  children: [
                    /* @__PURE__ */ jsxs("label", {
                      className: "settings-row",
                      children: [
                        /* @__PURE__ */ jsx("span", {
                          className: "settings-row-label",
                          children: "Name"
                        }),
                        /* @__PURE__ */ jsx("input", {
                          type: "text",
                          ...field("name"),
                          maxLength: 60
                        })
                      ]
                    }),
                    /* @__PURE__ */ jsxs("label", {
                      className: "settings-row",
                      children: [
                        /* @__PURE__ */ jsxs("span", {
                          className: "settings-row-label",
                          children: [
                            "Port",
                            /* @__PURE__ */ jsx("span", {
                              className: "settings-row-hint",
                              children: live ? "Close the browser to change the port." : "The local port that forwards through this session’s browser."
                            })
                          ]
                        }),
                        /* @__PURE__ */ jsx("input", {
                          type: "number",
                          min: 1024,
                          max: 65535,
                          disabled: live,
                          ...field("port")
                        })
                      ]
                    }),
                    /* @__PURE__ */ jsxs("label", {
                      className: "settings-row tp-row-top",
                      children: [
                        /* @__PURE__ */ jsxs("span", {
                          className: "settings-row-label",
                          children: [
                            "Allowed hosts",
                            /* @__PURE__ */ jsx("span", {
                              className: "settings-row-hint",
                              children: "One per line: portal.example.com, or *.example.com for every subdomain. Calls to any other host are refused."
                            })
                          ]
                        }),
                        /* @__PURE__ */ jsx("textarea", {
                          rows: 4,
                          spellCheck: false,
                          placeholder: "portal.example.com",
                          ...field("hosts")
                        })
                      ]
                    }),
                    /* @__PURE__ */ jsxs("label", {
                      className: "settings-row",
                      children: [
                        /* @__PURE__ */ jsxs("span", {
                          className: "settings-row-label",
                          children: [
                            "Start page",
                            /* @__PURE__ */ jsx("span", {
                              className: "settings-row-hint",
                              children: "Opened when the browser starts, usually the site’s sign-in page."
                            })
                          ]
                        }),
                        /* @__PURE__ */ jsx("input", {
                          type: "text",
                          placeholder: "https://portal.example.com/",
                          ...field("startUrl")
                        })
                      ]
                    })
                  ]
                }),
                /* @__PURE__ */ jsxs("div", {
                  className: "tp-form-actions",
                  children: [
                    /* @__PURE__ */ jsx("button", {
                      type: "submit",
                      className: "btn btn-primary",
                      disabled: !dirty || saving,
                      children: "Save"
                    }),
                    /* @__PURE__ */ jsx("button", {
                      type: "button",
                      className: "btn btn-secondary",
                      disabled: !dirty || saving,
                      onClick: () => setDraft(base),
                      children: "Discard changes"
                    }),
                    /* @__PURE__ */ jsx("span", {
                      className: "tp-spacer"
                    }),
                    /* @__PURE__ */ jsx("button", {
                      type: "button",
                      className: "btn btn-danger",
                      onClick: () => void remove(),
                      children: "Delete session"
                    })
                  ]
                })
              ]
            })
          ]
        })
      })
    ]
  });
}
function ProxySidebar({ active, prompt, confirm, onNavigate, onClosed }) {
  useProxyWatch();
  const store = useProxy();
  const [menu, setMenu] = useState(null);
  const create = async () => {
    const id = await newSession(prompt);
    if (id)
      onNavigate(id, { push: true });
  };
  const remove = async (session) => {
    if (await removeSession(session, confirm) && active === session.id)
      onClosed();
  };
  const row = (session) => {
    const live = session.state !== "closed" && session.state !== "error";
    return /* @__PURE__ */ jsxs("div", {
      className: "page-row",
      children: [
        /* @__PURE__ */ jsxs("a", {
          href: proxyPath({ id: session.id }),
          className: `page-entry tp-entry${session.id === active ? " active" : ""}`,
          title: `${session.name} · port ${session.port} · ${STATE_LABEL[session.state]}`,
          "aria-current": session.id === active ? "page" : undefined,
          onClick: (e) => spaClick(e, () => onNavigate(session.id, { push: true })),
          children: [
            /* @__PURE__ */ jsx(StateDot, {
              state: session.state
            }),
            /* @__PURE__ */ jsx("span", {
              className: "tp-entry-name",
              children: session.name
            }),
            /* @__PURE__ */ jsx("span", {
              className: "tp-entry-port",
              children: session.port
            })
          ]
        }),
        /* @__PURE__ */ jsxs("span", {
          className: "tree-row-menu",
          children: [
            /* @__PURE__ */ jsx(Tooltip, {
              label: "More actions",
              children: /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "tree-menu-btn",
                "aria-label": `Menu for ${session.name}`,
                "aria-haspopup": "menu",
                "aria-expanded": menu === session.id,
                onClick: () => setMenu((m) => m === session.id ? null : session.id),
                children: /* @__PURE__ */ jsx(Ellipsis, {
                  size: 14,
                  "aria-hidden": "true"
                })
              })
            }),
            /* @__PURE__ */ jsx(Menu, {
              open: menu === session.id,
              onClose: () => setMenu(null),
              label: `Menu for ${session.name}`,
              className: "tree-menu",
              containerSelector: ".tree-row-menu",
              items: [
                live ? { id: "close", label: "Close browser", icon: /* @__PURE__ */ jsx(Square, {
                  size: 13
                }), onSelect: () => void proxy.close(session.id) } : { id: "open", label: "Open browser", icon: /* @__PURE__ */ jsx(Play, {
                  size: 13
                }), onSelect: () => void proxy.open(session.id) },
                { id: "delete", label: "Delete", icon: /* @__PURE__ */ jsx(Trash, {
                  size: 13
                }), danger: true, onSelect: () => void remove(session) }
              ]
            })
          ]
        })
      ]
    }, session.id);
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "side-panel page-list",
    role: "tabpanel",
    id: "side-panel-tokenless-proxy",
    "aria-labelledby": "side-tab-tokenless-proxy",
    children: [
      /* @__PURE__ */ jsx("div", {
        className: "sidebar-actions",
        children: /* @__PURE__ */ jsx("button", {
          onClick: () => void create(),
          children: "+ New session"
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "page-rows",
        children: [
          store.error && /* @__PURE__ */ jsx("p", {
            className: "error",
            children: store.error
          }),
          store.sessions.map(row),
          store.loaded && !store.error && store.sessions.length === 0 && /* @__PURE__ */ jsx("p", {
            className: "empty",
            children: "No sessions yet"
          })
        ]
      })
    ]
  });
}

// plugins/tokenless-proxy/src/client.tsx
var TITLE = "Tokenless proxy";
var first = () => proxyState().sessions[0]?.id ?? null;
var nameOf = (id) => proxyState().sessions.find((s) => s.id === id)?.name ?? null;
function Pane({ view, app, navigate }) {
  useProxyWatch();
  const store = useProxy();
  const id = view.id ?? store.sessions[0]?.id ?? null;
  if (!id) {
    if (!store.loaded)
      return /* @__PURE__ */ jsx(PageSkeleton, {
        cards: 1
      });
    const start = async () => {
      const made = await newSession(app.prompt);
      if (made)
        navigate({ id: made }, { push: true });
    };
    return /* @__PURE__ */ jsx(Welcome, {
      onCreate: () => void start(),
      error: store.error
    });
  }
  return /* @__PURE__ */ jsx(SessionPane, {
    id,
    confirm: app.confirm,
    onClosed: () => navigate({ id: null })
  });
}
var tab = {
  id: "tokenless-proxy",
  title: TITLE,
  icon: Cable,
  order: 90,
  route: {
    match: parseProxyRoute,
    path: proxyPath,
    key: (view) => view.id ?? PROXY_PATH,
    title: (view) => view.id ? nameOf(view.id) ?? TITLE : TITLE,
    home: { id: null },
    resolve: (view) => view.id ? view : { id: first() }
  },
  Sidebar: ({ view, app, navigate }) => /* @__PURE__ */ jsx(ProxySidebar, {
    active: view?.id ?? first(),
    prompt: app.prompt,
    confirm: app.confirm,
    onNavigate: (id, opts) => navigate({ id }, opts),
    onClosed: () => navigate({ id: null })
  }),
  Pane,
  palette: {
    group: TITLE,
    commands: ({ prompt, navigate }) => [
      {
        id: "tokenless-proxy:new",
        group: "Actions",
        label: "New browser session",
        text: "New browser session (Tokenless proxy)",
        icon: /* @__PURE__ */ jsx(Cable, {
          size: 14,
          "aria-hidden": "true"
        }),
        run: () => {
          newSession(prompt).then((made) => {
            if (made)
              navigate({ id: made }, { push: true });
          });
        }
      }
    ]
  },
  recent: (view) => view.id ? nameOf(view.id) : null,
  subscribe: proxy.subscribe
};
function addStyles() {
  const style = document.createElement("style");
  style.dataset.plugin = "tokenless-proxy";
  style.textContent = proxy_default;
  document.head.append(style);
  return () => style.remove();
}
var plugin = {
  name: "tokenless-proxy",
  inject: ["tabs"],
  async apply(ctx, config) {
    if (config?.demo)
      return;
    if (typeof document !== "undefined")
      ctx.effect(addStyles);
    ctx.effect(() => ctx.need("tabs").add(tab));
    ctx.effect(() => () => proxy.reset());
    await proxy.load();
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=03F5761CEC22376964756E2164756E21
//# sourceMappingURL=client.js.map
