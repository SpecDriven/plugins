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
// plugins/excalidraw/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => {
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
    return value;
  return (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();
};

// plugins/excalidraw/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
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

// plugins/excalidraw/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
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

// plugins/excalidraw/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/excalidraw/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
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

// plugins/excalidraw/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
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

// plugins/excalidraw/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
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

// plugins/excalidraw/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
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

// plugins/excalidraw/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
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

// plugins/excalidraw/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/excalidraw/node_modules/lucide-react/dist/esm/Icon.mjs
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

// plugins/excalidraw/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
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

// plugins/excalidraw/node_modules/lucide-react/dist/esm/icons/square-pen.mjs
var __iconData = {
  name: "square-pen",
  size: 24,
  node: [
    ["path", { d: "M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", key: "1m0v6g" }],
    [
      "path",
      {
        d: "M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z",
        key: "ohrbg2"
      }
    ]
  ],
  aliases: ["pen-box", "edit", "pen-square"]
};
__iconData.node;
var SquarePen = createLucideIcon(__iconData);
// plugins/excalidraw/node_modules/lucide-react/dist/esm/icons/pencil-ruler.mjs
var __iconData2 = {
  name: "pencil-ruler",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M13 7 8.7 2.7a2.41 2.41 0 0 0-3.4 0L2.7 5.3a2.41 2.41 0 0 0 0 3.4L7 13",
        key: "orapub"
      }
    ],
    ["path", { d: "m8 6 2-2", key: "115y1s" }],
    ["path", { d: "m18 16 2-2", key: "ee94s4" }],
    [
      "path",
      {
        d: "m17 11 4.3 4.3c.94.94.94 2.46 0 3.4l-2.6 2.6c-.94.94-2.46.94-3.4 0L11 17",
        key: "cfq27r"
      }
    ],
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
__iconData2.node;
var PencilRuler = createLucideIcon(__iconData2);
// specdriven-shim:@specdriven/client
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
var Menu = m2.Menu;
var ModelSelect = m2.ModelSelect;
var PageSkeleton = m2.PageSkeleton;
var PromptChoices = m2.PromptChoices;
var SaveIndicator = m2.SaveIndicator;
var Tooltip = m2.Tooltip;
var agentModelsOf = m2.agentModelsOf;
var agentsFromState = m2.agentsFromState;
var aiStore = m2.aiStore;
var backdropDismiss = m2.backdropDismiss;
var confluenceParentUrlProblem = m2.confluenceParentUrlProblem;
var createPromiseQueue = m2.createPromiseQueue;
var dispositionFileName = m2.dispositionFileName;
var featurePath = m2.featurePath;
var fetchConfluenceTokens = m2.fetchConfluenceTokens;
var markText = m2.markText;
var modelProblem = m2.modelProblem;
var normalizeAhaBase = m2.normalizeAhaBase;
var normalizeConfluenceBase = m2.normalizeConfluenceBase;
var normalizeJiraBase = m2.normalizeJiraBase;
var normalizeQtestBase = m2.normalizeQtestBase;
var oneShotAgents = m2.oneShotAgents;
var parseAhaRecordUrl = m2.parseAhaRecordUrl;
var parseAhaRef = m2.parseAhaRef;
var parseConfluencePageUrl = m2.parseConfluencePageUrl;
var parseJiraIssueUrl = m2.parseJiraIssueUrl;
var parseModuleUrl = m2.parseModuleUrl;
var pauseSecondsFromDraft = m2.pauseSecondsFromDraft;
var postConfluencePublish = m2.postConfluencePublish;
var sameAhaBase = m2.sameAhaBase;
var sameConfluenceBase = m2.sameConfluenceBase;
var sameJiraBase = m2.sameJiraBase;
var sameQtestBase = m2.sameQtestBase;
var saveBlob = m2.saveBlob;
var slugify = m2.slugify;
var toast = m2.toast;
var useAgentPick = m2.useAgentPick;
var useAi = m2.useAi;
var useAppDialog = m2.useAppDialog;
var useFocusTrap = m2.useFocusTrap;
var useModalPrompts = m2.useModalPrompts;
var useRepoReadOnly = m2.useRepoReadOnly;
var whenText = m2.whenText;

// plugins/excalidraw/src/ui/diagram.ts
var ALT = /^(.*)\.excalidraw$/;
var FILE = /(?:^|\/)([^/]*)-excalidraw-[0-9a-f]{8}\.svg$/;
function isDiagram(alt, src) {
  return ALT.test(alt) || FILE.test(src.split(/[?#]/)[0]);
}
function diagramName(alt, src) {
  const byAlt = alt.match(ALT)?.[1];
  if (byAlt)
    return byAlt;
  const byFile = src.split(/[?#]/)[0].match(FILE)?.[1];
  return byFile || "diagram";
}
var EXCALIDRAW_FILE = /^(.*)\.excalidraw$/i;
function isExcalidrawFile(name) {
  return EXCALIDRAW_FILE.test(name);
}

// plugins/excalidraw/src/ui/markup.ts
var MAX_MARKUP_BYTES = 10 * 1024 * 1024;
var STORED = /^\/api\/images\/([a-z0-9][a-z0-9-]*)\.(png|jpe?g|gif|webp|avif|svg)$/;
function stored(src) {
  return src.split(/[?#]/)[0].match(STORED);
}
function canMarkUp(alt, src) {
  return stored(src) !== null && !isDiagram(alt, src);
}
var CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0;n < 256; n++) {
    let c = n;
    for (let k = 0;k < 8; k++)
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

// specdriven-shim:react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/excalidraw/src/client.tsx
var ID = "excalidraw";
function WithPanes({
  load,
  onCancel,
  children
}) {
  const [panes, setPanes] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let gone = false;
    load().then((m) => gone || setPanes(m), (err) => {
      console.error("Excalidraw could not be loaded", err);
      if (!gone)
        setFailed(true);
    });
    return () => {
      gone = true;
    };
  }, [load]);
  return panes ? /* @__PURE__ */ jsx(Fragment2, {
    children: children(panes)
  }) : /* @__PURE__ */ jsx(Waiting, {
    failed,
    onCancel
  });
}
function Waiting({ failed, onCancel }) {
  const trapRef = useFocusTrap(true);
  return /* @__PURE__ */ jsx("div", {
    className: "dialog-backdrop",
    onKeyDown: (e) => {
      if (e.key !== "Escape")
        return;
      e.stopPropagation();
      e.preventDefault();
      onCancel();
    },
    children: /* @__PURE__ */ jsxs("div", {
      ref: trapRef,
      className: "dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Excalidraw",
      children: [
        failed ? /* @__PURE__ */ jsx("p", {
          role: "alert",
          children: "Excalidraw could not be loaded. Check the connection, then reload the page and try again."
        }) : /* @__PURE__ */ jsx("p", {
          role: "status",
          children: "Loading Excalidraw…"
        }),
        /* @__PURE__ */ jsx("div", {
          className: "dialog-actions",
          children: /* @__PURE__ */ jsx("button", {
            type: "button",
            className: "btn btn-secondary",
            autoFocus: true,
            onClick: onCancel,
            children: failed ? "Close" : "Cancel"
          })
        })
      ]
    })
  });
}
function diagramTool(load) {
  function DiagramToolPane({ open, onSave, onCancel }) {
    const edit = useMemo(() => open.mode === "edit" ? { url: open.image.src, name: diagramName(open.image.alt, open.image.src) } : undefined, [open]);
    return /* @__PURE__ */ jsx(WithPanes, {
      load,
      onCancel,
      children: ({ ExcalidrawPane }) => /* @__PURE__ */ jsx(ExcalidrawPane, {
        edit,
        importFile: open.mode === "new" ? open.file : undefined,
        onInsert: (file) => onSave({ file }),
        onCancel
      })
    });
  }
  return {
    id: "excalidraw-diagram",
    order: 10,
    Icon: PencilRuler,
    create: "Excalidraw diagram",
    files: { accept: ".excalidraw", opens: isExcalidrawFile },
    offer: ({ alt, src }) => isDiagram(alt, src) ? {
      toolbar: `Edit diagram "${diagramName(alt, src)}"`,
      label: alt ? `Edit diagram "${alt}"` : "Edit diagram",
      title: "Edit this diagram in Excalidraw"
    } : null,
    Pane: DiagramToolPane
  };
}
function markupTool(load) {
  function MarkupToolPane({ open, onSave, onCancel }) {
    if (open.mode !== "edit")
      return null;
    const { alt, src } = open.image;
    return /* @__PURE__ */ jsx(WithPanes, {
      load,
      onCancel,
      children: ({ MarkupPane }) => /* @__PURE__ */ jsx(MarkupPane, {
        src,
        alt,
        onSave: (result) => onSave("file" in result ? { file: result.file, alt } : result),
        onCancel
      })
    });
  }
  return {
    id: "excalidraw-markup",
    order: 20,
    Icon: SquarePen,
    offer: ({ alt, src }) => {
      if (!canMarkUp(alt, src))
        return null;
      const label = alt ? `Mark up image "${alt}"` : "Mark up image";
      return { toolbar: label, label, title: "Mark up this image" };
    },
    Pane: MarkupToolPane
  };
}
var plugin = {
  name: ID,
  inject: ["imageTools"],
  apply(ctx, config) {
    const { load } = config;
    const loadPanes = async () => {
      if (!load)
        throw new Error("this SpecDriven does not load a plugin's parts on demand");
      return load("panes");
    };
    for (const tool of [diagramTool(loadPanes), markupTool(loadPanes)]) {
      ctx.effect(() => ctx.need("imageTools").add(tool));
    }
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=59A38646BA6557AE64756E2164756E21
//# sourceMappingURL=client.js.map
