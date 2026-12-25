// specdriven-shim:app/react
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

// plugins/tests/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => {
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
    return value;
  return (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();
};

// plugins/tests/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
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

// plugins/tests/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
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

// plugins/tests/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/tests/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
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

// plugins/tests/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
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

// plugins/tests/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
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

// plugins/tests/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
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

// plugins/tests/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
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

// plugins/tests/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/tests/node_modules/lucide-react/dist/esm/Icon.mjs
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

// plugins/tests/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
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

// plugins/tests/node_modules/lucide-react/dist/esm/icons/ellipsis.mjs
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
// plugins/tests/node_modules/lucide-react/dist/esm/icons/trash.mjs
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
// plugins/tests/node_modules/lucide-react/dist/esm/icons/user-round.mjs
var __iconData3 = {
  name: "user-round",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "8", r: "5", key: "1hypcn" }],
    ["path", { d: "M20 21a8 8 0 0 0-16 0", key: "rfgkzh" }]
  ],
  aliases: ["user-2"]
};
__iconData3.node;
var UserRound = createLucideIcon(__iconData3);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/check.mjs
var __iconData4 = {
  name: "check",
  size: 24,
  node: [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]
};
__iconData4.node;
var Check = createLucideIcon(__iconData4);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/chevron-down.mjs
var __iconData5 = {
  name: "chevron-down",
  size: 24,
  node: [["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]]
};
__iconData5.node;
var ChevronDown = createLucideIcon(__iconData5);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/chevron-up.mjs
var __iconData6 = {
  name: "chevron-up",
  size: 24,
  node: [["path", { d: "m18 15-6-6-6 6", key: "153udz" }]]
};
__iconData6.node;
var ChevronUp = createLucideIcon(__iconData6);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/clipboard-plus.mjs
var __iconData7 = {
  name: "clipboard-plus",
  size: 24,
  node: [
    ["rect", { width: "8", height: "4", x: "8", y: "2", rx: "1", ry: "1", key: "tgr4d6" }],
    [
      "path",
      {
        d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",
        key: "116196"
      }
    ],
    ["path", { d: "M9 14h6", key: "159ibu" }],
    ["path", { d: "M12 17v-6", key: "1y8rbf" }]
  ]
};
__iconData7.node;
var ClipboardPlus = createLucideIcon(__iconData7);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/file-text.mjs
var __iconData8 = {
  name: "file-text",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",
        key: "1oefj6"
      }
    ],
    ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "wfsgrz" }],
    ["path", { d: "M10 9H8", key: "b1mrlr" }],
    ["path", { d: "M16 13H8", key: "t4e002" }],
    ["path", { d: "M16 17H8", key: "z1uh3a" }]
  ]
};
__iconData8.node;
var FileText = createLucideIcon(__iconData8);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/flask-conical.mjs
var __iconData9 = {
  name: "flask-conical",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2",
        key: "18mbvz"
      }
    ],
    ["path", { d: "M6.453 15h11.094", key: "3shlmq" }],
    ["path", { d: "M8.5 2h7", key: "csnxdl" }]
  ]
};
__iconData9.node;
var FlaskConical = createLucideIcon(__iconData9);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/link.mjs
var __iconData10 = {
  name: "link",
  size: 24,
  node: [
    ["path", { d: "m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13", key: "ql50fw" }],
    ["path", { d: "m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11", key: "sxqmtf" }],
    ["path", { d: "m9 15 6-6", key: "1ygkhp" }]
  ]
};
__iconData10.node;
var Link = createLucideIcon(__iconData10);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/list-plus.mjs
var __iconData11 = {
  name: "list-plus",
  size: 24,
  node: [
    ["path", { d: "M16 5H3", key: "m91uny" }],
    ["path", { d: "M11 12H3", key: "51ecnj" }],
    ["path", { d: "M16 19H3", key: "zzsher" }],
    ["path", { d: "M18 9v6", key: "1twb98" }],
    ["path", { d: "M21 12h-6", key: "bt1uis" }]
  ]
};
__iconData11.node;
var ListPlus = createLucideIcon(__iconData11);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/pencil.mjs
var __iconData12 = {
  name: "pencil",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
        key: "1a8usu"
      }
    ],
    ["path", { d: "m15 5 4 4", key: "1mk7zo" }]
  ]
};
__iconData12.node;
var Pencil = createLucideIcon(__iconData12);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/play.mjs
var __iconData13 = {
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
__iconData13.node;
var Play = createLucideIcon(__iconData13);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/plus.mjs
var __iconData14 = {
  name: "plus",
  size: 24,
  node: [
    ["path", { d: "M5 12h14", key: "1ays0h" }],
    ["path", { d: "M12 5v14", key: "s699le" }]
  ]
};
__iconData14.node;
var Plus = createLucideIcon(__iconData14);
// plugins/tests/node_modules/lucide-react/dist/esm/icons/x.mjs
var __iconData15 = {
  name: "x",
  size: 24,
  node: [
    ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
    ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
  ]
};
__iconData15.node;
var X = createLucideIcon(__iconData15);
// plugins/tests/src/ids.ts
var PLUGIN_ID = "tests";

// plugins/tests/src/route.ts
var TESTS_SEGMENTS = {
  cases: "case",
  plans: "plan",
  runs: "run"
};
function decode(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}
function parseTestsRoute(pathname) {
  const segs = pathname.split("/").filter(Boolean).map(decode);
  if (segs[0] !== "tests")
    return null;
  if (segs[1] === "cases" && !segs[2])
    return { kind: "cases" };
  const kind = segs[1] ? TESTS_SEGMENTS[segs[1]] : undefined;
  if (kind && segs[2])
    return { kind, id: segs[2] };
  return { kind: "plans" };
}
function testsPath(view) {
  switch (view.kind) {
    case "plans":
      return "/tests";
    case "cases":
      return "/tests/cases";
    case "case":
      return `/tests/cases/${encodeURIComponent(view.id)}`;
    case "plan":
      return `/tests/plans/${encodeURIComponent(view.id)}`;
    case "run":
      return `/tests/runs/${encodeURIComponent(view.id)}`;
  }
}

// specdriven-shim:app/@specdriven/client
var m2 = globalThis.__specdriven?.modules?.["@specdriven/client"];
if (!m2)
  throw new Error("SpecDriven did not publish @specdriven/client for plugins");
var client_default = m2.default ?? m2;
var AiPicker = m2.AiPicker;
var Breadcrumbs = m2.Breadcrumbs;
var CONFLUENCE_PUBLISH_SCOPES = m2.CONFLUENCE_PUBLISH_SCOPES;
var CORE_SETTINGS_ORDER = m2.CORE_SETTINGS_ORDER;
var ConfluenceConflictNotice = m2.ConfluenceConflictNotice;
var FailureLine = m2.FailureLine;
var MAX_PAUSE_SECONDS = m2.MAX_PAUSE_SECONDS;
var MarkdownEditor = m2.MarkdownEditor;
var Menu = m2.Menu;
var ModelSelect = m2.ModelSelect;
var PageSkeleton = m2.PageSkeleton;
var Popover = m2.Popover;
var ProgressRing = m2.ProgressRing;
var PromptChoices = m2.PromptChoices;
var SPECS_FOLDER = m2.SPECS_FOLDER;
var SaveIndicator = m2.SaveIndicator;
var SectionAction = m2.SectionAction;
var SidebarRow = m2.SidebarRow;
var SidebarSection = m2.SidebarSection;
var StatusIcon = m2.StatusIcon;
var Tooltip = m2.Tooltip;
var agentModelsOf = m2.agentModelsOf;
var agentsFromState = m2.agentsFromState;
var aiStore = m2.aiStore;
var backdropDismiss = m2.backdropDismiss;
var cleanLine = m2.cleanLine;
var cleanText = m2.cleanText;
var confluenceParentUrlProblem = m2.confluenceParentUrlProblem;
var createPromiseQueue = m2.createPromiseQueue;
var dispositionFileName = m2.dispositionFileName;
var externalLinkLabel = m2.externalLinkLabel;
var featurePath = m2.featurePath;
var featurePluginRecord = m2.featurePluginRecord;
var fetchConfluenceTokens = m2.fetchConfluenceTokens;
var formatEstimate = m2.formatEstimate;
var formatExternalLink = m2.formatExternalLink;
var formatWhen = m2.formatWhen;
var isExternalLink = m2.isExternalLink;
var isTypingTarget = m2.isTypingTarget;
var linkOfProgram = m2.linkOfProgram;
var listKeyDown = m2.listKeyDown;
var markText = m2.markText;
var modelProblem = m2.modelProblem;
var normalizeAhaBase = m2.normalizeAhaBase;
var normalizeConfluenceBase = m2.normalizeConfluenceBase;
var normalizeJiraBase = m2.normalizeJiraBase;
var oneShotAgents = m2.oneShotAgents;
var pageFolderClient = m2.pageFolderClient;
var parseAhaRecordUrl = m2.parseAhaRecordUrl;
var parseAhaRef = m2.parseAhaRef;
var parseConfluencePageUrl = m2.parseConfluencePageUrl;
var parseEstimate = m2.parseEstimate;
var parseFolderPage = m2.parseFolderPage;
var parseJiraIssueUrl = m2.parseJiraIssueUrl;
var pauseSecondsFromDraft = m2.pauseSecondsFromDraft;
var postConfluencePublish = m2.postConfluencePublish;
var pushHint = m2.pushHint;
var renderMarkdown = m2.renderMarkdown;
var sameAhaBase = m2.sameAhaBase;
var sameConfluenceBase = m2.sameConfluenceBase;
var sameJiraBase = m2.sameJiraBase;
var saveBlob = m2.saveBlob;
var scenarioPath = m2.scenarioPath;
var serializeFolderPage = m2.serializeFolderPage;
var shareUrl = m2.shareUrl;
var slugify = m2.slugify;
var toast = m2.toast;
var useAgentPick = m2.useAgentPick;
var useAi = m2.useAi;
var useAppDialog = m2.useAppDialog;
var useFocusTrap = m2.useFocusTrap;
var useModalPrompts = m2.useModalPrompts;
var useRepoReadOnly = m2.useRepoReadOnly;
var useRevealActive = m2.useRevealActive;
var useSpellCheck = m2.useSpellCheck;
var useSyncProblem = m2.useSyncProblem;
var whenText = m2.whenText;
var withLinkOfProgram = m2.withLinkOfProgram;

// plugins/tests/src/ui/store.ts
var EMPTY_TESTING = {
  cases: [],
  plans: [],
  executions: [],
  loaded: false,
  error: null
};
var state = EMPTY_TESTING;
var listeners = new Set;
var dirtyKeys = new Set;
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
function useTesting() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
function testingState() {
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
async function attempt(work, failure) {
  try {
    return await work();
  } catch (e) {
    toast.error(`${failure}: ${e.message}`);
    return null;
  }
}
var jsonBody = (body) => ({ method: "PUT", body: JSON.stringify(body) });
var testing = {
  subscribe,
  async load() {
    try {
      const view = await call("/api/tests");
      set({ ...view, loaded: true, error: null });
    } catch (e) {
      set({ ...state, loaded: true, error: e.message });
    }
  },
  async refresh() {
    if (dirtyKeys.size > 0)
      return;
    await testing.load();
  },
  reset() {
    dirtyKeys.clear();
    set(EMPTY_TESTING);
  },
  setDirty(key, dirty) {
    if (dirty)
      dirtyKeys.add(key);
    else
      dirtyKeys.delete(key);
  },
  createCase(input) {
    return attempt(async () => {
      const { case: c } = await call("/api/tests/cases", {
        method: "POST",
        body: JSON.stringify(input)
      });
      set(applyEntity(state, "case", c));
      return c;
    }, "Could not create the test case");
  },
  updateCase(id, patch) {
    return attempt(async () => {
      const { case: c } = await call(`/api/tests/cases/${encodeURIComponent(id)}`, jsonBody(patch));
      set(applyEntity(state, "case", c));
      return c;
    }, "Could not save the test case");
  },
  deleteCase(id) {
    return attempt(async () => {
      await call(`/api/tests/cases/${encodeURIComponent(id)}`, { method: "DELETE" });
      set(removeEntity(state, "case", id));
      return true;
    }, "Could not delete the test case");
  },
  createPlan(input) {
    return attempt(async () => {
      const { plan } = await call("/api/tests/plans", {
        method: "POST",
        body: JSON.stringify(input)
      });
      set(applyEntity(state, "plan", plan));
      return plan;
    }, "Could not create the test plan");
  },
  updatePlan(id, patch) {
    return attempt(async () => {
      const { plan } = await call(`/api/tests/plans/${encodeURIComponent(id)}`, jsonBody(patch));
      set(applyEntity(state, "plan", plan));
      return plan;
    }, "Could not save the test plan");
  },
  deletePlan(id) {
    return attempt(async () => {
      await call(`/api/tests/plans/${encodeURIComponent(id)}`, { method: "DELETE" });
      set(removeEntity(state, "plan", id));
      return true;
    }, "Could not delete the test plan");
  },
  startExecution(planId, input = {}) {
    return attempt(async () => {
      const { execution } = await call(`/api/tests/plans/${encodeURIComponent(planId)}/executions`, { method: "POST", body: JSON.stringify(input) });
      set(applyEntity(state, "execution", execution));
      return execution;
    }, "Could not start the run");
  },
  setResult(executionId, caseId, input) {
    return attempt(async () => {
      const { execution } = await call(`/api/tests/executions/${encodeURIComponent(executionId)}/results/${encodeURIComponent(caseId)}`, jsonBody(input));
      set(applyEntity(state, "execution", execution));
      return execution;
    }, "Could not record the result");
  },
  updateExecution(id, patch) {
    return attempt(async () => {
      const { execution } = await call(`/api/tests/executions/${encodeURIComponent(id)}`, jsonBody(patch));
      set(applyEntity(state, "execution", execution));
      return execution;
    }, "Could not save the run");
  },
  deleteExecution(id) {
    return attempt(async () => {
      await call(`/api/tests/executions/${encodeURIComponent(id)}`, { method: "DELETE" });
      set(removeEntity(state, "execution", id));
      return true;
    }, "Could not delete the run");
  }
};
var byCreated = (a, b) => a.createdAt.localeCompare(b.createdAt);
function applyEntity(store, kind, entity) {
  const replace = (list, item) => [
    ...list.filter((x) => x.id !== item.id),
    item
  ];
  switch (kind) {
    case "case":
      return { ...store, cases: replace(store.cases, entity).sort(byCreated) };
    case "plan":
      return { ...store, plans: replace(store.plans, entity).sort(byCreated) };
    case "execution":
      return {
        ...store,
        executions: replace(store.executions, entity).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      };
  }
}
function removeEntity(store, kind, id) {
  switch (kind) {
    case "case":
      return {
        ...store,
        cases: store.cases.filter((c) => c.id !== id),
        plans: store.plans.map((p) => p.caseIds.includes(id) ? { ...p, caseIds: p.caseIds.filter((x) => x !== id) } : p)
      };
    case "plan":
      return { ...store, plans: store.plans.filter((p) => p.id !== id) };
    case "execution":
      return { ...store, executions: store.executions.filter((e) => e.id !== id) };
  }
}
var RESULT_ORDER = [
  "untested",
  "passed",
  "failed",
  "blocked",
  "skipped"
];
var RESULT_LABEL = {
  untested: "Untested",
  passed: "Passed",
  failed: "Failed",
  blocked: "Blocked",
  skipped: "Skipped"
};
var RESULT_KEYS = {
  u: "untested",
  p: "passed",
  f: "failed",
  b: "blocked",
  s: "skipped"
};
var PRIORITY_ORDER = ["low", "medium", "high"];
var PRIORITY_LABEL = {
  low: "Low",
  medium: "Medium",
  high: "High"
};
function executionProgress(exec) {
  const p = { total: 0, untested: 0, passed: 0, failed: 0, blocked: 0, skipped: 0, done: 0 };
  for (const caseId of exec.caseIds) {
    const status = exec.results[caseId]?.status ?? "untested";
    p.total++;
    p[status]++;
  }
  p.done = p.total - p.untested;
  return p;
}
function progressSummary(p) {
  if (p.total === 0)
    return "No cases";
  const parts = RESULT_ORDER.filter((s) => s !== "untested" && p[s] > 0).map((s) => `${p[s]} ${RESULT_LABEL[s].toLowerCase()}`);
  return `${p.done}/${p.total} run${parts.length ? ` · ${parts.join(", ")}` : ""}`;
}
function executionsOf(planId, executions) {
  return executions.filter((e) => e.planId === planId);
}
function latestResultFor(caseId, executions, planId) {
  for (const execution of executions) {
    if (planId !== undefined && execution.planId !== planId)
      continue;
    if (!execution.caseIds.includes(caseId))
      continue;
    const result = execution.results[caseId];
    if (result)
      return { result, execution };
  }
  return null;
}
function planRollup(plan, executions) {
  const runs = executionsOf(plan.id, executions);
  const latest = runs[0] ?? null;
  return { latest, progress: latest ? executionProgress(latest) : null, runs: runs.length };
}
function refHref(ref) {
  return ref.scenario ? scenarioPath(ref.fileName, ref.scenario) : featurePath(ref.fileName);
}
function refLabel(ref, features) {
  const feature = features.find((f) => f.fileName === ref.fileName);
  const name = feature?.name || ref.fileName.replace(/\.feature\.md$/, "").replace(new RegExp(`^${SPECS_FOLDER}/`), "");
  return ref.scenario ? `${name} › ${ref.scenario.name} v${ref.scenario.version}` : name;
}
function refKeyOf(ref) {
  return ref.scenario ? `${ref.fileName}#${ref.scenario.name}@v${ref.scenario.version}` : ref.fileName;
}
function assignableMembers(members, assigned) {
  if (!assigned || members.some((m) => m.name === assigned))
    return members;
  return [...members, { name: assigned }];
}
function testsTitle(view, store) {
  switch (view.kind) {
    case "plans":
      return "Test plans";
    case "cases":
      return "Test cases";
    case "case":
      return store.cases.find((c) => c.id === view.id)?.title ?? "Test case";
    case "plan":
      return store.plans.find((p) => p.id === view.id)?.name ?? "Test plan";
    case "run":
      return store.executions.find((e) => e.id === view.id)?.name ?? "Test run";
  }
}
function testsKey(view) {
  return "id" in view ? `tests:${view.kind}:${view.id}` : `tests:${view.kind}`;
}
function searchTests(query, store, limit = 20) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0)
    return [];
  const matches = (text) => {
    const t = text.toLowerCase();
    return words.every((w) => t.includes(w));
  };
  const hits = [];
  for (const p of store.plans) {
    if (matches(`${p.name}
${p.description}`)) {
      const view = { kind: "plan", id: p.id };
      hits.push({ kind: "plan", id: p.id, label: p.name, sub: `${p.caseIds.length} case(s)`, href: testsPath(view), view });
    }
  }
  for (const c of store.cases) {
    if (matches(`${c.title}
${c.body}`)) {
      const view = { kind: "case", id: c.id };
      hits.push({ kind: "case", id: c.id, label: c.title, sub: PRIORITY_LABEL[c.priority], href: testsPath(view), view });
    }
  }
  for (const e of store.executions) {
    if (matches(e.name)) {
      const plan = store.plans.find((p) => p.id === e.planId);
      const view = { kind: "run", id: e.id };
      hits.push({ kind: "run", id: e.id, label: e.name, sub: plan?.name ?? "Deleted plan", href: testsPath(view), view });
    }
  }
  return hits.slice(0, limit);
}

// specdriven-shim:app/react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/tests/src/ui/TestsPane.tsx
function spaClick(e, go) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
    return;
  e.preventDefault();
  go();
}
function initialsOf(name) {
  return name.split(/[\s._-]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
}
async function newPlanFlow(prompt, go) {
  const name = await prompt({
    title: "New test plan",
    hint: "A release, a sprint, a regression pass — whatever the run is for.",
    placeholder: "Release 1.2",
    confirmLabel: "Create"
  });
  if (!name || !cleanLine(name))
    return;
  const plan = await testing.createPlan({ name: cleanLine(name) });
  if (plan)
    go({ kind: "plan", id: plan.id }, { push: true });
}
async function newCaseFlow(prompt, go, planId) {
  const title = await prompt({
    title: "New test case",
    hint: "What the tester checks, in a line; the steps go in the case body.",
    placeholder: "Quote total includes the discount",
    confirmLabel: "Create"
  });
  if (!title || !cleanLine(title))
    return;
  const c = await testing.createCase({ title: cleanLine(title) });
  if (!c)
    return;
  if (planId) {
    const plan = testingState().plans.find((p) => p.id === planId);
    if (plan)
      await testing.updatePlan(planId, { caseIds: [...plan.caseIds, c.id] });
  }
  go({ kind: "case", id: c.id }, { push: true });
}
async function renamePlanFlow(plan, prompt) {
  const name = await prompt({ title: "Rename test plan", initial: plan.name, confirmLabel: "Rename" });
  const cleaned = cleanLine(name ?? "");
  if (cleaned && cleaned !== plan.name)
    await testing.updatePlan(plan.id, { name: cleaned });
}
async function renameCaseFlow(c, prompt) {
  const title = await prompt({ title: "Rename test case", initial: c.title, confirmLabel: "Rename" });
  const cleaned = cleanLine(title ?? "");
  if (cleaned && cleaned !== c.title)
    await testing.updateCase(c.id, { title: cleaned });
}
async function renameRunFlow(run, prompt) {
  const name = await prompt({ title: "Rename run", initial: run.name, confirmLabel: "Rename" });
  const cleaned = cleanLine(name ?? "");
  if (cleaned && cleaned !== run.name)
    await testing.updateExecution(run.id, { name: cleaned });
}
async function deletePlanFlow(plan, confirm, go, open) {
  const runs = executionsOf(plan.id, testingState().executions).length;
  const ok = await confirm({
    title: `Delete “${plan.name}”?`,
    body: runs ? `Its ${runs} run(s) stay in the run history, listed under a deleted plan. This cannot be undone once synced.` : "This cannot be undone once synced.",
    confirmLabel: "Delete"
  });
  if (!ok)
    return;
  if (await testing.deletePlan(plan.id)) {
    toast.success(`Deleted “${plan.name}”.`);
    if (open.kind === "plan" && open.id === plan.id)
      go({ kind: "plans" }, { push: true });
  }
}
async function deleteCaseFlow(c, confirm, go, open) {
  const inPlans = testingState().plans.filter((p) => p.caseIds.includes(c.id)).length;
  const ok = await confirm({
    title: `Delete “${c.title}”?`,
    body: `${inPlans ? `It leaves ${inPlans} plan(s); ` : ""}results already recorded for it stay in their runs. This cannot be undone once synced.`,
    confirmLabel: "Delete"
  });
  if (!ok)
    return;
  if (await testing.deleteCase(c.id)) {
    toast.success(`Deleted “${c.title}”.`);
    if (open.kind === "case" && open.id === c.id)
      go({ kind: "cases" }, { push: true });
  }
}
async function deleteRunFlow(run, confirm, go, open) {
  const ok = await confirm({
    title: `Delete “${run.name}”?`,
    body: "Every result recorded in this run goes with it. This cannot be undone once synced.",
    confirmLabel: "Delete"
  });
  if (!ok)
    return;
  if (await testing.deleteExecution(run.id)) {
    toast.success(`Deleted “${run.name}”.`);
    if (open.kind === "run" && open.id === run.id) {
      go(testingState().plans.some((p) => p.id === run.planId) ? { kind: "plan", id: run.planId } : { kind: "plans" }, { push: true });
    }
  }
}
async function copyTestsLink(view) {
  const path = testsPath(view);
  const url = shareUrl(path);
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied.");
  } catch {
    toast.error("Could not copy the link.");
  }
}
function ResultBadge({ status, muted = false }) {
  return /* @__PURE__ */ jsx("span", {
    className: `result-badge ${status}${muted ? " muted" : ""}`,
    children: RESULT_LABEL[status]
  });
}
function ProgressBar({ progress, label }) {
  const text = label ?? progressSummary(progress);
  return /* @__PURE__ */ jsxs("span", {
    className: "progress",
    title: text,
    children: [
      /* @__PURE__ */ jsxs("span", {
        className: "progress-bar",
        role: "img",
        "aria-label": text,
        children: [
          RESULT_ORDER.filter((s) => s !== "untested").map((s) => progress[s] > 0 ? /* @__PURE__ */ jsx("span", {
            className: `progress-seg ${s}`,
            style: { flexGrow: progress[s] }
          }, s) : null),
          progress.untested > 0 && /* @__PURE__ */ jsx("span", {
            className: "progress-seg untested",
            style: { flexGrow: progress.untested }
          })
        ]
      }),
      /* @__PURE__ */ jsx("span", {
        className: "progress-text",
        children: text
      })
    ]
  });
}
function PriorityChip({ priority }) {
  return /* @__PURE__ */ jsx("span", {
    className: `priority-chip ${priority}`,
    children: PRIORITY_LABEL[priority]
  });
}
function RefChip({
  spec,
  features,
  onRemove
}) {
  const feature = features.find((f) => f.fileName === spec.fileName);
  const status = spec.scenario ? feature?.scenarios.find((s) => s.name === spec.scenario.name && s.version === spec.scenario.version)?.status : undefined;
  return /* @__PURE__ */ jsxs("span", {
    className: "chip ref-chip",
    title: spec.fileName,
    children: [
      spec.scenario ? /* @__PURE__ */ jsx(StatusIcon, {
        status: status ?? "proposed",
        size: 12
      }) : /* @__PURE__ */ jsx(FileText, {
        size: 12,
        "aria-hidden": "true"
      }),
      /* @__PURE__ */ jsx("a", {
        href: refHref(spec),
        children: refLabel(spec, features)
      }),
      onRemove && /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "chip-x",
        "aria-label": "Remove reference",
        onClick: onRemove,
        children: /* @__PURE__ */ jsx(X, {
          size: 11,
          "aria-hidden": "true"
        })
      })
    ]
  });
}
function AssigneeChip({
  assigned,
  members,
  disabled,
  onPick
}) {
  const [open, setOpen] = useState(false);
  return /* @__PURE__ */ jsxs("span", {
    className: "chip-anchor tests-assignee-anchor",
    children: [
      /* @__PURE__ */ jsxs("button", {
        type: "button",
        className: `chip${assigned ? "" : " muted"}`,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-label": `Assigned: ${assigned ?? "nobody"}`,
        disabled,
        onClick: () => setOpen((o) => !o),
        children: [
          assigned ? /* @__PURE__ */ jsx("span", {
            className: "avatar chip-avatar",
            "aria-hidden": "true",
            children: initialsOf(assigned)
          }) : /* @__PURE__ */ jsx(UserRound, {
            size: 14,
            "aria-hidden": "true"
          }),
          assigned ?? "Unassigned"
        ]
      }),
      /* @__PURE__ */ jsx(Menu, {
        open,
        onClose: () => setOpen(false),
        label: "Assigned member",
        className: "chip-menu",
        containerSelector: ".tests-assignee-anchor",
        items: [
          { id: "", label: "Unassigned", checked: !assigned, onSelect: () => onPick("") },
          ...assignableMembers(members, assigned).map((m) => ({
            id: m.name,
            label: m.name,
            checked: assigned === m.name,
            icon: /* @__PURE__ */ jsx("span", {
              className: "avatar chip-avatar",
              "aria-hidden": "true",
              children: initialsOf(m.name)
            }),
            onSelect: () => onPick(m.name)
          }))
        ]
      })
    ]
  });
}
function MoreMenu({ label, items }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useEffect(() => {
    if (open)
      root.current?.querySelector('[role="menu"]')?.scrollIntoView({ block: "nearest" });
  }, [open]);
  return /* @__PURE__ */ jsxs("span", {
    ref: root,
    className: "tree-row-menu tests-more tests-more-anchor",
    children: [
      /* @__PURE__ */ jsx(Tooltip, {
        label: "More actions",
        children: /* @__PURE__ */ jsx("button", {
          type: "button",
          className: "ibtn",
          "aria-label": label,
          "aria-haspopup": "menu",
          "aria-expanded": open,
          onClick: () => setOpen((o) => !o),
          children: /* @__PURE__ */ jsx(Ellipsis, {
            size: 14,
            "aria-hidden": "true"
          })
        })
      }),
      /* @__PURE__ */ jsx(Menu, {
        open,
        onClose: () => setOpen(false),
        label,
        className: "tree-menu",
        containerSelector: ".tests-more",
        items
      })
    ]
  });
}
function PaneHeader({ crumbs, tail, actions }) {
  return /* @__PURE__ */ jsxs("header", {
    className: "editor-bar page-header",
    children: [
      /* @__PURE__ */ jsx(Breadcrumbs, {
        items: crumbs,
        tail: /* @__PURE__ */ jsx("span", {
          className: "crumb current plain",
          children: tail
        })
      }),
      /* @__PURE__ */ jsx("div", {
        className: "editor-actions page-actions",
        children: actions
      })
    ]
  });
}
function useAutosave(key, value, seconds, save) {
  const [draft, setDraft] = useState(value);
  const draftRef = useRef(value);
  draftRef.current = draft;
  const saved = useRef(value);
  const inFlight = useRef(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const keyRef = useRef(key);
  if (keyRef.current !== key) {
    keyRef.current = key;
    saved.current = value;
    draftRef.current = value;
    setDraft(value);
    setSavedAt(null);
  }
  useEffect(() => {
    const current = cleanText(saved.current);
    if (cleanText(draftRef.current) === current && cleanText(value) !== current) {
      saved.current = value;
      setDraft(value);
    }
  }, [value]);
  const tick = async () => {
    const text = draftRef.current;
    if (inFlight.current || cleanText(text) === cleanText(saved.current))
      return;
    inFlight.current = true;
    setSaving(true);
    const ok = await save(cleanText(text));
    inFlight.current = false;
    setSaving(false);
    if (ok !== null) {
      saved.current = text;
      setSavedAt(Date.now());
    }
  };
  const tickRef = useRef(tick);
  tickRef.current = tick;
  useEffect(() => {
    const id = setInterval(() => void tickRef.current(), Math.max(1, seconds) * 1000);
    return () => {
      clearInterval(id);
      tickRef.current();
    };
  }, [seconds, key]);
  const dirty = cleanText(draft) !== cleanText(saved.current);
  useEffect(() => {
    testing.setDirty(key, dirty);
    return () => testing.setDirty(key, false);
  }, [key, dirty]);
  return { draft, setDraft, saving, savedAt, dirty };
}
function TestsPane(props) {
  const store = useTesting();
  const { view, onNavigate } = props;
  if (store.error && !store.loaded) {
    return /* @__PURE__ */ jsx("p", {
      className: "error",
      children: store.error
    });
  }
  if (!store.loaded)
    return /* @__PURE__ */ jsx("p", {
      className: "hint",
      children: "Loading tests…"
    });
  switch (view.kind) {
    case "plans":
      return /* @__PURE__ */ jsx(PlansView, {
        ...props,
        store
      });
    case "cases":
      return /* @__PURE__ */ jsx(CasesView, {
        ...props,
        store
      });
    case "case": {
      const c = store.cases.find((x) => x.id === view.id);
      return c ? /* @__PURE__ */ jsx(CaseView, {
        ...props,
        store,
        testCase: c
      }) : /* @__PURE__ */ jsx(Missing, {
        what: "test case",
        go: onNavigate,
        to: { kind: "cases" }
      });
    }
    case "plan": {
      const p = store.plans.find((x) => x.id === view.id);
      return p ? /* @__PURE__ */ jsx(PlanView, {
        ...props,
        store,
        plan: p
      }) : /* @__PURE__ */ jsx(Missing, {
        what: "test plan",
        go: onNavigate,
        to: { kind: "plans" }
      });
    }
    case "run": {
      const e = store.executions.find((x) => x.id === view.id);
      return e ? /* @__PURE__ */ jsx(RunView, {
        ...props,
        store,
        run: e
      }) : /* @__PURE__ */ jsx(Missing, {
        what: "run",
        go: onNavigate,
        to: { kind: "plans" }
      });
    }
  }
}
function Missing({ what, go, to }) {
  return /* @__PURE__ */ jsxs("div", {
    className: "view-error",
    children: [
      /* @__PURE__ */ jsxs("p", {
        children: [
          "This ",
          what,
          " was not found — it may have been deleted, or the link is stale."
        ]
      }),
      /* @__PURE__ */ jsxs("a", {
        href: testsPath(to),
        onClick: (e) => spaClick(e, () => go(to, { push: true })),
        children: [
          "Back to the ",
          to.kind === "cases" ? "test cases" : "test plans"
        ]
      })
    ]
  });
}
function testsCrumb(go) {
  return {
    label: "Tests",
    href: "/tests",
    onClick: (e) => spaClick(e, () => go({ kind: "plans" }, { push: true }))
  };
}
function casesCrumb(go) {
  return {
    label: "Cases",
    href: "/tests/cases",
    onClick: (e) => spaClick(e, () => go({ kind: "cases" }, { push: true }))
  };
}
function ViewLink({ to, go, className, children, ...rest }) {
  return /* @__PURE__ */ jsx("a", {
    href: testsPath(to),
    className,
    onClick: (e) => spaClick(e, () => go(to, { push: true })),
    ...rest,
    children
  });
}
function PlansView({ store, repoCrumb, prompt, confirm, onNavigate, assignments }) {
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx(PaneHeader, {
        crumbs: [repoCrumb, testsCrumb(onNavigate)],
        tail: "Test plans",
        actions: /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsxs(ViewLink, {
              to: { kind: "cases" },
              go: onNavigate,
              className: "tests-link",
              children: [
                store.cases.length,
                " test case",
                store.cases.length === 1 ? "" : "s"
              ]
            }),
            /* @__PURE__ */ jsxs("button", {
              type: "button",
              className: "btn btn-primary",
              onClick: () => void newPlanFlow(prompt, onNavigate),
              children: [
                /* @__PURE__ */ jsx(Plus, {
                  size: 14,
                  "aria-hidden": "true"
                }),
                " New plan"
              ]
            })
          ]
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "tests-body tests-fill",
        children: [
          store.plans.length === 0 ? /* @__PURE__ */ jsxs("div", {
            className: "tests-empty",
            children: [
              /* @__PURE__ */ jsx(FlaskConical, {
                size: 28,
                "aria-hidden": "true"
              }),
              /* @__PURE__ */ jsx("p", {
                children: "No test plans yet."
              }),
              /* @__PURE__ */ jsx("p", {
                className: "hint",
                children: "A plan groups test cases from the library; each run of it records a result per case."
              }),
              /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn btn-primary",
                onClick: () => void newPlanFlow(prompt, onNavigate),
                children: "+ New plan"
              })
            ]
          }) : /* @__PURE__ */ jsxs("table", {
            className: "tests-table",
            children: [
              /* @__PURE__ */ jsx("thead", {
                children: /* @__PURE__ */ jsxs("tr", {
                  children: [
                    /* @__PURE__ */ jsx("th", {
                      children: "Plan"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      className: "num",
                      children: "Cases"
                    }),
                    assignments && /* @__PURE__ */ jsx("th", {
                      children: "Assigned"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      children: "Latest run"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      className: "wide",
                      children: "Progress"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      className: "actions"
                    })
                  ]
                })
              }),
              /* @__PURE__ */ jsx("tbody", {
                children: store.plans.map((plan) => /* @__PURE__ */ jsx(PlanRow, {
                  plan,
                  executions: store.executions,
                  assignments,
                  go: onNavigate,
                  menu: /* @__PURE__ */ jsx(MoreMenu, {
                    label: `Menu for ${plan.name}`,
                    items: [
                      { id: "rename", label: "Rename", icon: /* @__PURE__ */ jsx(Pencil, {
                        size: 13
                      }), onSelect: () => void renamePlanFlow(plan, prompt) },
                      { id: "copy", label: "Copy link", icon: /* @__PURE__ */ jsx(Link, {
                        size: 13
                      }), onSelect: () => void copyTestsLink({ kind: "plan", id: plan.id }) },
                      { id: "delete", label: "Delete", icon: /* @__PURE__ */ jsx(Trash, {
                        size: 13
                      }), danger: true, onSelect: () => void deletePlanFlow(plan, confirm, onNavigate, { kind: "plans" }) }
                    ]
                  })
                }, plan.id))
              })
            ]
          }),
          store.executions.length > 0 && /* @__PURE__ */ jsxs("section", {
            className: "tests-section",
            children: [
              /* @__PURE__ */ jsx("h3", {
                children: "Recent runs"
              }),
              /* @__PURE__ */ jsxs("table", {
                className: "tests-table",
                children: [
                  /* @__PURE__ */ jsx("thead", {
                    children: /* @__PURE__ */ jsxs("tr", {
                      children: [
                        /* @__PURE__ */ jsx("th", {
                          children: "Run"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          children: "Plan"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          children: "Started"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          className: "wide",
                          children: "Progress"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          children: "State"
                        })
                      ]
                    })
                  }),
                  /* @__PURE__ */ jsx("tbody", {
                    children: store.executions.slice(0, 10).map((run) => /* @__PURE__ */ jsx(RunRow, {
                      run,
                      plan: store.plans.find((p) => p.id === run.planId) ?? null,
                      go: onNavigate,
                      showPlan: true
                    }, run.id))
                  })
                ]
              })
            ]
          })
        ]
      })
    ]
  });
}
function PlanRow({
  plan,
  executions,
  assignments,
  go,
  menu
}) {
  const { latest, progress, runs } = planRollup(plan, executions);
  return /* @__PURE__ */ jsxs("tr", {
    className: "plan-row",
    children: [
      /* @__PURE__ */ jsx("td", {
        children: /* @__PURE__ */ jsx(ViewLink, {
          to: { kind: "plan", id: plan.id },
          go,
          className: "tests-title",
          children: plan.name
        })
      }),
      /* @__PURE__ */ jsx("td", {
        className: "num",
        children: plan.caseIds.length
      }),
      assignments && /* @__PURE__ */ jsx("td", {
        className: "muted",
        children: plan.assigned ?? "—"
      }),
      /* @__PURE__ */ jsxs("td", {
        children: [
          latest ? /* @__PURE__ */ jsx(ViewLink, {
            to: { kind: "run", id: latest.id },
            go,
            children: latest.name
          }) : /* @__PURE__ */ jsx("span", {
            className: "muted",
            children: "Never run"
          }),
          runs > 1 && /* @__PURE__ */ jsxs("span", {
            className: "muted",
            children: [
              " · ",
              runs,
              " runs"
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx("td", {
        className: "wide",
        children: progress ? /* @__PURE__ */ jsx(ProgressBar, {
          progress
        }) : null
      }),
      /* @__PURE__ */ jsx("td", {
        className: "actions",
        children: menu
      })
    ]
  });
}
function RunRow({
  run,
  plan,
  go,
  showPlan = false,
  menu
}) {
  const progress = executionProgress(run);
  return /* @__PURE__ */ jsxs("tr", {
    className: "run-row",
    children: [
      /* @__PURE__ */ jsx("td", {
        children: /* @__PURE__ */ jsx(ViewLink, {
          to: { kind: "run", id: run.id },
          go,
          className: "tests-title",
          children: run.name
        })
      }),
      showPlan && /* @__PURE__ */ jsx("td", {
        children: plan ? /* @__PURE__ */ jsx(ViewLink, {
          to: { kind: "plan", id: plan.id },
          go,
          children: plan.name
        }) : /* @__PURE__ */ jsx("span", {
          className: "muted",
          children: "Deleted plan"
        })
      }),
      /* @__PURE__ */ jsx("td", {
        className: "muted",
        children: formatWhen(run.startedAt)
      }),
      /* @__PURE__ */ jsx("td", {
        className: "wide",
        children: /* @__PURE__ */ jsx(ProgressBar, {
          progress
        })
      }),
      /* @__PURE__ */ jsx("td", {
        children: /* @__PURE__ */ jsx("span", {
          className: `run-state${run.finishedAt ? " finished" : ""}`,
          children: run.finishedAt ? `Finished ${formatWhen(run.finishedAt)}` : "In progress"
        })
      }),
      menu !== undefined && /* @__PURE__ */ jsx("td", {
        className: "actions",
        children: menu
      })
    ]
  });
}
function CasesView({ store, features, repoCrumb, prompt, confirm, onNavigate }) {
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx(PaneHeader, {
        crumbs: [repoCrumb, testsCrumb(onNavigate)],
        tail: "Test cases",
        actions: /* @__PURE__ */ jsxs("button", {
          type: "button",
          className: "btn btn-primary",
          onClick: () => void newCaseFlow(prompt, onNavigate),
          children: [
            /* @__PURE__ */ jsx(Plus, {
              size: 14,
              "aria-hidden": "true"
            }),
            " New case"
          ]
        })
      }),
      /* @__PURE__ */ jsx("div", {
        className: "tests-body tests-fill",
        children: store.cases.length === 0 ? /* @__PURE__ */ jsxs("div", {
          className: "tests-empty",
          children: [
            /* @__PURE__ */ jsx(FlaskConical, {
              size: 28,
              "aria-hidden": "true"
            }),
            /* @__PURE__ */ jsx("p", {
              children: "No test cases yet."
            }),
            /* @__PURE__ */ jsx("p", {
              className: "hint",
              children: "A case is what a tester checks; it can point at the features and scenarios it covers."
            }),
            /* @__PURE__ */ jsx("button", {
              type: "button",
              className: "btn btn-primary",
              onClick: () => void newCaseFlow(prompt, onNavigate),
              children: "+ New case"
            })
          ]
        }) : /* @__PURE__ */ jsxs("table", {
          className: "tests-table",
          children: [
            /* @__PURE__ */ jsx("thead", {
              children: /* @__PURE__ */ jsxs("tr", {
                children: [
                  /* @__PURE__ */ jsx("th", {
                    children: "Test case"
                  }),
                  /* @__PURE__ */ jsx("th", {
                    children: "Priority"
                  }),
                  /* @__PURE__ */ jsx("th", {
                    children: "Covers"
                  }),
                  /* @__PURE__ */ jsx("th", {
                    children: "Latest result"
                  }),
                  /* @__PURE__ */ jsx("th", {
                    className: "actions"
                  })
                ]
              })
            }),
            /* @__PURE__ */ jsx("tbody", {
              children: store.cases.map((c) => {
                const latest = latestResultFor(c.id, store.executions);
                return /* @__PURE__ */ jsxs("tr", {
                  children: [
                    /* @__PURE__ */ jsx("td", {
                      children: /* @__PURE__ */ jsx(ViewLink, {
                        to: { kind: "case", id: c.id },
                        go: onNavigate,
                        className: "tests-title",
                        children: c.title
                      })
                    }),
                    /* @__PURE__ */ jsx("td", {
                      children: /* @__PURE__ */ jsx(PriorityChip, {
                        priority: c.priority
                      })
                    }),
                    /* @__PURE__ */ jsx("td", {
                      children: /* @__PURE__ */ jsx("div", {
                        className: "refs-cell",
                        children: c.refs.length === 0 ? /* @__PURE__ */ jsx("span", {
                          className: "muted",
                          children: "—"
                        }) : c.refs.map((r) => /* @__PURE__ */ jsx(RefChip, {
                          spec: r,
                          features
                        }, refKeyOf(r)))
                      })
                    }),
                    /* @__PURE__ */ jsx("td", {
                      children: latest ? /* @__PURE__ */ jsxs(Fragment2, {
                        children: [
                          /* @__PURE__ */ jsx(ResultBadge, {
                            status: latest.result.status
                          }),
                          " ",
                          /* @__PURE__ */ jsx(ViewLink, {
                            to: { kind: "run", id: latest.execution.id },
                            go: onNavigate,
                            className: "muted",
                            children: latest.execution.name
                          })
                        ]
                      }) : /* @__PURE__ */ jsx(ResultBadge, {
                        status: "untested",
                        muted: true
                      })
                    }),
                    /* @__PURE__ */ jsx("td", {
                      className: "actions",
                      children: /* @__PURE__ */ jsx(MoreMenu, {
                        label: `Menu for ${c.title}`,
                        items: [
                          { id: "rename", label: "Rename", icon: /* @__PURE__ */ jsx(Pencil, {
                            size: 13
                          }), onSelect: () => void renameCaseFlow(c, prompt) },
                          { id: "copy", label: "Copy link", icon: /* @__PURE__ */ jsx(Link, {
                            size: 13
                          }), onSelect: () => void copyTestsLink({ kind: "case", id: c.id }) },
                          { id: "delete", label: "Delete", icon: /* @__PURE__ */ jsx(Trash, {
                            size: 13
                          }), danger: true, onSelect: () => void deleteCaseFlow(c, confirm, onNavigate, { kind: "cases" }) }
                        ]
                      })
                    })
                  ]
                }, c.id);
              })
            })
          ]
        })
      })
    ]
  });
}
function CaseView({ store, testCase: c, features, repoCrumb, autosaveSeconds, prompt, confirm, onNavigate }) {
  const syncProblem = useSyncProblem();
  const body = useAutosave(`case:${c.id}`, c.body, autosaveSeconds, (text) => testing.updateCase(c.id, { body: text }));
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [refsOpen, setRefsOpen] = useState(false);
  const inPlans = store.plans.filter((p) => p.caseIds.includes(c.id));
  const latest = latestResultFor(c.id, store.executions);
  const setRefs = (refs) => void testing.updateCase(c.id, { refs });
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx(PaneHeader, {
        crumbs: [repoCrumb, testsCrumb(onNavigate), casesCrumb(onNavigate)],
        tail: c.title,
        actions: /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsx(SaveIndicator, {
              saving: body.saving,
              savedAt: body.savedAt,
              dirty: body.dirty
            }),
            /* @__PURE__ */ jsx("span", {
              className: syncProblem !== null ? "readme-hint sync-failing" : "readme-hint",
              children: `Autosaves every ${autosaveSeconds}s; ${pushHint(syncProblem)}`
            }),
            /* @__PURE__ */ jsx(MoreMenu, {
              label: `Menu for ${c.title}`,
              items: [
                { id: "rename", label: "Rename", icon: /* @__PURE__ */ jsx(Pencil, {
                  size: 13
                }), onSelect: () => void renameCaseFlow(c, prompt) },
                { id: "copy", label: "Copy link", icon: /* @__PURE__ */ jsx(Link, {
                  size: 13
                }), onSelect: () => void copyTestsLink({ kind: "case", id: c.id }) },
                { id: "delete", label: "Delete", icon: /* @__PURE__ */ jsx(Trash, {
                  size: 13
                }), danger: true, onSelect: () => void deleteCaseFlow(c, confirm, onNavigate, { kind: "case", id: c.id }) }
              ]
            })
          ]
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "props",
        children: [
          /* @__PURE__ */ jsxs("span", {
            className: "chip-anchor tests-priority-anchor",
            children: [
              /* @__PURE__ */ jsxs("button", {
                type: "button",
                className: "chip",
                "aria-haspopup": "menu",
                "aria-expanded": priorityOpen,
                "aria-label": `Priority: ${PRIORITY_LABEL[c.priority]}`,
                onClick: () => setPriorityOpen((o) => !o),
                children: [
                  /* @__PURE__ */ jsx(PriorityChip, {
                    priority: c.priority
                  }),
                  /* @__PURE__ */ jsx(ChevronDown, {
                    size: 12,
                    "aria-hidden": "true"
                  })
                ]
              }),
              /* @__PURE__ */ jsx(Menu, {
                open: priorityOpen,
                onClose: () => setPriorityOpen(false),
                label: "Priority",
                className: "chip-menu",
                containerSelector: ".tests-priority-anchor",
                items: PRIORITY_ORDER.map((p) => ({
                  id: p,
                  label: PRIORITY_LABEL[p],
                  checked: c.priority === p,
                  onSelect: () => void testing.updateCase(c.id, { priority: p })
                }))
              })
            ]
          }),
          latest && /* @__PURE__ */ jsxs("span", {
            className: "chip",
            title: `Latest result, in ${latest.execution.name}`,
            children: [
              /* @__PURE__ */ jsx(ResultBadge, {
                status: latest.result.status
              }),
              /* @__PURE__ */ jsx(ViewLink, {
                to: { kind: "run", id: latest.execution.id },
                go: onNavigate,
                className: "muted",
                children: latest.execution.name
              })
            ]
          }),
          inPlans.map((p) => /* @__PURE__ */ jsxs(ViewLink, {
            to: { kind: "plan", id: p.id },
            go: onNavigate,
            className: "chip muted",
            title: "In this plan",
            children: [
              /* @__PURE__ */ jsx(FlaskConical, {
                size: 12,
                "aria-hidden": "true"
              }),
              " ",
              p.name
            ]
          }, p.id))
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "props refs-row",
        children: [
          /* @__PURE__ */ jsx("span", {
            className: "props-label",
            children: "Covers"
          }),
          c.refs.map((r) => /* @__PURE__ */ jsx(RefChip, {
            spec: r,
            features,
            onRemove: () => setRefs(c.refs.filter((x) => refKeyOf(x) !== refKeyOf(r)))
          }, refKeyOf(r))),
          /* @__PURE__ */ jsxs("span", {
            className: "chip-anchor tests-refs-anchor",
            children: [
              /* @__PURE__ */ jsxs("button", {
                type: "button",
                className: "chip muted",
                "aria-haspopup": "dialog",
                "aria-expanded": refsOpen,
                onClick: () => setRefsOpen((o) => !o),
                children: [
                  /* @__PURE__ */ jsx(Plus, {
                    size: 12,
                    "aria-hidden": "true"
                  }),
                  " Add reference"
                ]
              }),
              /* @__PURE__ */ jsx(Popover, {
                open: refsOpen,
                onClose: () => setRefsOpen(false),
                label: "Add a feature or scenario",
                className: "chip-popover ref-picker",
                containerSelector: ".tests-refs-anchor",
                children: /* @__PURE__ */ jsx(RefPicker, {
                  features,
                  refs: c.refs,
                  onChange: setRefs
                })
              })
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx(MarkdownEditor, {
        value: body.draft,
        onChange: body.setDraft,
        placeholder: "Preconditions, steps and expected results, in Markdown…"
      })
    ]
  });
}
function RefPicker({
  features,
  refs,
  onChange
}) {
  const [filter, setFilter] = useState("");
  const [openFeature, setOpenFeature] = useState(null);
  const keys = new Set(refs.map(refKeyOf));
  const toggle = (ref) => {
    const key = refKeyOf(ref);
    onChange(keys.has(key) ? refs.filter((r) => refKeyOf(r) !== key) : [...refs, ref]);
  };
  const q = filter.trim().toLowerCase();
  const shown = features.filter((f) => !q || f.name.toLowerCase().includes(q) || f.fileName.toLowerCase().includes(q) || f.scenarios.some((s) => s.name.toLowerCase().includes(q)));
  return /* @__PURE__ */ jsxs("div", {
    className: "ref-picker-body",
    children: [
      /* @__PURE__ */ jsx("input", {
        type: "search",
        className: "tests-input",
        placeholder: "Filter features and scenarios…",
        value: filter,
        onChange: (e) => setFilter(e.target.value),
        "aria-label": "Filter features and scenarios"
      }),
      /* @__PURE__ */ jsxs("ul", {
        className: "ref-picker-list",
        children: [
          shown.length === 0 && /* @__PURE__ */ jsx("li", {
            className: "muted",
            children: "No features match."
          }),
          shown.map((f) => {
            const whole = { fileName: f.fileName };
            const unfolded = openFeature === f.fileName || Boolean(q);
            return /* @__PURE__ */ jsxs("li", {
              children: [
                /* @__PURE__ */ jsxs("div", {
                  className: "ref-picker-row",
                  children: [
                    /* @__PURE__ */ jsx("button", {
                      type: "button",
                      className: "ref-picker-twist",
                      "aria-label": unfolded ? "Hide scenarios" : "Show scenarios",
                      "aria-expanded": unfolded,
                      onClick: () => setOpenFeature(unfolded ? null : f.fileName),
                      children: unfolded ? /* @__PURE__ */ jsx(ChevronDown, {
                        size: 12
                      }) : /* @__PURE__ */ jsx(ChevronUp, {
                        size: 12,
                        style: { transform: "rotate(90deg)" }
                      })
                    }),
                    /* @__PURE__ */ jsxs("label", {
                      children: [
                        /* @__PURE__ */ jsx("input", {
                          type: "checkbox",
                          checked: keys.has(refKeyOf(whole)),
                          onChange: () => toggle(whole)
                        }),
                        /* @__PURE__ */ jsx(FileText, {
                          size: 12,
                          "aria-hidden": "true"
                        }),
                        " ",
                        f.name
                      ]
                    })
                  ]
                }),
                unfolded && /* @__PURE__ */ jsx("ul", {
                  children: f.scenarios.filter((s) => !q || s.name.toLowerCase().includes(q) || f.name.toLowerCase().includes(q)).map((s) => {
                    const ref = { fileName: f.fileName, scenario: { name: s.name, version: s.version } };
                    return /* @__PURE__ */ jsx("li", {
                      className: "ref-picker-row nested",
                      children: /* @__PURE__ */ jsxs("label", {
                        children: [
                          /* @__PURE__ */ jsx("input", {
                            type: "checkbox",
                            checked: keys.has(refKeyOf(ref)),
                            onChange: () => toggle(ref)
                          }),
                          /* @__PURE__ */ jsx(StatusIcon, {
                            status: s.status,
                            size: 12
                          }),
                          " ",
                          s.name,
                          " ",
                          /* @__PURE__ */ jsxs("span", {
                            className: "muted",
                            children: [
                              "v",
                              s.version
                            ]
                          })
                        ]
                      })
                    }, `${s.name}@${s.version}`);
                  })
                })
              ]
            }, f.fileName);
          })
        ]
      })
    ]
  });
}
function PlanView({ store, plan, features, members, assignments, repoCrumb, autosaveSeconds, prompt, confirm, onNavigate }) {
  const description = useAutosave(`plan:${plan.id}`, plan.description, autosaveSeconds, (text) => testing.updatePlan(plan.id, { description: text }));
  const [addOpen, setAddOpen] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const runs = executionsOf(plan.id, store.executions);
  const cases = plan.caseIds.map((id) => store.cases.find((c) => c.id === id)).filter((c) => c !== undefined);
  const available = store.cases.filter((c) => !plan.caseIds.includes(c.id));
  const setCaseIds = (caseIds) => void testing.updatePlan(plan.id, { caseIds });
  const move = (id, delta) => {
    const ids = [...plan.caseIds];
    const i = ids.indexOf(id);
    const j = i + delta;
    if (i === -1 || j < 0 || j >= ids.length)
      return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setCaseIds(ids);
  };
  const startRun = async () => {
    const run = await testing.startExecution(plan.id);
    if (run)
      onNavigate({ kind: "run", id: run.id }, { push: true });
  };
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx(PaneHeader, {
        crumbs: [repoCrumb, testsCrumb(onNavigate)],
        tail: plan.name,
        actions: /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsx(SaveIndicator, {
              saving: description.saving,
              savedAt: description.savedAt,
              dirty: description.dirty
            }),
            /* @__PURE__ */ jsxs("button", {
              type: "button",
              className: "btn btn-primary",
              disabled: plan.caseIds.length === 0,
              title: plan.caseIds.length === 0 ? "Add test cases first" : "Start a run of this plan",
              onClick: () => void startRun(),
              children: [
                /* @__PURE__ */ jsx(Play, {
                  size: 14,
                  "aria-hidden": "true"
                }),
                " Start run"
              ]
            }),
            /* @__PURE__ */ jsx(MoreMenu, {
              label: `Menu for ${plan.name}`,
              items: [
                { id: "rename", label: "Rename", icon: /* @__PURE__ */ jsx(Pencil, {
                  size: 13
                }), onSelect: () => void renamePlanFlow(plan, prompt) },
                { id: "copy", label: "Copy link", icon: /* @__PURE__ */ jsx(Link, {
                  size: 13
                }), onSelect: () => void copyTestsLink({ kind: "plan", id: plan.id }) },
                { id: "delete", label: "Delete", icon: /* @__PURE__ */ jsx(Trash, {
                  size: 13
                }), danger: true, onSelect: () => void deletePlanFlow(plan, confirm, onNavigate, { kind: "plan", id: plan.id }) }
              ]
            })
          ]
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "props",
        children: [
          assignments && /* @__PURE__ */ jsx(AssigneeChip, {
            assigned: plan.assigned,
            members,
            disabled: assigning,
            onPick: (name) => {
              setAssigning(true);
              testing.updatePlan(plan.id, { assigned: name || null }).finally(() => setAssigning(false));
            }
          }),
          /* @__PURE__ */ jsxs("span", {
            className: "chip muted",
            children: [
              plan.caseIds.length,
              " case",
              plan.caseIds.length === 1 ? "" : "s"
            ]
          }),
          runs[0] && /* @__PURE__ */ jsx("span", {
            className: "chip",
            title: "Latest run",
            children: /* @__PURE__ */ jsx(ProgressBar, {
              progress: executionProgress(runs[0])
            })
          })
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "tests-body tests-fill",
        children: [
          /* @__PURE__ */ jsx("section", {
            className: "tests-section",
            children: /* @__PURE__ */ jsx(MarkdownEditor, {
              value: description.draft,
              onChange: description.setDraft,
              placeholder: "What this plan covers, scope, environment… (Markdown)"
            })
          }),
          /* @__PURE__ */ jsxs("section", {
            className: "tests-section",
            children: [
              /* @__PURE__ */ jsxs("div", {
                className: "tests-section-head",
                children: [
                  /* @__PURE__ */ jsx("h3", {
                    children: "Test cases"
                  }),
                  /* @__PURE__ */ jsxs("span", {
                    className: "chip-anchor tests-add-anchor",
                    children: [
                      /* @__PURE__ */ jsxs("button", {
                        type: "button",
                        className: "btn btn-secondary",
                        "aria-haspopup": "dialog",
                        "aria-expanded": addOpen,
                        onClick: () => setAddOpen((o) => !o),
                        children: [
                          /* @__PURE__ */ jsx(Plus, {
                            size: 13,
                            "aria-hidden": "true"
                          }),
                          " Add cases"
                        ]
                      }),
                      /* @__PURE__ */ jsx(Popover, {
                        open: addOpen,
                        onClose: () => setAddOpen(false),
                        label: "Add test cases",
                        className: "chip-popover case-picker",
                        containerSelector: ".tests-add-anchor",
                        children: /* @__PURE__ */ jsx(CasePicker, {
                          cases: available,
                          onAdd: (id) => setCaseIds([...plan.caseIds, id]),
                          onNew: () => {
                            setAddOpen(false);
                            newCaseFlow(prompt, onNavigate, plan.id);
                          }
                        })
                      })
                    ]
                  })
                ]
              }),
              cases.length === 0 ? /* @__PURE__ */ jsx("p", {
                className: "empty",
                children: "No test cases in this plan yet — add some from the library."
              }) : /* @__PURE__ */ jsxs("table", {
                className: "tests-table",
                children: [
                  /* @__PURE__ */ jsx("thead", {
                    children: /* @__PURE__ */ jsxs("tr", {
                      children: [
                        /* @__PURE__ */ jsx("th", {
                          className: "num",
                          children: "#"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          children: "Test case"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          children: "Priority"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          children: "Covers"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          children: "Latest result"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          className: "actions"
                        })
                      ]
                    })
                  }),
                  /* @__PURE__ */ jsx("tbody", {
                    children: cases.map((c, i) => {
                      const latest = latestResultFor(c.id, store.executions, plan.id);
                      return /* @__PURE__ */ jsxs("tr", {
                        children: [
                          /* @__PURE__ */ jsx("td", {
                            className: "num muted",
                            children: i + 1
                          }),
                          /* @__PURE__ */ jsx("td", {
                            children: /* @__PURE__ */ jsx(ViewLink, {
                              to: { kind: "case", id: c.id },
                              go: onNavigate,
                              className: "tests-title",
                              children: c.title
                            })
                          }),
                          /* @__PURE__ */ jsx("td", {
                            children: /* @__PURE__ */ jsx(PriorityChip, {
                              priority: c.priority
                            })
                          }),
                          /* @__PURE__ */ jsx("td", {
                            children: /* @__PURE__ */ jsx("div", {
                              className: "refs-cell",
                              children: c.refs.map((r) => /* @__PURE__ */ jsx(RefChip, {
                                spec: r,
                                features
                              }, refKeyOf(r)))
                            })
                          }),
                          /* @__PURE__ */ jsx("td", {
                            children: latest ? /* @__PURE__ */ jsx(ResultBadge, {
                              status: latest.result.status
                            }) : /* @__PURE__ */ jsx(ResultBadge, {
                              status: "untested",
                              muted: true
                            })
                          }),
                          /* @__PURE__ */ jsxs("td", {
                            className: "actions row-tools",
                            children: [
                              /* @__PURE__ */ jsx("button", {
                                type: "button",
                                className: "ibtn",
                                "aria-label": "Move up",
                                disabled: i === 0,
                                onClick: () => move(c.id, -1),
                                children: /* @__PURE__ */ jsx(ChevronUp, {
                                  size: 13,
                                  "aria-hidden": "true"
                                })
                              }),
                              /* @__PURE__ */ jsx("button", {
                                type: "button",
                                className: "ibtn",
                                "aria-label": "Move down",
                                disabled: i === cases.length - 1,
                                onClick: () => move(c.id, 1),
                                children: /* @__PURE__ */ jsx(ChevronDown, {
                                  size: 13,
                                  "aria-hidden": "true"
                                })
                              }),
                              /* @__PURE__ */ jsx("button", {
                                type: "button",
                                className: "ibtn",
                                "aria-label": `Remove ${c.title} from the plan`,
                                onClick: () => setCaseIds(plan.caseIds.filter((x) => x !== c.id)),
                                children: /* @__PURE__ */ jsx(X, {
                                  size: 13,
                                  "aria-hidden": "true"
                                })
                              })
                            ]
                          })
                        ]
                      }, c.id);
                    })
                  })
                ]
              })
            ]
          }),
          /* @__PURE__ */ jsxs("section", {
            className: "tests-section",
            children: [
              /* @__PURE__ */ jsx("div", {
                className: "tests-section-head",
                children: /* @__PURE__ */ jsx("h3", {
                  children: "Runs"
                })
              }),
              runs.length === 0 ? /* @__PURE__ */ jsx("p", {
                className: "empty",
                children: "Not run yet."
              }) : /* @__PURE__ */ jsxs("table", {
                className: "tests-table",
                children: [
                  /* @__PURE__ */ jsx("thead", {
                    children: /* @__PURE__ */ jsxs("tr", {
                      children: [
                        /* @__PURE__ */ jsx("th", {
                          children: "Run"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          children: "Started"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          className: "wide",
                          children: "Progress"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          children: "State"
                        }),
                        /* @__PURE__ */ jsx("th", {
                          className: "actions"
                        })
                      ]
                    })
                  }),
                  /* @__PURE__ */ jsx("tbody", {
                    children: runs.map((run) => /* @__PURE__ */ jsx(RunRow, {
                      run,
                      plan,
                      go: onNavigate,
                      menu: /* @__PURE__ */ jsx(MoreMenu, {
                        label: `Menu for ${run.name}`,
                        items: [
                          { id: "rename", label: "Rename", icon: /* @__PURE__ */ jsx(Pencil, {
                            size: 13
                          }), onSelect: () => void renameRunFlow(run, prompt) },
                          { id: "copy", label: "Copy link", icon: /* @__PURE__ */ jsx(Link, {
                            size: 13
                          }), onSelect: () => void copyTestsLink({ kind: "run", id: run.id }) },
                          { id: "delete", label: "Delete", icon: /* @__PURE__ */ jsx(Trash, {
                            size: 13
                          }), danger: true, onSelect: () => void deleteRunFlow(run, confirm, onNavigate, { kind: "plan", id: plan.id }) }
                        ]
                      })
                    }, run.id))
                  })
                ]
              })
            ]
          })
        ]
      })
    ]
  });
}
function CasePicker({ cases, onAdd, onNew }) {
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();
  const shown = cases.filter((c) => !q || c.title.toLowerCase().includes(q));
  return /* @__PURE__ */ jsxs("div", {
    className: "ref-picker-body",
    children: [
      /* @__PURE__ */ jsx("input", {
        type: "search",
        className: "tests-input",
        placeholder: "Filter test cases…",
        value: filter,
        onChange: (e) => setFilter(e.target.value),
        "aria-label": "Filter test cases"
      }),
      /* @__PURE__ */ jsxs("ul", {
        className: "ref-picker-list",
        children: [
          shown.length === 0 && /* @__PURE__ */ jsx("li", {
            className: "muted",
            children: cases.length === 0 ? "No test cases left to add — create one below." : "No cases match."
          }),
          shown.map((c) => /* @__PURE__ */ jsx("li", {
            className: "ref-picker-row",
            children: /* @__PURE__ */ jsxs("button", {
              type: "button",
              className: "case-pick",
              onClick: () => onAdd(c.id),
              children: [
                /* @__PURE__ */ jsx(Plus, {
                  size: 12,
                  "aria-hidden": "true"
                }),
                " ",
                c.title,
                " ",
                /* @__PURE__ */ jsx(PriorityChip, {
                  priority: c.priority
                })
              ]
            })
          }, c.id))
        ]
      }),
      /* @__PURE__ */ jsx("div", {
        className: "dialog-actions",
        children: /* @__PURE__ */ jsx("button", {
          type: "button",
          className: "btn btn-secondary",
          onClick: onNew,
          children: "+ New case in this plan"
        })
      })
    ]
  });
}
function RunView({ store, run, features, members, assignments, repoCrumb, prompt, confirm, onNavigate }) {
  const plan = store.plans.find((p) => p.id === run.planId) ?? null;
  const progress = executionProgress(run);
  const [assigning, setAssigning] = useState(false);
  const finish = async () => {
    if (progress.untested > 0) {
      const ok = await confirm({
        title: "Finish the run?",
        body: `${progress.untested} case(s) are still untested. They stay untested in this run.`,
        confirmLabel: "Finish"
      });
      if (!ok)
        return;
    }
    await testing.updateExecution(run.id, { finish: true });
  };
  const planCrumb = plan ? { label: plan.name, href: testsPath({ kind: "plan", id: plan.id }), onClick: (e) => spaClick(e, () => onNavigate({ kind: "plan", id: plan.id }, { push: true })) } : { label: "Deleted plan" };
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx(PaneHeader, {
        crumbs: [repoCrumb, testsCrumb(onNavigate), planCrumb],
        tail: run.name,
        actions: /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            run.finishedAt ? /* @__PURE__ */ jsx("button", {
              type: "button",
              className: "btn btn-secondary",
              onClick: () => void testing.updateExecution(run.id, { finish: false }),
              children: "Reopen"
            }) : /* @__PURE__ */ jsxs("button", {
              type: "button",
              className: "btn btn-primary",
              onClick: () => void finish(),
              children: [
                /* @__PURE__ */ jsx(Check, {
                  size: 14,
                  "aria-hidden": "true"
                }),
                " Finish run"
              ]
            }),
            /* @__PURE__ */ jsx(MoreMenu, {
              label: `Menu for ${run.name}`,
              items: [
                { id: "rename", label: "Rename", icon: /* @__PURE__ */ jsx(Pencil, {
                  size: 13
                }), onSelect: () => void renameRunFlow(run, prompt) },
                { id: "copy", label: "Copy link", icon: /* @__PURE__ */ jsx(Link, {
                  size: 13
                }), onSelect: () => void copyTestsLink({ kind: "run", id: run.id }) },
                { id: "delete", label: "Delete", icon: /* @__PURE__ */ jsx(Trash, {
                  size: 13
                }), danger: true, onSelect: () => void deleteRunFlow(run, confirm, onNavigate, { kind: "run", id: run.id }) }
              ]
            })
          ]
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "props",
        children: [
          assignments && /* @__PURE__ */ jsx(AssigneeChip, {
            assigned: run.assigned,
            members,
            disabled: assigning,
            onPick: (name) => {
              setAssigning(true);
              testing.updateExecution(run.id, { assigned: name || null }).finally(() => setAssigning(false));
            }
          }),
          /* @__PURE__ */ jsx("span", {
            className: "chip",
            children: /* @__PURE__ */ jsx(ProgressBar, {
              progress
            })
          }),
          /* @__PURE__ */ jsx("span", {
            className: `chip muted run-state${run.finishedAt ? " finished" : ""}`,
            children: run.finishedAt ? `Finished ${formatWhen(run.finishedAt)}` : `Started ${formatWhen(run.startedAt)}`
          })
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "tests-body tests-fill",
        children: [
          /* @__PURE__ */ jsxs("p", {
            className: "hint runner-hint",
            children: [
              "Record a verdict per case. With a row focused, ",
              /* @__PURE__ */ jsx("kbd", {
                children: "p"
              }),
              " passed, ",
              /* @__PURE__ */ jsx("kbd", {
                children: "f"
              }),
              " failed, ",
              /* @__PURE__ */ jsx("kbd", {
                children: "b"
              }),
              " blocked, ",
              /* @__PURE__ */ jsx("kbd", {
                children: "s"
              }),
              " skipped, ",
              /* @__PURE__ */ jsx("kbd", {
                children: "u"
              }),
              " untested."
            ]
          }),
          /* @__PURE__ */ jsxs("table", {
            className: "tests-table runner",
            children: [
              /* @__PURE__ */ jsx("thead", {
                children: /* @__PURE__ */ jsxs("tr", {
                  children: [
                    /* @__PURE__ */ jsx("th", {
                      className: "num",
                      children: "#"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      children: "Test case"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      children: "Verdict"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      className: "wide",
                      children: "Comment"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      children: "Recorded"
                    })
                  ]
                })
              }),
              /* @__PURE__ */ jsx("tbody", {
                children: run.caseIds.map((caseId, i) => /* @__PURE__ */ jsx(ResultRow, {
                  index: i,
                  run,
                  caseId,
                  testCase: store.cases.find((c) => c.id === caseId) ?? null,
                  features,
                  go: onNavigate,
                  readOnly: run.finishedAt !== undefined
                }, caseId))
              })
            ]
          })
        ]
      })
    ]
  });
}
function ResultRow({
  index,
  run,
  caseId,
  testCase,
  features,
  go,
  readOnly
}) {
  const result = run.results[caseId] ?? { status: "untested", comment: "" };
  const [comment, setComment] = useState(result.comment);
  const spellCheck = useSpellCheck();
  const commentKey = useRef(result.comment);
  if (commentKey.current !== result.comment) {
    commentKey.current = result.comment;
    setComment(result.comment);
  }
  const record = (status, text = comment) => {
    if (readOnly)
      return;
    testing.setResult(run.id, caseId, { status, comment: cleanLine(text) });
  };
  const onKey = (e) => {
    if (readOnly || isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey)
      return;
    const status = RESULT_KEYS[e.key.toLowerCase()];
    if (!status)
      return;
    e.preventDefault();
    record(status);
  };
  return /* @__PURE__ */ jsxs("tr", {
    className: `result-row ${result.status}`,
    tabIndex: 0,
    onKeyDown: onKey,
    children: [
      /* @__PURE__ */ jsx("td", {
        className: "num muted",
        children: index + 1
      }),
      /* @__PURE__ */ jsx("td", {
        children: testCase ? /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsx(ViewLink, {
              to: { kind: "case", id: testCase.id },
              go,
              className: "tests-title",
              children: testCase.title
            }),
            testCase.refs.length > 0 && /* @__PURE__ */ jsx("div", {
              className: "refs-cell",
              children: testCase.refs.map((r) => /* @__PURE__ */ jsx(RefChip, {
                spec: r,
                features
              }, refKeyOf(r)))
            })
          ]
        }) : /* @__PURE__ */ jsx("span", {
          className: "muted",
          children: "(deleted case)"
        })
      }),
      /* @__PURE__ */ jsx("td", {
        children: /* @__PURE__ */ jsx("div", {
          className: "result-seg",
          role: "radiogroup",
          "aria-label": "Verdict",
          children: RESULT_ORDER.map((s) => /* @__PURE__ */ jsx("button", {
            type: "button",
            role: "radio",
            "aria-checked": result.status === s,
            className: `result-opt ${s}${result.status === s ? " on" : ""}`,
            disabled: readOnly,
            title: RESULT_LABEL[s],
            onClick: () => record(s),
            children: RESULT_LABEL[s]
          }, s))
        })
      }),
      /* @__PURE__ */ jsx("td", {
        className: "wide",
        children: /* @__PURE__ */ jsx("input", {
          type: "text",
          className: "tests-input result-comment",
          placeholder: readOnly ? "" : "Notes, defect link…",
          value: comment,
          readOnly,
          spellCheck,
          onChange: (e) => setComment(e.target.value),
          onBlur: () => {
            const cleaned = cleanLine(comment);
            if (cleaned !== result.comment)
              record(result.status, cleaned);
            else
              setComment(cleaned);
          },
          onKeyDown: (e) => {
            if (e.key === "Enter")
              e.target.blur();
          },
          "aria-label": `Comment for ${testCase?.title ?? "case"}`
        })
      }),
      /* @__PURE__ */ jsx("td", {
        className: "muted small",
        children: result.at ? /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            result.by ? `${result.by} · ` : "",
            formatWhen(result.at)
          ]
        }) : ""
      })
    ]
  });
}
function TestsSidebar({ view, prompt, confirm, onNavigate, readOnly = false }) {
  const store = useTesting();
  const [menu, setMenu] = useState(null);
  const activeId = view && "id" in view ? view.id : null;
  const listRef = useRef(null);
  useRevealActive(listRef, activeId);
  const row = (key, to, label, title, items, extra) => /* @__PURE__ */ jsx(SidebarRow, {
    href: testsPath(to),
    active: activeId === key,
    menuKey: key,
    title,
    label,
    trailing: extra,
    onOpen: (e) => spaClick(e, () => onNavigate(to, { push: true })),
    menu: readOnly ? undefined : {
      label: `Menu for ${title}`,
      open: menu === key,
      onToggle: () => setMenu((m) => m === key ? null : key),
      onClose: () => setMenu(null),
      items
    }
  }, key);
  const open = view ?? { kind: "plans" };
  return /* @__PURE__ */ jsxs("div", {
    className: "side-panel page-list",
    role: "tabpanel",
    id: "side-panel-tests",
    "aria-labelledby": "side-tab-tests",
    children: [
      /* @__PURE__ */ jsx(SidebarSection, {
        label: /* @__PURE__ */ jsx("a", {
          href: "/tests",
          className: view?.kind === "plans" ? "active" : undefined,
          onClick: (e) => spaClick(e, () => onNavigate({ kind: "plans" }, { push: true })),
          children: "Tests"
        }),
        actions: !readOnly && /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsx(SectionAction, {
              label: "New plan",
              icon: /* @__PURE__ */ jsx(ClipboardPlus, {
                size: 15
              }),
              onClick: () => void newPlanFlow(prompt, onNavigate)
            }),
            /* @__PURE__ */ jsx(SectionAction, {
              label: "New case",
              keys: "c",
              icon: /* @__PURE__ */ jsx(ListPlus, {
                size: 15
              }),
              onClick: () => void newCaseFlow(prompt, onNavigate)
            })
          ]
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "page-rows",
        role: "tree",
        "aria-label": "Tests",
        ref: listRef,
        onKeyDown: (e) => listKeyDown(e, setMenu),
        children: [
          /* @__PURE__ */ jsx("div", {
            className: "page-group",
            children: "Plans"
          }),
          store.plans.map((plan) => {
            const { progress } = planRollup(plan, store.executions);
            return row(plan.id, { kind: "plan", id: plan.id }, plan.name, plan.name, [
              { id: "rename", label: "Rename", icon: /* @__PURE__ */ jsx(Pencil, {
                size: 13
              }), onSelect: () => void renamePlanFlow(plan, prompt) },
              { id: "copy", label: "Copy link", icon: /* @__PURE__ */ jsx(Link, {
                size: 13
              }), onSelect: () => void copyTestsLink({ kind: "plan", id: plan.id }) },
              { id: "delete", label: "Delete", icon: /* @__PURE__ */ jsx(Trash, {
                size: 13
              }), danger: true, onSelect: () => void deletePlanFlow(plan, confirm, onNavigate, open) }
            ], progress ? /* @__PURE__ */ jsx(ProgressRing, {
              done: progress.done,
              total: progress.total,
              label: progressSummary(progress)
            }) : undefined);
          }),
          store.plans.length === 0 && /* @__PURE__ */ jsx("p", {
            className: "empty",
            children: "No test plans yet"
          }),
          /* @__PURE__ */ jsx("div", {
            className: "page-group",
            children: /* @__PURE__ */ jsx("a", {
              href: "/tests/cases",
              className: view?.kind === "cases" ? "active" : undefined,
              onClick: (e) => spaClick(e, () => onNavigate({ kind: "cases" }, { push: true })),
              children: "Cases"
            })
          }),
          store.cases.map((c) => row(c.id, { kind: "case", id: c.id }, c.title, c.title, [
            { id: "rename", label: "Rename", icon: /* @__PURE__ */ jsx(Pencil, {
              size: 13
            }), onSelect: () => void renameCaseFlow(c, prompt) },
            { id: "copy", label: "Copy link", icon: /* @__PURE__ */ jsx(Link, {
              size: 13
            }), onSelect: () => void copyTestsLink({ kind: "case", id: c.id }) },
            { id: "delete", label: "Delete", icon: /* @__PURE__ */ jsx(Trash, {
              size: 13
            }), danger: true, onSelect: () => void deleteCaseFlow(c, confirm, onNavigate, open) }
          ])),
          store.cases.length === 0 && /* @__PURE__ */ jsx("p", {
            className: "empty",
            children: "No test cases yet"
          })
        ]
      })
    ]
  });
}

// plugins/tests/src/ui/styles.ts
var TESTS_CSS = `
/* A verdict as a coloured word: passed green, failed red, blocked amber,
   skipped grey, untested an outline. */
.result-badge {
  display: inline-block;
  padding: 0.05rem 0.45rem;
  border-radius: 999px;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  border: 1px solid transparent;
  white-space: nowrap;
}

.result-badge.passed {
  color: var(--status-published);
  background: color-mix(in srgb, var(--status-published) 14%, transparent);
}

.result-badge.failed {
  color: var(--danger-fg);
  background: var(--danger-bg);
}

.result-badge.blocked {
  color: var(--status-proposed);
  background: color-mix(in srgb, var(--status-proposed) 16%, transparent);
}

.result-badge.skipped {
  color: var(--text-2);
  background: var(--hover);
}

.result-badge.untested {
  color: var(--text-3);
  border-color: var(--border);
}

.result-badge.muted {
  opacity: 0.7;
}

.progress {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.progress-bar {
  display: flex;
  width: 7rem;
  height: 6px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--hover);
  border: 1px solid var(--border);
}

.progress-seg {
  display: block;
  height: 100%;
}

.progress-seg.passed {
  background: var(--status-published);
}

.progress-seg.failed {
  background: var(--danger-solid);
}

.progress-seg.blocked {
  background: var(--status-proposed);
}

.progress-seg.skipped {
  background: var(--text-3);
}

.progress-seg.untested {
  background: transparent;
}

.progress-text {
  font-size: 0.6875rem;
  color: var(--text-2);
  white-space: nowrap;
}

.priority-chip {
  font-size: 0.6875rem;
  font-weight: 600;
}

.priority-chip.high {
  color: var(--danger-fg);
}

.priority-chip.medium {
  color: var(--status-proposed);
}

.priority-chip.low {
  color: var(--text-3);
}

.ref-chip a {
  color: inherit;
  text-decoration: none;
  max-width: 18rem;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ref-chip a:hover {
  color: var(--accent-strong);
}

.chip-x {
  display: inline-flex;
  border: none;
  background: none;
  color: var(--text-3);
  padding: 0.1rem;
  margin-left: 0.1rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.chip-x:hover {
  color: var(--danger-fg);
  background: var(--danger-bg);
}

/* Inside the table's cell, never the cell itself: a flex <td> is not as tall
   as its row, and the line under it steps up. */
.refs-cell {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.refs-cell .chip {
  height: 1.3rem;
  font-size: 0.6875rem;
}

.refs-row .props-label {
  font-size: 0.6875rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-3);
  margin-right: 0.2rem;
}

.ref-picker,
.case-picker {
  min-width: 22rem;
  max-width: 30rem;
}

.ref-picker-body {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

/* A text field with the look of the app's own, which it gives only to those in
   its dialogs and settings; a size down, for a table's row. */
.tests-input {
  box-sizing: border-box;
  width: 100%;
  padding: 0.3rem 0.55rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--text-1);
  font: inherit;
  font-size: 0.8125rem;
}

.tests-input::placeholder {
  color: var(--text-3);
}

.tests-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--ring);
}

/* A finished run's comments. */
.tests-input:read-only {
  background: var(--surface-1);
  border-color: var(--border);
  color: var(--text-2);
}

.ref-picker-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 18rem;
  overflow: auto;
  font-size: 0.8125rem;
}

.ref-picker-list ul {
  list-style: none;
  margin: 0;
  padding: 0 0 0 1.4rem;
}

.ref-picker-row {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.15rem 0;
}

.ref-picker-row label {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  cursor: pointer;
}

.ref-picker-twist {
  border: none;
  background: none;
  color: var(--text-3);
  display: inline-flex;
  padding: 0.1rem;
  cursor: pointer;
}

.case-pick {
  border: none;
  background: none;
  color: var(--text-1);
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.25rem 0.3rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  text-align: left;
  width: 100%;
  font-size: inherit;
}

.case-pick:hover {
  background: var(--hover);
}

/* The runner's verdict control: five options in one segmented row; the
   chosen one takes its status colour. */
.result-seg {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.result-opt {
  border: none;
  border-right: 1px solid var(--border);
  background: transparent;
  color: var(--text-2);
  font-size: 0.6875rem;
  font-weight: 500;
  padding: 0.25rem 0.5rem;
  cursor: pointer;
  border-radius: 0;
}

.result-opt:last-child {
  border-right: none;
}

.result-opt:hover:not(:disabled) {
  background: var(--hover);
  color: var(--text-1);
}

.result-opt:disabled {
  cursor: default;
  opacity: 0.6;
}

.result-opt.on.passed {
  background: var(--status-published);
  color: #fff;
}

.result-opt.on.failed {
  background: var(--danger-solid);
  color: #fff;
}

.result-opt.on.blocked {
  background: var(--status-proposed);
  color: #fff;
}

.result-opt.on.skipped {
  background: var(--text-2);
  color: var(--surface-0);
}

.result-opt.on.untested {
  background: var(--surface-1);
  color: var(--text-1);
}

.result-comment {
  min-width: 10rem;
}

.result-row:focus {
  outline: 2px solid var(--ring);
  outline-offset: -2px;
}

.runner-hint {
  margin: 0;
}

.runner-hint kbd {
  font: inherit;
  font-size: 0.6875rem;
  padding: 0 0.3rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-1);
}

.run-state {
  font-size: 0.75rem;
  color: var(--status-proposed);
  white-space: nowrap;
}

.run-state.finished {
  color: var(--text-2);
}

/* The ⋯ button's menu drops from the button, not from the window. */
.tests-more-anchor {
  position: relative;
  display: inline-flex;
}

/* To the pane's foot, so a short list does not cut its rows' menus off. */
.tests-fill {
  flex: 1 1 auto;
}

/* The "Add cases" popover opens from the section's right edge; anchored on
   the left it would push the scrolling pane sideways. */
.tests-add-anchor .popover {
  left: auto;
  right: 0;
}

@media (max-width: 47.99rem) {
  .progress-bar {
    width: 4rem;
  }
}
`;

// plugins/tests/src/client.tsx
var tab = {
  id: PLUGIN_ID,
  title: "Tests",
  icon: FlaskConical,
  order: 60,
  shortcut: "g e",
  opensOnSelect: false,
  route: {
    match: parseTestsRoute,
    path: testsPath,
    key: testsKey,
    title: (view) => testsTitle(view, testingState()),
    home: { kind: "plans" }
  },
  create: { label: "New case", run: (app, navigate) => void newCaseFlow(app.prompt, navigate) },
  Sidebar: ({ view, app, navigate }) => /* @__PURE__ */ jsx(TestsSidebar, {
    view,
    prompt: app.prompt,
    confirm: app.confirm,
    onNavigate: navigate,
    readOnly: app.readOnly
  }),
  Pane: ({ view, app, navigate }) => /* @__PURE__ */ jsx(TestsPane, {
    view,
    features: app.features,
    members: app.members,
    assignments: app.assignments,
    repoCrumb: app.repoCrumb,
    autosaveSeconds: app.autosaveSeconds,
    prompt: app.prompt,
    confirm: app.confirm,
    onNavigate: navigate
  }),
  palette: {
    group: "Tests",
    search: (query) => searchTests(query, testingState()).map((hit) => ({
      id: `tests:${hit.kind}:${hit.id}`,
      label: hit.label,
      sub: hit.sub,
      href: hit.href,
      view: hit.view
    })),
    commands: ({ prompt, navigate }) => [
      {
        id: "action:new-plan",
        group: "Actions",
        label: "New test plan",
        text: "New test plan",
        icon: /* @__PURE__ */ jsx(FlaskConical, {
          size: 14
        }),
        run: () => void newPlanFlow(prompt, navigate)
      },
      {
        id: "action:new-case",
        group: "Actions",
        label: "New test case",
        text: "New test case",
        icon: /* @__PURE__ */ jsx(FlaskConical, {
          size: 14
        }),
        run: () => void newCaseFlow(prompt, navigate)
      }
    ]
  },
  subscribe: testing.subscribe
};
var plugin = {
  name: PLUGIN_ID,
  inject: ["tabs"],
  async apply(ctx) {
    ctx.effect(() => ctx.need("tabs").add(tab));
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = PLUGIN_ID;
        style.textContent = TESTS_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    ctx.effect(() => () => testing.reset());
    ctx.on("data/changed", async () => {
      testing.reset();
      await testing.load();
    });
    ctx.on("reload/tick", () => void testing.refresh());
    await testing.load();
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=E9B5EC1601A6AAA064756E2164756E21
//# sourceMappingURL=client.js.map
