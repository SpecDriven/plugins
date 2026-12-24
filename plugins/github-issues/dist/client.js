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

// plugins/github-issues/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => {
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
    return value;
  return (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();
};

// plugins/github-issues/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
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

// plugins/github-issues/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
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

// plugins/github-issues/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/github-issues/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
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

// plugins/github-issues/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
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

// plugins/github-issues/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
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

// plugins/github-issues/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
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

// plugins/github-issues/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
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

// plugins/github-issues/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/github-issues/node_modules/lucide-react/dist/esm/Icon.mjs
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

// plugins/github-issues/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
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

// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/circle-check.mjs
var __iconData = {
  name: "circle-check",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
    ["path", { d: "m16 9-5.5 5.5L8 12", key: "xofnsj" }]
  ],
  aliases: ["check-circle-2"]
};
__iconData.node;
var CircleCheck = createLucideIcon(__iconData);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/circle-plus.mjs
var __iconData2 = {
  name: "circle-plus",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
    ["path", { d: "M8 12h8", key: "1wcyev" }],
    ["path", { d: "M12 8v8", key: "napkw2" }]
  ],
  aliases: ["plus-circle"]
};
__iconData2.node;
var CirclePlus = createLucideIcon(__iconData2);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/ellipsis.mjs
var __iconData3 = {
  name: "ellipsis",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "12", r: "1", key: "41hilf" }],
    ["circle", { cx: "19", cy: "12", r: "1", key: "1wjl8i" }],
    ["circle", { cx: "5", cy: "12", r: "1", key: "1pcz8c" }]
  ],
  aliases: ["more-horizontal"]
};
__iconData3.node;
var Ellipsis = createLucideIcon(__iconData3);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/bug.mjs
var __iconData4 = {
  name: "bug",
  size: 24,
  node: [
    ["path", { d: "M12 20v-9", key: "1qisl0" }],
    ["path", { d: "M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z", key: "uouzyp" }],
    ["path", { d: "M14.12 3.88 16 2", key: "qol33r" }],
    ["path", { d: "M21 21a4 4 0 0 0-3.81-4", key: "1b0z45" }],
    ["path", { d: "M21 5a4 4 0 0 1-3.55 3.97", key: "5cxbf6" }],
    ["path", { d: "M22 13h-4", key: "1jl80f" }],
    ["path", { d: "M3 21a4 4 0 0 1 3.81-4", key: "1fjd4g" }],
    ["path", { d: "M3 5a4 4 0 0 0 3.55 3.97", key: "1d7oge" }],
    ["path", { d: "M6 13H2", key: "82j7cp" }],
    ["path", { d: "m8 2 1.88 1.88", key: "fmnt4t" }],
    ["path", { d: "M9 7.13V6a3 3 0 1 1 6 0v1.13", key: "1vgav8" }]
  ]
};
__iconData4.node;
var Bug = createLucideIcon(__iconData4);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/circle-dot.mjs
var __iconData5 = {
  name: "circle-dot",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "12", r: "1", key: "41hilf" }],
    ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }]
  ]
};
__iconData5.node;
var CircleDot = createLucideIcon(__iconData5);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/circle-slash.mjs
var __iconData6 = {
  name: "circle-slash",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
    ["line", { x1: "9", x2: "15", y1: "15", y2: "9", key: "1dfufj" }]
  ]
};
__iconData6.node;
var CircleSlash = createLucideIcon(__iconData6);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/external-link.mjs
var __iconData7 = {
  name: "external-link",
  size: 24,
  node: [
    ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
    ["path", { d: "M10 14 21 3", key: "gplh6r" }],
    ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "a6xqqp" }]
  ]
};
__iconData7.node;
var ExternalLink = createLucideIcon(__iconData7);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/link.mjs
var __iconData8 = {
  name: "link",
  size: 24,
  node: [
    ["path", { d: "m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13", key: "ql50fw" }],
    ["path", { d: "m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11", key: "sxqmtf" }],
    ["path", { d: "m9 15 6-6", key: "1ygkhp" }]
  ]
};
__iconData8.node;
var Link = createLucideIcon(__iconData8);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/list-filter.mjs
var __iconData9 = {
  name: "list-filter",
  size: 24,
  node: [
    ["path", { d: "M2 5h20", key: "1fs1ex" }],
    ["path", { d: "M6 12h12", key: "8npq4p" }],
    ["path", { d: "M9 19h6", key: "456am0" }]
  ]
};
__iconData9.node;
var ListFilter = createLucideIcon(__iconData9);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/message-square.mjs
var __iconData10 = {
  name: "message-square",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z",
        key: "18887p"
      }
    ]
  ]
};
__iconData10.node;
var MessageSquare = createLucideIcon(__iconData10);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/pencil.mjs
var __iconData11 = {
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
__iconData11.node;
var Pencil = createLucideIcon(__iconData11);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/plus.mjs
var __iconData12 = {
  name: "plus",
  size: 24,
  node: [
    ["path", { d: "M5 12h14", key: "1ays0h" }],
    ["path", { d: "M12 5v14", key: "s699le" }]
  ]
};
__iconData12.node;
var Plus = createLucideIcon(__iconData12);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/rotate-ccw.mjs
var __iconData13 = {
  name: "rotate-ccw",
  size: 24,
  node: [
    ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", key: "1357e3" }],
    ["path", { d: "M3 3v5h5", key: "1xhq8a" }]
  ]
};
__iconData13.node;
var RotateCcw = createLucideIcon(__iconData13);
// plugins/github-issues/node_modules/lucide-react/dist/esm/icons/settings.mjs
var __iconData14 = {
  name: "settings",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
        key: "1i5ecw"
      }
    ],
    ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }]
  ]
};
__iconData14.node;
var Settings = createLucideIcon(__iconData14);
// plugins/github-issues/src/ids.ts
var PLUGIN_ID = "github-issues";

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

// plugins/github-issues/src/route.ts
function parseIssuesRoute(pathname) {
  const segs = pathname.split("/").filter(Boolean);
  if (segs[0] !== "issues")
    return null;
  if (segs[1] === "new" && !segs[2])
    return { kind: "new" };
  const number = segs[1] && /^[1-9]\d*$/.test(segs[1]) && !segs[2] ? Number(segs[1]) : null;
  if (number !== null)
    return { kind: "issue", number };
  return { kind: "list" };
}
function issuesPath(view) {
  switch (view.kind) {
    case "list":
      return "/issues";
    case "new":
      return "/issues/new";
    case "issue":
      return `/issues/${view.number}`;
  }
}

// plugins/github-issues/src/ui/issueDraft.ts
var PREFIX = "sd-issue-draft:";
var EVENT = "sd-issue-draft-change";
function draftKey(repo) {
  return `${PREFIX}${repo.host}/${repo.owner}/${repo.name}`.toLowerCase();
}
function storage() {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}
function readIssueDraft(repo, store = storage()) {
  if (!repo || !store)
    return null;
  try {
    const raw = store.getItem(draftKey(repo));
    if (!raw)
      return null;
    const value = JSON.parse(raw);
    const title = typeof value.title === "string" ? value.title : "";
    const body = typeof value.body === "string" ? value.body : "";
    if (!title.trim() && !body.trim())
      return null;
    return { title, body, savedAt: typeof value.savedAt === "string" ? value.savedAt : "" };
  } catch {
    return null;
  }
}
function saveIssueDraft(repo, draft, store = storage(), now = new Date) {
  if (!repo || !store)
    return;
  try {
    if (!draft.title.trim() && !draft.body.trim())
      store.removeItem(draftKey(repo));
    else
      store.setItem(draftKey(repo), JSON.stringify({ title: draft.title, body: draft.body, savedAt: now.toISOString() }));
  } catch {}
  changed();
}
function clearIssueDraft(repo, store = storage()) {
  if (!repo || !store)
    return;
  try {
    store.removeItem(draftKey(repo));
  } catch {}
  changed();
}
var version2 = 0;
function changed() {
  version2++;
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event(EVENT));
}
function subscribe(listener) {
  if (typeof window === "undefined")
    return () => {};
  const onStorage = (e) => {
    if (e.key === null || e.key.startsWith(PREFIX)) {
      version2++;
      listener();
    }
  };
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
function useIssueDraft(repo) {
  const v = useSyncExternalStore(subscribe, () => version2, () => version2);
  return readIssueDraft(repo);
}

// plugins/github-issues/src/ui/issues.ts
var readOnly = false;
function setIssuesReadOnly(on) {
  if (readOnly === on)
    return;
  readOnly = on;
  set({ ...state, readOnly: on });
}
var EMPTY_ISSUES = {
  repo: null,
  filter: "open",
  issues: [],
  details: {},
  loaded: false,
  loading: false,
  error: null,
  readOnly: false
};
var state = EMPTY_ISSUES;
var listeners = new Set;
var dirtyKeys = new Set;
function set(next) {
  state = next;
  for (const l of listeners)
    l();
}
var subscribe2 = (l) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
function useIssues() {
  return useSyncExternalStore(subscribe2, () => state, () => state);
}
function issuesState() {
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
async function attempt(work, failure, after = "") {
  try {
    return await work();
  } catch (e) {
    const reason = e.message.replace(/[.\s]+$/, "");
    toast.error(after ? `${failure}: ${reason}. ${after}` : `${failure}: ${reason}`);
    return null;
  }
}
function applyIssue(store, issue) {
  const fits = store.filter === "all" || store.filter === issue.state;
  const rest = store.issues.filter((i) => i.number !== issue.number);
  const issues = fits ? [issue, ...rest].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) : rest;
  const detail = store.details[issue.number];
  const details = detail ? { ...store.details, [issue.number]: { ...detail, issue } } : store.details;
  return { ...store, issues, details };
}
function applyComment(store, number, comment) {
  const detail = store.details[number];
  if (!detail)
    return store;
  const issue = { ...detail.issue, comments: detail.issue.comments + 1 };
  return {
    ...store,
    issues: store.issues.map((i) => i.number === number ? issue : i),
    details: { ...store.details, [number]: { issue, comments: [...detail.comments, comment] } }
  };
}
var issues = {
  subscribe: subscribe2,
  async load(filter = state.filter) {
    set({ ...state, filter, loading: true });
    try {
      const data = await call(`/api/issues?state=${filter}`);
      if (state.filter !== filter)
        return;
      set({ ...state, repo: data.repo, issues: data.issues, loaded: true, loading: false, error: null });
    } catch (e) {
      if (state.filter !== filter)
        return;
      set({ ...state, loaded: true, loading: false, error: e.message });
    }
  },
  async refresh() {
    if (dirtyKeys.size > 0 || state.loading)
      return;
    await issues.load();
    const open = Object.keys(state.details).map(Number);
    await Promise.all(open.map((n) => issues.open(n, { quiet: true })));
  },
  reset() {
    dirtyKeys.clear();
    set({ ...EMPTY_ISSUES, readOnly });
  },
  setDirty(key, dirty) {
    if (dirty)
      dirtyKeys.add(key);
    else
      dirtyKeys.delete(key);
  },
  async open(number, opts = {}) {
    try {
      const detail = await call(`/api/issues/${number}`);
      set({ ...state, details: { ...state.details, [number]: detail } });
      return detail;
    } catch (e) {
      if (!opts.quiet)
        toast.error(`Could not load issue #${number}: ${e.message}`);
      return null;
    }
  },
  create(input) {
    return attempt(async () => {
      const { issue } = await call("/api/issues", {
        method: "POST",
        body: JSON.stringify(input)
      });
      set(applyIssue({ ...state, details: { ...state.details, [issue.number]: { issue, comments: [] } } }, issue));
      return issue;
    }, "Could not create the issue", "The draft is saved — try again.");
  },
  update(number, input) {
    return attempt(async () => {
      const { issue } = await call(`/api/issues/${number}`, {
        method: "PUT",
        body: JSON.stringify(input)
      });
      set(applyIssue(state, issue));
      return issue;
    }, "Could not update the issue");
  },
  close(number, reason = "completed") {
    return issues.update(number, { state: "closed", stateReason: reason });
  },
  reopen(number) {
    return issues.update(number, { state: "open" });
  },
  comment(number, body) {
    return attempt(async () => {
      const { comment } = await call(`/api/issues/${number}/comments`, {
        method: "POST",
        body: JSON.stringify({ body })
      });
      set(applyComment(state, number, comment));
      return comment;
    }, "Could not add the comment");
  }
};
function issuesTitle(view, store) {
  switch (view.kind) {
    case "list":
      return "Issues";
    case "new":
      return "New issue";
    case "issue": {
      const issue = store.details[view.number]?.issue ?? store.issues.find((i) => i.number === view.number);
      return issue ? `#${issue.number} ${issue.title}` : `Issue #${view.number}`;
    }
  }
}
function issuesKey(view) {
  return view.kind === "issue" ? `issues:${view.number}` : `issues:${view.kind}`;
}
function searchIssues(query, store, limit = 20) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0)
    return [];
  const hits = [];
  for (const issue of store.issues) {
    const hay = `#${issue.number} ${issue.title} ${issue.body}`.toLowerCase();
    if (!words.every((w) => hay.includes(w) || w === String(issue.number)))
      continue;
    hits.push({
      number: issue.number,
      label: issue.title,
      sub: `#${issue.number} · ${issue.state}`,
      href: issuesPath({ kind: "issue", number: issue.number }),
      view: { kind: "issue", number: issue.number }
    });
    if (hits.length >= limit)
      break;
  }
  return hits;
}
function labelStyle(color) {
  const hex = /^[0-9a-f]{6}$/i.test(color) ? color : "9e9e9e";
  return {
    background: `#${hex}26`,
    color: `var(--text-1)`,
    borderColor: `#${hex}80`
  };
}

// specdriven-shim:app/react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/github-issues/src/ui/IssuesPane.tsx
function spaClick(e, go) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
    return;
  e.preventDefault();
  go();
}
async function renameIssueFlow(issue, prompt) {
  const title = await prompt({ title: "Edit the issue title", initial: issue.title, confirmLabel: "Save" });
  const cleaned = cleanLine(title ?? "");
  if (cleaned && cleaned !== issue.title)
    await issues.update(issue.number, { title: cleaned });
}
async function closeIssueFlow(issue, confirm, reason = "completed") {
  const ok = await confirm({
    title: `Close #${issue.number}?`,
    body: reason === "not_planned" ? "The issue is closed as not planned. It can be reopened on GitHub or here." : "The issue is closed as completed. It can be reopened on GitHub or here.",
    confirmLabel: reason === "not_planned" ? "Close as not planned" : "Close issue"
  });
  if (!ok)
    return;
  if (await issues.close(issue.number, reason))
    toast.success(`Closed #${issue.number}.`);
}
async function reopenIssueFlow(issue) {
  if (await issues.reopen(issue.number))
    toast.success(`Reopened #${issue.number}.`);
}
async function copyIssuesLink(view) {
  const path = issuesPath(view);
  const url = shareUrl(path);
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied.");
  } catch {
    toast.error("Could not copy the link.");
  }
}
function issueMenuItems(issue, prompt, confirm, readOnly = false) {
  const reading = [
    { id: "copy", label: "Copy link", icon: /* @__PURE__ */ jsx(Link, {
      size: 13
    }), onSelect: () => void copyIssuesLink({ kind: "issue", number: issue.number }) },
    { id: "github", label: "Open on GitHub", icon: /* @__PURE__ */ jsx(ExternalLink, {
      size: 13
    }), onSelect: () => window.open(issue.url, "_blank", "noopener") }
  ];
  if (readOnly)
    return reading;
  return [
    { id: "rename", label: "Edit title", icon: /* @__PURE__ */ jsx(Pencil, {
      size: 13
    }), onSelect: () => void renameIssueFlow(issue, prompt) },
    ...reading,
    ...issue.state === "open" ? [
      { id: "close", label: "Close as completed", icon: /* @__PURE__ */ jsx(CircleCheck, {
        size: 13
      }), onSelect: () => void closeIssueFlow(issue, confirm) },
      { id: "close-np", label: "Close as not planned", icon: /* @__PURE__ */ jsx(CircleSlash, {
        size: 13
      }), onSelect: () => void closeIssueFlow(issue, confirm, "not_planned") }
    ] : [{ id: "reopen", label: "Reopen", icon: /* @__PURE__ */ jsx(RotateCcw, {
      size: 13
    }), onSelect: () => void reopenIssueFlow(issue) }]
  ];
}
function StateBadge({ issue }) {
  const closed = issue.state === "closed";
  const notPlanned = closed && issue.stateReason === "not_planned";
  const label = closed ? notPlanned ? "Closed as not planned" : "Closed" : "Open";
  const Icon = closed ? notPlanned ? CircleSlash : CircleCheck : CircleDot;
  return /* @__PURE__ */ jsxs("span", {
    className: `issue-state ${closed ? notPlanned ? "not-planned" : "closed" : "open"}`,
    title: label,
    children: [
      /* @__PURE__ */ jsx(Icon, {
        size: 13,
        "aria-hidden": "true"
      }),
      " ",
      label
    ]
  });
}
function LabelChip({ label }) {
  return /* @__PURE__ */ jsx("span", {
    className: "issue-label",
    style: labelStyle(label.color),
    children: label.name
  });
}
function MoreMenu({ label, items }) {
  const [open, setOpen] = useState(false);
  return /* @__PURE__ */ jsxs("span", {
    className: "tree-row-menu tests-more",
    children: [
      /* @__PURE__ */ jsx(Tooltip, {
        label: "More actions",
        children: /* @__PURE__ */ jsx("button", {
          type: "button",
          className: "tree-menu-btn",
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
function ViewLink({ to, go, className, children, ...rest }) {
  return /* @__PURE__ */ jsx("a", {
    href: issuesPath(to),
    className,
    onClick: (e) => spaClick(e, () => go(to, { push: true })),
    ...rest,
    children
  });
}
function issuesCrumb(go) {
  return {
    label: "Issues",
    href: "/issues",
    onClick: (e) => spaClick(e, () => go({ kind: "list" }, { push: true }))
  };
}
function StateFilter({ filter, onChange, compact = false }) {
  const states = compact ? ["open", "closed"] : ["open", "closed", "all"];
  return /* @__PURE__ */ jsx("div", {
    className: `issue-filter${compact ? " compact" : ""}`,
    role: "radiogroup",
    "aria-label": "Show issues",
    children: states.map((s) => /* @__PURE__ */ jsx("button", {
      type: "button",
      role: "radio",
      "aria-checked": filter === s,
      className: filter === s ? "active" : "",
      onClick: () => onChange(s),
      children: s === "open" ? "Open" : s === "closed" ? "Closed" : "All"
    }, s))
  });
}
function IssuesError({ error, onOpenSettings, onRetry }) {
  const needsSignIn = /sign in/i.test(error);
  return /* @__PURE__ */ jsxs("div", {
    className: "view-error issues-error",
    children: [
      /* @__PURE__ */ jsx(Bug, {
        size: 28,
        "aria-hidden": "true"
      }),
      /* @__PURE__ */ jsx("p", {
        children: error
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "view-error-actions",
        children: [
          needsSignIn && /* @__PURE__ */ jsxs("button", {
            type: "button",
            onClick: onOpenSettings,
            children: [
              /* @__PURE__ */ jsx(Settings, {
                size: 14,
                "aria-hidden": "true"
              }),
              " Open Settings"
            ]
          }),
          /* @__PURE__ */ jsx("button", {
            type: "button",
            className: "secondary",
            onClick: onRetry,
            children: "Try again"
          })
        ]
      })
    ]
  });
}
function IssuesPane(props) {
  const store = useIssues();
  const { view } = props;
  switch (view.kind) {
    case "list":
      return /* @__PURE__ */ jsx(ListView, {
        ...props,
        store
      });
    case "new":
      return /* @__PURE__ */ jsx(NewView, {
        ...props,
        store
      });
    case "issue":
      return /* @__PURE__ */ jsx(IssueView, {
        ...props,
        store,
        number: view.number
      });
  }
}
function RepoLink({ store, tail = "" }) {
  if (!store.repo)
    return null;
  return /* @__PURE__ */ jsxs("a", {
    className: "tests-link",
    href: `${store.repo.url}/issues${tail}`,
    target: "_blank",
    rel: "noopener noreferrer",
    title: "Open on GitHub",
    children: [
      store.repo.owner,
      "/",
      store.repo.name,
      " ",
      /* @__PURE__ */ jsx(ExternalLink, {
        size: 11,
        "aria-hidden": "true"
      })
    ]
  });
}
function ListView({ store, repoCrumb, prompt, confirm, onNavigate, onOpenSettings }) {
  const draft = useIssueDraft(store.readOnly ? null : store.repo);
  const discardDraft = async () => {
    const ok = await confirm({
      title: "Discard the draft?",
      body: "The unsent issue's title and description are deleted. This cannot be undone.",
      confirmLabel: "Discard draft",
      danger: true
    });
    if (ok)
      clearIssueDraft(store.repo);
  };
  const filterLabel = store.filter === "open" ? "Open issues" : store.filter === "closed" ? "Closed issues" : "All issues";
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx(PaneHeader, {
        crumbs: [repoCrumb, issuesCrumb(onNavigate)],
        tail: filterLabel,
        actions: /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsx(RepoLink, {
              store
            }),
            /* @__PURE__ */ jsx(StateFilter, {
              filter: store.filter,
              onChange: (s) => void issues.load(s)
            }),
            !store.readOnly && /* @__PURE__ */ jsxs("button", {
              type: "button",
              className: "primary-action",
              onClick: () => onNavigate({ kind: "new" }, { push: true }),
              children: [
                /* @__PURE__ */ jsx(Plus, {
                  size: 14,
                  "aria-hidden": "true"
                }),
                " New issue"
              ]
            })
          ]
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "tests-body",
        children: [
          draft && /* @__PURE__ */ jsx(DraftNotice, {
            draft,
            onResume: () => onNavigate({ kind: "new" }, { push: true }),
            onDiscard: () => void discardDraft()
          }),
          store.error && !store.loading ? /* @__PURE__ */ jsx(IssuesError, {
            error: store.error,
            onOpenSettings,
            onRetry: () => void issues.load()
          }) : !store.loaded ? /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: "Loading issues from GitHub…"
          }) : store.issues.length === 0 ? /* @__PURE__ */ jsxs("div", {
            className: "tests-empty",
            children: [
              /* @__PURE__ */ jsx(Bug, {
                size: 28,
                "aria-hidden": "true"
              }),
              /* @__PURE__ */ jsxs("p", {
                children: [
                  "No ",
                  store.filter === "all" ? "" : store.filter + " ",
                  "issues."
                ]
              }),
              /* @__PURE__ */ jsxs("p", {
                className: "hint",
                children: [
                  "Issues live on GitHub, in ",
                  store.repo ? `${store.repo.owner}/${store.repo.name}` : "the code repo",
                  store.readOnly ? "; the demo shows them as they are there, and changes none of them." : "; what is created here shows up there at once."
                ]
              }),
              !store.readOnly && /* @__PURE__ */ jsx("button", {
                type: "button",
                onClick: () => onNavigate({ kind: "new" }, { push: true }),
                children: "+ New issue"
              })
            ]
          }) : /* @__PURE__ */ jsxs("table", {
            className: "tests-table issues-table",
            "aria-busy": store.loading || undefined,
            children: [
              /* @__PURE__ */ jsx("thead", {
                children: /* @__PURE__ */ jsxs("tr", {
                  children: [
                    /* @__PURE__ */ jsx("th", {
                      className: "num",
                      children: "#"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      children: "Issue"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      children: "State"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      children: "Opened"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      children: "Assigned"
                    }),
                    /* @__PURE__ */ jsx("th", {
                      className: "num",
                      "aria-label": "Comments",
                      children: /* @__PURE__ */ jsx(MessageSquare, {
                        size: 12,
                        "aria-hidden": "true"
                      })
                    }),
                    /* @__PURE__ */ jsx("th", {
                      className: "actions"
                    })
                  ]
                })
              }),
              /* @__PURE__ */ jsx("tbody", {
                children: store.issues.map((issue) => /* @__PURE__ */ jsx(IssueRow, {
                  issue,
                  go: onNavigate,
                  menu: /* @__PURE__ */ jsx(MoreMenu, {
                    label: `Menu for #${issue.number}`,
                    items: issueMenuItems(issue, prompt, confirm, store.readOnly)
                  })
                }, issue.number))
              })
            ]
          })
        ]
      })
    ]
  });
}
function IssueRow({ issue, go, menu }) {
  const to = { kind: "issue", number: issue.number };
  return /* @__PURE__ */ jsxs("tr", {
    children: [
      /* @__PURE__ */ jsx("td", {
        className: "num muted",
        children: issue.number
      }),
      /* @__PURE__ */ jsxs("td", {
        children: [
          /* @__PURE__ */ jsx(ViewLink, {
            to,
            go,
            className: "tests-title",
            children: issue.title
          }),
          issue.labels.length > 0 && /* @__PURE__ */ jsx("span", {
            className: "issue-labels",
            children: issue.labels.map((l) => /* @__PURE__ */ jsx(LabelChip, {
              label: l
            }, l.name))
          })
        ]
      }),
      /* @__PURE__ */ jsx("td", {
        children: /* @__PURE__ */ jsx(StateBadge, {
          issue
        })
      }),
      /* @__PURE__ */ jsxs("td", {
        className: "muted small",
        children: [
          formatWhen(issue.createdAt),
          issue.author ? ` by ${issue.author}` : ""
        ]
      }),
      /* @__PURE__ */ jsx("td", {
        className: "muted small",
        children: issue.assignees.join(", ") || "—"
      }),
      /* @__PURE__ */ jsx("td", {
        className: "num muted small",
        children: issue.comments > 0 ? issue.comments : ""
      }),
      /* @__PURE__ */ jsx("td", {
        className: "actions",
        children: menu
      })
    ]
  });
}
function DraftNotice({ draft, onResume, onDiscard }) {
  return /* @__PURE__ */ jsxs("div", {
    className: "issue-draft-notice",
    role: "status",
    children: [
      /* @__PURE__ */ jsx(Pencil, {
        size: 13,
        "aria-hidden": "true"
      }),
      /* @__PURE__ */ jsxs("span", {
        className: "issue-draft-text",
        children: [
          /* @__PURE__ */ jsx("strong", {
            children: "Draft"
          }),
          " ",
          draft.title.trim() ? /* @__PURE__ */ jsx("span", {
            className: "issue-draft-title",
            children: draft.title.trim()
          }) : /* @__PURE__ */ jsx("em", {
            className: "muted",
            children: "Untitled"
          }),
          draft.savedAt && /* @__PURE__ */ jsxs("span", {
            className: "muted small",
            title: draft.savedAt,
            children: [
              " ",
              "· saved ",
              formatWhen(draft.savedAt)
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "btn btn-secondary",
        onClick: onResume,
        children: "Resume"
      }),
      /* @__PURE__ */ jsx("button", {
        type: "button",
        className: "btn btn-ghost",
        onClick: onDiscard,
        children: "Discard"
      })
    ]
  });
}
function NewView({ repoCrumb, onNavigate, store, confirm }) {
  const repo = store.repo;
  const [title, setTitle] = useState(() => readIssueDraft(repo)?.title ?? "");
  const spellCheck = useSpellCheck();
  const [body, setBody] = useState(() => readIssueDraft(repo)?.body ?? "");
  const [busy, setBusy] = useState(false);
  const draft = useIssueDraft(repo);
  const dirty = title.trim() !== "" || body.trim() !== "";
  const readOnly = store.readOnly;
  useEffect(() => {
    issues.setDirty("new", dirty);
    return () => issues.setDirty("new", false);
  }, [dirty]);
  const repoKey = repo ? draftKey(repo) : null;
  useEffect(() => {
    if (!repoKey || title || body)
      return;
    const saved = readIssueDraft(repo);
    if (!saved)
      return;
    setTitle(saved.title);
    setBody(saved.body);
  }, [repoKey]);
  if (readOnly) {
    return /* @__PURE__ */ jsxs("div", {
      className: "view-error",
      children: [
        /* @__PURE__ */ jsx("p", {
          children: "The demo shows this repository's issues; it does not create them."
        }),
        /* @__PURE__ */ jsx("div", {
          className: "view-error-actions",
          children: /* @__PURE__ */ jsx(ViewLink, {
            to: { kind: "list" },
            go: onNavigate,
            children: "Back to the issues"
          })
        })
      ]
    });
  }
  const editTitle = (next) => {
    setTitle(next);
    saveIssueDraft(repo, { title: next, body });
  };
  const editBody = (next) => {
    setBody(next);
    saveIssueDraft(repo, { title, body: next });
  };
  const discard = async () => {
    const ok = await confirm({
      title: "Discard the draft?",
      body: "The title and description typed here are deleted. This cannot be undone.",
      confirmLabel: "Discard draft",
      danger: true
    });
    if (!ok)
      return;
    clearIssueDraft(repo);
    setTitle("");
    setBody("");
  };
  const submit = async () => {
    if (!title.trim() || busy)
      return;
    setBusy(true);
    saveIssueDraft(repo, { title, body });
    const issue = await issues.create({ title: cleanLine(title), body: cleanText(body) });
    setBusy(false);
    if (issue) {
      clearIssueDraft(repo);
      toast.success(`Created #${issue.number}.`);
      setTitle("");
      setBody("");
      onNavigate({ kind: "issue", number: issue.number }, { push: true });
    }
  };
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx(PaneHeader, {
        crumbs: [repoCrumb, issuesCrumb(onNavigate)],
        tail: "New issue",
        actions: /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsx(RepoLink, {
              store,
              tail: "/new"
            }),
            draft && /* @__PURE__ */ jsxs(Fragment2, {
              children: [
                /* @__PURE__ */ jsx("span", {
                  className: "muted small issue-draft-saved",
                  title: draft.savedAt,
                  "aria-live": "polite",
                  children: "Draft saved"
                }),
                /* @__PURE__ */ jsx("button", {
                  type: "button",
                  className: "btn btn-ghost",
                  onClick: () => void discard(),
                  children: "Discard draft"
                })
              ]
            }),
            /* @__PURE__ */ jsx("button", {
              type: "button",
              className: "secondary",
              title: draft ? "Leave the form; the draft stays for later" : undefined,
              onClick: () => onNavigate({ kind: "list" }, { push: true }),
              children: "Cancel"
            }),
            /* @__PURE__ */ jsxs("button", {
              type: "button",
              className: "primary-action",
              disabled: !title.trim() || busy,
              onClick: () => void submit(),
              children: [
                /* @__PURE__ */ jsx(Plus, {
                  size: 14,
                  "aria-hidden": "true"
                }),
                " ",
                busy ? "Creating…" : "Create issue"
              ]
            })
          ]
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "tests-body issue-form",
        children: [
          /* @__PURE__ */ jsx("input", {
            className: "issue-title-input",
            type: "text",
            value: title,
            placeholder: "Title",
            "aria-label": "Issue title",
            autoFocus: true,
            spellCheck,
            onChange: (e) => editTitle(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submit();
              }
            }
          }),
          /* @__PURE__ */ jsx(MarkdownEditor, {
            value: body,
            onChange: editBody,
            placeholder: "Describe the bug: what happened, what you expected, how to reproduce it…"
          })
        ]
      })
    ]
  });
}
function IssueView({ store, number, repoCrumb, prompt, confirm, onNavigate, onOpenSettings }) {
  const detail = store.details[number];
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let live = true;
    setError(null);
    setLoading(true);
    issues.open(number, { quiet: true }).then((d) => {
      if (!live)
        return;
      setLoading(false);
      if (!d)
        setError(`Issue #${number} could not be loaded from GitHub.`);
    });
    return () => {
      live = false;
    };
  }, [number]);
  const listed = store.issues.find((i) => i.number === number);
  const issue = detail?.issue ?? listed;
  if (!issue) {
    if (loading)
      return /* @__PURE__ */ jsxs("p", {
        className: "hint",
        children: [
          "Loading issue #",
          number,
          " from GitHub…"
        ]
      });
    return /* @__PURE__ */ jsxs("div", {
      className: "view-error",
      children: [
        /* @__PURE__ */ jsx("p", {
          children: error ?? `Issue #${number} was not found.`
        }),
        /* @__PURE__ */ jsxs("div", {
          className: "view-error-actions",
          children: [
            /sign in/i.test(store.error ?? "") && /* @__PURE__ */ jsx("button", {
              type: "button",
              onClick: onOpenSettings,
              children: "Open Settings"
            }),
            /* @__PURE__ */ jsx(ViewLink, {
              to: { kind: "list" },
              go: onNavigate,
              children: "Back to the issues"
            })
          ]
        })
      ]
    });
  }
  return /* @__PURE__ */ jsx(IssueDetailView, {
    issue,
    comments: detail?.comments ?? null,
    repoCrumb,
    prompt,
    confirm,
    onNavigate
  });
}
function IssueDetailView({ issue, comments, repoCrumb, prompt, confirm, onNavigate }) {
  const store = useIssues();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(issue.body);
  const [saving, setSaving] = useState(false);
  const [comment, setComment] = useState("");
  const [commenting, setCommenting] = useState(false);
  const dirty = editing && draft !== issue.body || comment.trim() !== "";
  useEffect(() => {
    issues.setDirty(`issue:${issue.number}`, dirty);
    return () => issues.setDirty(`issue:${issue.number}`, false);
  }, [issue.number, dirty]);
  const startEdit = () => {
    setDraft(issue.body);
    setEditing(true);
  };
  const saveBody = async () => {
    setSaving(true);
    const saved = await issues.update(issue.number, { body: cleanText(draft) });
    setSaving(false);
    if (saved)
      setEditing(false);
  };
  const addComment = async () => {
    if (!comment.trim() || commenting)
      return;
    setCommenting(true);
    const added = await issues.comment(issue.number, cleanText(comment));
    setCommenting(false);
    if (added)
      setComment("");
  };
  const open = issue.state === "open";
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx(PaneHeader, {
        crumbs: [repoCrumb, issuesCrumb(onNavigate)],
        tail: /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsxs("span", {
              className: "muted issue-crumb-number",
              children: [
                "#",
                issue.number
              ]
            }),
            issue.title
          ]
        }),
        actions: /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsxs("a", {
              className: "tests-link",
              href: issue.url,
              target: "_blank",
              rel: "noopener noreferrer",
              title: "Open on GitHub",
              children: [
                "GitHub ",
                /* @__PURE__ */ jsx(ExternalLink, {
                  size: 11,
                  "aria-hidden": "true"
                })
              ]
            }),
            store.readOnly ? null : open ? /* @__PURE__ */ jsxs("button", {
              type: "button",
              className: "secondary",
              onClick: () => void closeIssueFlow(issue, confirm),
              children: [
                /* @__PURE__ */ jsx(CircleCheck, {
                  size: 14,
                  "aria-hidden": "true"
                }),
                " Close issue"
              ]
            }) : /* @__PURE__ */ jsxs("button", {
              type: "button",
              className: "secondary",
              onClick: () => void reopenIssueFlow(issue),
              children: [
                /* @__PURE__ */ jsx(RotateCcw, {
                  size: 14,
                  "aria-hidden": "true"
                }),
                " Reopen"
              ]
            }),
            /* @__PURE__ */ jsx(MoreMenu, {
              label: `Menu for #${issue.number}`,
              items: issueMenuItems(issue, prompt, confirm, store.readOnly)
            })
          ]
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "tests-body issue-view",
        children: [
          /* @__PURE__ */ jsxs("div", {
            className: "props",
            children: [
              /* @__PURE__ */ jsx(StateBadge, {
                issue
              }),
              /* @__PURE__ */ jsxs("span", {
                className: "chip muted",
                title: issue.createdAt,
                children: [
                  issue.author ? `${issue.author} opened ` : "Opened ",
                  formatWhen(issue.createdAt)
                ]
              }),
              issue.closedAt && /* @__PURE__ */ jsxs("span", {
                className: "chip muted",
                title: issue.closedAt,
                children: [
                  "Closed ",
                  formatWhen(issue.closedAt)
                ]
              }),
              issue.assignees.length > 0 && /* @__PURE__ */ jsxs("span", {
                className: "chip muted",
                title: "Assigned on GitHub",
                children: [
                  "Assigned: ",
                  issue.assignees.join(", ")
                ]
              }),
              issue.labels.map((l) => /* @__PURE__ */ jsx(LabelChip, {
                label: l
              }, l.name))
            ]
          }),
          /* @__PURE__ */ jsxs("section", {
            className: "issue-body",
            children: [
              /* @__PURE__ */ jsxs("div", {
                className: "tests-section-head",
                children: [
                  /* @__PURE__ */ jsx("h3", {
                    className: "issue-section-title",
                    children: "Description"
                  }),
                  !editing && !store.readOnly && /* @__PURE__ */ jsxs("button", {
                    type: "button",
                    className: "ibtn issue-edit",
                    "aria-label": "Edit description",
                    onClick: startEdit,
                    children: [
                      /* @__PURE__ */ jsx(Pencil, {
                        size: 13,
                        "aria-hidden": "true"
                      }),
                      " Edit"
                    ]
                  })
                ]
              }),
              editing ? /* @__PURE__ */ jsxs(Fragment2, {
                children: [
                  /* @__PURE__ */ jsx(MarkdownEditor, {
                    value: draft,
                    onChange: setDraft,
                    placeholder: "Describe the issue in Markdown…"
                  }),
                  /* @__PURE__ */ jsxs("div", {
                    className: "issue-form-actions",
                    children: [
                      /* @__PURE__ */ jsx("button", {
                        type: "button",
                        className: "secondary",
                        disabled: saving,
                        onClick: () => setEditing(false),
                        children: "Cancel"
                      }),
                      /* @__PURE__ */ jsx("button", {
                        type: "button",
                        className: "primary-action",
                        disabled: saving || draft === issue.body,
                        onClick: () => void saveBody(),
                        children: saving ? "Saving…" : "Save"
                      })
                    ]
                  })
                ]
              }) : issue.body.trim() ? /* @__PURE__ */ jsx("div", {
                className: "md-preview issue-markdown",
                children: renderMarkdown(issue.body)
              }) : /* @__PURE__ */ jsx("p", {
                className: "hint",
                children: "No description."
              })
            ]
          }),
          /* @__PURE__ */ jsxs("section", {
            className: "issue-comments",
            children: [
              /* @__PURE__ */ jsx("h3", {
                className: "issue-section-title",
                children: comments === null ? "Comments" : `${comments.length} comment${comments.length === 1 ? "" : "s"}`
              }),
              comments === null ? /* @__PURE__ */ jsx("p", {
                className: "hint",
                children: "Loading comments…"
              }) : comments.map((c) => /* @__PURE__ */ jsx(CommentCard, {
                comment: c
              }, c.id)),
              !store.readOnly && /* @__PURE__ */ jsxs("div", {
                className: "issue-comment-form",
                children: [
                  /* @__PURE__ */ jsx(MarkdownEditor, {
                    value: comment,
                    onChange: setComment,
                    placeholder: "Leave a comment…"
                  }),
                  /* @__PURE__ */ jsx("div", {
                    className: "issue-form-actions",
                    children: /* @__PURE__ */ jsxs("button", {
                      type: "button",
                      className: "primary-action",
                      disabled: !comment.trim() || commenting,
                      onClick: () => void addComment(),
                      children: [
                        /* @__PURE__ */ jsx(MessageSquare, {
                          size: 14,
                          "aria-hidden": "true"
                        }),
                        " ",
                        commenting ? "Commenting…" : "Comment"
                      ]
                    })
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
function CommentCard({ comment }) {
  return /* @__PURE__ */ jsxs("article", {
    className: "issue-comment",
    children: [
      /* @__PURE__ */ jsxs("header", {
        className: "issue-comment-head",
        children: [
          /* @__PURE__ */ jsx("span", {
            className: "issue-comment-author",
            children: comment.author ?? "someone"
          }),
          /* @__PURE__ */ jsx("a", {
            className: "muted small",
            href: comment.url,
            target: "_blank",
            rel: "noopener noreferrer",
            title: comment.createdAt,
            children: formatWhen(comment.createdAt)
          })
        ]
      }),
      /* @__PURE__ */ jsx("div", {
        className: "md-preview issue-markdown",
        children: renderMarkdown(comment.body)
      })
    ]
  });
}
function IssuesSidebar({ view, prompt, confirm, onNavigate }) {
  const store = useIssues();
  const [menu, setMenu] = useState(null);
  const activeNumber = view?.kind === "issue" ? view.number : null;
  const [filterOpen, setFilterOpen] = useState(false);
  const listRef = useRef(null);
  useRevealActive(listRef, activeNumber);
  const stateLabel = store.filter === "open" ? "Open" : store.filter === "closed" ? "Closed" : "All";
  return /* @__PURE__ */ jsxs("div", {
    className: "side-panel page-list",
    role: "tabpanel",
    id: `side-panel-${PLUGIN_ID}`,
    "aria-labelledby": `side-tab-${PLUGIN_ID}`,
    children: [
      /* @__PURE__ */ jsx(SidebarSection, {
        label: /* @__PURE__ */ jsx("a", {
          href: "/issues",
          className: view?.kind === "list" ? "active" : undefined,
          onClick: (e) => spaClick(e, () => onNavigate({ kind: "list" }, { push: true })),
          children: "Issues"
        }),
        filter: /* @__PURE__ */ jsxs(Fragment2, {
          children: [
            /* @__PURE__ */ jsx(Tooltip, {
              label: "Show open, closed or all issues",
              children: /* @__PURE__ */ jsxs("button", {
                type: "button",
                className: `chip${store.filter !== "open" ? " on" : ""}`,
                "aria-label": "Filter issues",
                "aria-haspopup": "menu",
                "aria-expanded": filterOpen,
                onClick: () => setFilterOpen((o) => !o),
                children: [
                  /* @__PURE__ */ jsx(ListFilter, {
                    size: 12,
                    "aria-hidden": "true"
                  }),
                  " ",
                  stateLabel
                ]
              })
            }),
            /* @__PURE__ */ jsx(Menu, {
              open: filterOpen,
              onClose: () => setFilterOpen(false),
              label: "Filter issues",
              className: "filter-menu",
              containerSelector: ".filter-anchor",
              items: ["open", "closed", "all"].map((s) => ({
                id: s,
                label: s === "open" ? "Open" : s === "closed" ? "Closed" : "All",
                checked: store.filter === s,
                onSelect: () => void issues.load(s)
              }))
            })
          ]
        }),
        actions: !store.readOnly && /* @__PURE__ */ jsx(SectionAction, {
          label: "New issue",
          keys: "c",
          icon: /* @__PURE__ */ jsx(CirclePlus, {
            size: 15
          }),
          onClick: () => onNavigate({ kind: "new" }, { push: true })
        })
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "page-rows",
        role: "tree",
        "aria-label": "Issues",
        ref: listRef,
        onKeyDown: (e) => listKeyDown(e, (key) => setMenu(Number(key))),
        children: [
          store.issues.map((issue) => /* @__PURE__ */ jsx(SidebarRow, {
            href: issuesPath({ kind: "issue", number: issue.number }),
            active: activeNumber === issue.number,
            menuKey: String(issue.number),
            title: `#${issue.number} ${issue.title}`,
            leading: /* @__PURE__ */ jsxs("span", {
              className: "issue-number",
              children: [
                "#",
                issue.number
              ]
            }),
            label: issue.title,
            onOpen: (e) => spaClick(e, () => onNavigate({ kind: "issue", number: issue.number }, { push: true })),
            menu: {
              label: `Menu for #${issue.number}`,
              open: menu === issue.number,
              onToggle: () => setMenu((m) => m === issue.number ? null : issue.number),
              onClose: () => setMenu(null),
              items: issueMenuItems(issue, prompt, confirm, store.readOnly)
            }
          }, issue.number)),
          store.error && !store.loading && /* @__PURE__ */ jsx("p", {
            className: "error empty",
            children: store.error
          }),
          store.loaded && !store.error && store.issues.length === 0 && /* @__PURE__ */ jsxs("p", {
            className: "empty",
            children: [
              "No ",
              store.filter === "all" ? "" : store.filter + " ",
              "issues"
            ]
          }),
          !store.loaded && !store.error && /* @__PURE__ */ jsx("p", {
            className: "empty",
            children: "Loading…"
          })
        ]
      })
    ]
  });
}

// plugins/github-issues/src/ui/styles.ts
var ISSUES_CSS = `
.issue-state {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.05rem 0.5rem 0.05rem 0.35rem;
  border-radius: 999px;
  font-size: 0.6875rem;
  font-weight: 600;
  white-space: nowrap;
}

.issue-state.open {
  color: var(--status-published);
  background: color-mix(in srgb, var(--status-published) 14%, transparent);
}

.issue-state.closed {
  color: var(--accent-strong);
  background: var(--accent-soft);
}

.issue-state.not-planned {
  color: var(--text-2);
  background: var(--hover);
}

.issue-labels {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-left: 0.5rem;
  vertical-align: middle;
}

.issue-label {
  display: inline-block;
  padding: 0 0.45rem;
  border: 1px solid;
  border-radius: 999px;
  font-size: 0.6875rem;
  font-weight: 500;
  line-height: 1.5;
  white-space: nowrap;
}

.page-group.issue-group {
  padding: 0.35rem 0.6rem 0.4rem;
}

.issue-number {
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}

.issue-crumb-number {
  margin-right: 0.35em;
  font-weight: 400;
}

.issues-table td:first-child {
  font-variant-numeric: tabular-nums;
}

/* An issue started here but never created (./issueDraft.ts):
   one line above the list with a way back to it. */
.issue-draft-notice {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 0.75rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-1);
  color: var(--text-2);
}

.issue-draft-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.issue-draft-text strong {
  color: var(--text-1);
  margin-right: 0.25rem;
}

.issue-draft-title {
  color: var(--text-1);
}

.issue-draft-saved {
  align-self: center;
}

/* The description and comment editors sit in a scrolling page, so they
   have no height to fill — give them room for a paragraph or two. */
.issue-view .md-editor {
  min-height: 14rem;
}

.issue-title-input {
  width: 100%;
  box-sizing: border-box;
  font: inherit;
  font-size: 1.125rem;
  font-weight: 600;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-2);
  color: var(--text-1);
}

.issue-title-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--ring);
}

.issue-view {
  gap: 1.25rem;
}

.issue-body,
.issue-comments {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.issue-edit {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  padding: 0.15rem 0.5rem;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
}

.issue-edit:hover {
  color: var(--text-1);
  background: var(--hover);
}

.issue-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.issue-form-actions button {
  font: inherit;
  font-size: 0.8125rem;
  padding: 0.3rem 0.75rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text-1);
  cursor: pointer;
}

.issue-form-actions button.primary-action {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--on-accent);
}

.issue-form-actions button.primary-action:hover:not(:disabled) {
  background: var(--accent-hover);
}

.issue-form-actions button:disabled {
  opacity: 0.5;
  cursor: default;
}

.issue-markdown {
  padding: 0.75rem 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-1);
}

.issue-comment {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.issue-comment-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 1rem;
  background: var(--hover);
  border-bottom: 1px solid var(--border);
  font-size: 0.8125rem;
}

.issue-comment-head a {
  color: var(--text-2);
  text-decoration: none;
}

.issue-comment-author {
  font-weight: 600;
}

.issue-comment .issue-markdown {
  border: 0;
  border-radius: 0;
  background: transparent;
}

.issue-comment-form {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.issues-error {
  align-items: center;
  text-align: center;
}

.issues-error > svg {
  color: var(--text-3);
}
`;

// plugins/github-issues/src/client.tsx
var tabOf = (config) => ({
  id: PLUGIN_ID,
  title: "Issues",
  icon: Bug,
  order: 50,
  shortcut: "g i",
  opensOnSelect: false,
  route: {
    match: parseIssuesRoute,
    path: issuesPath,
    key: issuesKey,
    title: (view) => issuesTitle(view, issuesState()),
    home: { kind: "list" }
  },
  create: { label: "New issue", run: (_app, navigate) => navigate({ kind: "new" }, { push: true }) },
  Sidebar: ({ view, app, navigate }) => /* @__PURE__ */ jsx(IssuesSidebar, {
    view,
    prompt: app.prompt,
    confirm: app.confirm,
    onNavigate: navigate
  }),
  Pane: ({ view, app, navigate }) => /* @__PURE__ */ jsx(IssuesPane, {
    view,
    repoCrumb: app.repoCrumb,
    prompt: app.prompt,
    confirm: app.confirm,
    onNavigate: navigate,
    onOpenSettings: app.openSettings
  }),
  palette: {
    group: "Issues",
    search: (query) => searchIssues(query, issuesState()).map((hit) => ({
      id: `issues:${hit.number}`,
      label: hit.label,
      sub: hit.sub,
      href: hit.href,
      view: hit.view
    })),
    commands: ({ navigate }) => config.demo ? [] : [
      {
        id: "action:new-issue",
        group: "Actions",
        label: "New GitHub issue",
        text: "New GitHub issue",
        icon: /* @__PURE__ */ jsx(Bug, {
          size: 14
        }),
        run: () => navigate({ kind: "new" }, { push: true })
      }
    ]
  },
  subscribe: issues.subscribe
});
var plugin = {
  name: PLUGIN_ID,
  inject: ["tabs"],
  Config: { parse: (raw) => ({ demo: Boolean(raw?.demo) }) },
  async apply(ctx, config) {
    setIssuesReadOnly(config.demo);
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = PLUGIN_ID;
        style.textContent = ISSUES_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    const tab = tabOf(config);
    const registry = ctx.need("tabs");
    let registered = null;
    const follow = () => {
      const has = issuesState().repo !== null;
      if (has && !registered)
        registered = registry.add(tab);
      else if (!has && registered) {
        registered();
        registered = null;
      }
    };
    ctx.effect(() => {
      const unsubscribe = issues.subscribe(follow);
      return () => {
        unsubscribe();
        if (registered)
          registered();
        registered = null;
      };
    });
    ctx.effect(() => () => issues.reset());
    ctx.on("data/changed", async () => {
      issues.reset();
      await issues.load();
    });
    ctx.on("reload/tick", (open) => {
      if (open?.tab === PLUGIN_ID)
        issues.refresh();
    });
    await issues.load();
    follow();
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=BCE5CBBE1AE859D764756E2164756E21
//# sourceMappingURL=client.js.map
