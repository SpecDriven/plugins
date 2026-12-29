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

// plugins/confluence/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();

// plugins/confluence/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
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

// plugins/confluence/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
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

// plugins/confluence/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/confluence/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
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

// plugins/confluence/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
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

// plugins/confluence/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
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

// plugins/confluence/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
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

// plugins/confluence/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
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

// plugins/confluence/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/confluence/node_modules/lucide-react/dist/esm/Icon.mjs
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

// plugins/confluence/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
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

// plugins/confluence/node_modules/lucide-react/dist/esm/icons/book-open.mjs
var __iconData = {
  name: "book-open",
  size: 24,
  node: [
    ["path", { d: "M12 5v16", key: "1f6ucr" }],
    [
      "path",
      {
        d: "M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z",
        key: "1hjely"
      }
    ]
  ]
};
__iconData.node;
var BookOpen = createLucideIcon(__iconData);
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

// plugins/confluence/src/server/pageFile.ts
var PUBLISH_WARNING_HEADER = "x-specdriven-warning";
var MACRO = new RegExp([
  `<ac:structured-macro ac:name="code" ac:schema-version="1">(?:<ac:parameter ac:name="language">(?<lang>[^<]*)</ac:parameter>)?<ac:plain-text-body><!\\[CDATA\\[(?<code>[\\s\\S]*?)\\]\\]></ac:plain-text-body></ac:structured-macro>`,
  `<ac:image(?: ac:alt="(?<alt>[^"]*)")?><ri:(?<kind>url ri:value|attachment ri:filename)="(?<src>[^"]*)" /></ac:image>`,
  `<ac:structured-macro ac:name="anchor" ac:schema-version="1"><ac:parameter ac:name="">(?<anchor>[^<]*)</ac:parameter></ac:structured-macro><ac:link ac:anchor="[^"]*"><ac:plain-text-link-body><!\\[CDATA\\[[^\\]]*\\]\\]></ac:plain-text-link-body></ac:link>`
].join("|"), "g");
var ATTRS = `(?:[^>"']|"[^"]*"|'[^']*')*`;
var TEMPLATE_MACRO = new RegExp([
  `<!\\[CDATA\\[(?<text>[\\s\\S]*?)\\]\\]>`,
  `<ac:parameter\\b${ATTRS}/>`,
  `<ac:parameter\\b${ATTRS}>[\\s\\S]*?</ac:parameter>`,
  `</?(?:ac|ri):${ATTRS}>`
].join("|"), "g");

// specdriven-shim:app/react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/confluence/src/ui/PublishDialog.tsx
var TARGETS = [
  { value: "confluence", label: "Confluence", hint: "Creates or updates the page in the wiki, with this device's token" },
  { value: "file", label: "A file", hint: "An HTML file of the page to copy into Confluence by hand — no token needed" }
];
var TARGET_KEY = "specdriven.confluence.publishTarget";
function storedPublishTarget() {
  try {
    return localStorage.getItem(TARGET_KEY) === "file" ? "file" : "confluence";
  } catch {
    return "confluence";
  }
}
function storePublishTarget(target) {
  try {
    if (target === "file")
      localStorage.setItem(TARGET_KEY, target);
    else
      localStorage.removeItem(TARGET_KEY);
  } catch {}
}
async function postConfluenceFile(path, body) {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { kind: "failed", error: data.error ?? `Could not write the file (HTTP ${res.status})` };
    }
    const name = dispositionFileName(res.headers.get("Content-Disposition")) ?? "confluence-page.html";
    const type = name.endsWith(".zip") ? "application/zip" : "text/html";
    saveBlob(new Blob([await res.arrayBuffer()], { type }), name);
    const warning = res.headers.get(PUBLISH_WARNING_HEADER);
    return { kind: "saved", file: { name, ...warning ? { warning: decodeURIComponent(warning) } : {} } };
  } catch {
    return { kind: "failed", error: "Could not write the file — is the server running?" };
  }
}
function ConfluencePublishDialog({
  file,
  featureName,
  linkedUrl,
  initialParentUrl,
  wikis,
  initialTarget,
  trapRef,
  onPublished,
  onSavedFile,
  onClose,
  onOpenLogs
}) {
  const [target, setTarget] = useState(() => initialTarget ?? storedPublishTarget());
  const [parentUrl, setParentUrl] = useState(initialParentUrl);
  const [scope, setScope] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [details, setDetails] = useState(null);
  const [conflict, setConflict] = useState(null);
  const toFile = target === "file";
  const problem = toFile ? null : confluenceParentUrlProblem(parentUrl, wikis);
  const publish = async () => {
    if (problem || busy)
      return;
    setBusy(true);
    setError(null);
    setDetails(null);
    if (toFile) {
      const saved = await postConfluenceFile(`/api/features/${encodeURIComponent(file)}/confluence/file`, { scope });
      setBusy(false);
      if (saved.kind === "failed")
        setError(saved.error);
      else
        onSavedFile?.(saved.file);
      return;
    }
    const outcome = await postConfluencePublish(file, { parentUrl, scope, force: conflict !== null });
    setBusy(false);
    if (outcome.kind === "conflict")
      setConflict(outcome.conflict);
    else if (outcome.kind === "failed") {
      setError(outcome.error);
      setDetails(outcome.details ?? null);
    } else
      onPublished(outcome.result);
  };
  return /* @__PURE__ */ jsx("div", {
    className: "dialog-backdrop",
    ...backdropDismiss(onClose),
    children: /* @__PURE__ */ jsx("div", {
      className: "dialog modal-dialog confluence-dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Publish to Confluence",
      ref: trapRef,
      onClick: (e) => e.stopPropagation(),
      children: /* @__PURE__ */ jsxs("form", {
        className: "modal-form",
        onSubmit: (e) => {
          e.preventDefault();
          publish();
        },
        children: [
          /* @__PURE__ */ jsx("h3", {
            children: "Publish to Confluence"
          }),
          /* @__PURE__ */ jsx(PromptChoices, {
            name: "confluence-target",
            label: "Publish to",
            choices: TARGETS,
            value: target,
            onChange: (v) => {
              const next = v === "file" ? "file" : "confluence";
              setTarget(next);
              storePublishTarget(next);
              setConflict(null);
              setError(null);
              setDetails(null);
            }
          }),
          toFile ? /* @__PURE__ */ jsxs("p", {
            children: [
              /* @__PURE__ */ jsx("strong", {
                children: featureName
              }),
              " is saved as an HTML file of its page: open the file and copy the page into Confluence. Nothing is sent to the wiki, and the feature links no page."
            ]
          }) : /* @__PURE__ */ jsxs(Fragment2, {
            children: [
              /* @__PURE__ */ jsxs("p", {
                children: [
                  /* @__PURE__ */ jsx("strong", {
                    children: featureName
                  }),
                  " becomes a page under the parent page",
                  linkedUrl ? /* @__PURE__ */ jsxs(Fragment2, {
                    children: [
                      "; publishing again updates",
                      " ",
                      /* @__PURE__ */ jsx("a", {
                        href: linkedUrl,
                        target: "_blank",
                        rel: "noreferrer",
                        children: "its page"
                      })
                    ]
                  }) : null,
                  "."
                ]
              }),
              /* @__PURE__ */ jsxs("label", {
                children: [
                  "Parent page url",
                  /* @__PURE__ */ jsx("input", {
                    "aria-label": "Parent page url",
                    autoFocus: true,
                    value: parentUrl,
                    onChange: (e) => {
                      setParentUrl(e.target.value);
                      setConflict(null);
                    },
                    placeholder: "https://wiki.acme.com/spaces/ABC/pages/99999/Parent+Page"
                  })
                ]
              }),
              parentUrl.trim() && problem && /* @__PURE__ */ jsx("p", {
                className: "hint",
                children: problem
              })
            ]
          }),
          /* @__PURE__ */ jsx(PromptChoices, {
            label: "Scenarios",
            choices: CONFLUENCE_PUBLISH_SCOPES,
            value: scope,
            onChange: (v) => {
              setScope(v === "published" ? "published" : "all");
              setConflict(null);
            }
          }),
          conflict && /* @__PURE__ */ jsx(ConfluenceConflictNotice, {
            conflict
          }),
          error && /* @__PURE__ */ jsx(FailureLine, {
            service: "Confluence",
            error,
            details,
            onOpenLogs
          }),
          /* @__PURE__ */ jsxs("div", {
            className: "dialog-actions",
            children: [
              /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn btn-secondary",
                onClick: onClose,
                children: "Cancel"
              }),
              /* @__PURE__ */ jsx("button", {
                type: "submit",
                className: `btn ${conflict ? "btn-danger" : "btn-primary"}`,
                disabled: busy || problem !== null,
                children: toFile ? busy ? "Saving…" : "Save file" : busy ? "Publishing…" : conflict ? "Publish anyway" : "Publish"
              })
            ]
          })
        ]
      })
    })
  });
}

// plugins/confluence/src/ui/FolderPublishDialog.tsx
function commonParentUrl(features) {
  const counts = new Map;
  for (const f of features)
    if (f.parentUrl)
      counts.set(f.parentUrl, (counts.get(f.parentUrl) ?? 0) + 1);
  let best = "";
  for (const [url, n] of counts)
    if (n > (counts.get(best) ?? 0))
      best = url;
  return best;
}
function failsEveryFeature(outcome) {
  if (outcome.kind !== "failed")
    return false;
  if (outcome.status === 401)
    return true;
  return outcome.details !== undefined && outcome.details.status === undefined;
}
async function publishEach(files, publishOne, onState, force = new Set) {
  for (const file of files) {
    onState(file, { kind: "publishing" });
    const outcome = await publishOne(file, force.has(file));
    onState(file, outcome);
    if (failsEveryFeature(outcome))
      return;
  }
}
function pendingFiles(features, checked, states) {
  return features.filter((f) => checked.has(f.file) && states.get(f.file)?.kind !== "done").map((f) => f.file);
}
function FeatureRowStatus({
  feature,
  state,
  onOpenLogs
}) {
  switch (state.kind) {
    case "publishing":
      return /* @__PURE__ */ jsx("span", {
        className: "hint",
        children: "Publishing…"
      });
    case "done":
      return /* @__PURE__ */ jsxs("span", {
        className: "confluence-row-done",
        children: [
          state.result.created ? "Published" : "Updated",
          " ·",
          " ",
          /* @__PURE__ */ jsx("a", {
            href: state.result.url,
            target: "_blank",
            rel: "noreferrer",
            children: "Open page"
          })
        ]
      });
    case "conflict": {
      const c = state.conflict;
      return /* @__PURE__ */ jsxs("span", {
        className: "confluence-row-conflict",
        role: "alert",
        children: [
          /* @__PURE__ */ jsx("a", {
            href: c.url,
            target: "_blank",
            rel: "noreferrer",
            children: "Changed in Confluence"
          }),
          " ",
          "since the last publish: version ",
          c.version,
          c.by ? ` by ${c.by}` : "",
          c.when ? ` on ${whenText(c.when)}` : ""
        ]
      });
    }
    case "failed":
      return /* @__PURE__ */ jsx(FailureLine, {
        service: "Confluence",
        error: state.error,
        details: state.details,
        onOpenLogs
      });
    default:
      return feature.linkedUrl ? /* @__PURE__ */ jsxs("span", {
        className: "hint",
        children: [
          "Updates",
          " ",
          /* @__PURE__ */ jsx("a", {
            href: feature.linkedUrl,
            target: "_blank",
            rel: "noreferrer",
            children: "its page"
          })
        ]
      }) : /* @__PURE__ */ jsx("span", {
        className: "hint",
        children: "New page"
      });
  }
}
function ConfluenceFolderPublishDialog({
  folderPath,
  folderLabel,
  features,
  wikis,
  initialTarget,
  trapRef,
  onPublished,
  onFinished,
  onSavedFile,
  onClose,
  onOpenLogs
}) {
  const [target, setTarget] = useState(() => initialTarget ?? storedPublishTarget());
  const [parentUrl, setParentUrl] = useState(() => commonParentUrl(features ?? []));
  const [scope, setScope] = useState("all");
  const [checked, setChecked] = useState(() => new Set((features ?? []).map((f) => f.file)));
  const [states, setStates] = useState(new Map);
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState(null);
  const toFile = target === "file";
  const problem = toFile ? null : confluenceParentUrlProblem(parentUrl, wikis);
  const restart = () => setStates(new Map);
  const pending = pendingFiles(features ?? [], checked, states);
  const conflicts = pending.filter((f) => states.get(f)?.kind === "conflict");
  const publish = async () => {
    if (problem || busy || pending.length === 0)
      return;
    setBusy(true);
    if (toFile) {
      setFileError(null);
      const saved = await postConfluenceFile(`/api/folders/${encodeURIComponent(folderPath)}/confluence/file`, {
        scope,
        files: pending
      });
      setBusy(false);
      if (saved.kind === "failed")
        setFileError(saved.error);
      else
        onSavedFile?.(saved.file, pending.length);
      return;
    }
    const force = new Set(conflicts);
    const next = new Map(states);
    await publishEach(pending, (file, forced) => postConfluencePublish(file, { parentUrl, scope, force: forced }), (file, state) => {
      next.set(file, state);
      setStates(new Map(next));
      if (state.kind === "done")
        onPublished(file, state.result);
    }, force);
    setBusy(false);
    const all = (features ?? []).filter((f) => checked.has(f.file)).map((f) => next.get(f.file));
    if (all.every((s) => s?.kind === "done")) {
      onFinished(all.map((s) => s.result));
    }
  };
  const count = (n) => `${n} feature${n === 1 ? "" : "s"}`;
  const fileLabel = busy ? "Saving…" : pending.length > 0 ? `Save ${pending.length} file${pending.length === 1 ? "" : "s"}` : "Save files";
  const pageLabel = busy ? "Publishing…" : conflicts.length > 0 ? "Publish anyway" : states.size > 0 && pending.length > 0 ? `Publish the remaining ${count(pending.length)}` : pending.length > 0 ? `Publish ${count(pending.length)}` : "Publish";
  const label = toFile ? fileLabel : pageLabel;
  return /* @__PURE__ */ jsx("div", {
    className: "dialog-backdrop",
    ...backdropDismiss(busy ? () => {} : onClose),
    children: /* @__PURE__ */ jsx("div", {
      className: "dialog modal-dialog confluence-dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Publish folder to Confluence",
      ref: trapRef,
      onClick: (e) => e.stopPropagation(),
      children: /* @__PURE__ */ jsxs("form", {
        className: "modal-form",
        onSubmit: (e) => {
          e.preventDefault();
          publish();
        },
        children: [
          /* @__PURE__ */ jsx("h3", {
            children: "Publish to Confluence"
          }),
          /* @__PURE__ */ jsx(PromptChoices, {
            name: "confluence-target",
            label: "Publish to",
            choices: TARGETS,
            value: target,
            onChange: (v) => {
              if (busy)
                return;
              const next = v === "file" ? "file" : "confluence";
              setTarget(next);
              storePublishTarget(next);
              setFileError(null);
              restart();
            }
          }),
          toFile ? /* @__PURE__ */ jsxs("p", {
            children: [
              "Each feature in ",
              /* @__PURE__ */ jsx("strong", {
                children: folderLabel
              }),
              " is saved as an HTML file of its page, all in one zip: open a file and copy its page into Confluence. Nothing is sent to the wiki, and the features link no pages."
            ]
          }) : /* @__PURE__ */ jsxs(Fragment2, {
            children: [
              /* @__PURE__ */ jsxs("p", {
                children: [
                  "Each feature in ",
                  /* @__PURE__ */ jsx("strong", {
                    children: folderLabel
                  }),
                  " becomes its own page under the parent page; a feature published before updates its page."
                ]
              }),
              /* @__PURE__ */ jsxs("label", {
                children: [
                  "Parent page url",
                  /* @__PURE__ */ jsx("input", {
                    "aria-label": "Parent page url",
                    autoFocus: true,
                    value: parentUrl,
                    disabled: busy,
                    onChange: (e) => {
                      setParentUrl(e.target.value);
                      restart();
                    },
                    placeholder: "https://wiki.acme.com/spaces/ABC/pages/99999/Parent+Page"
                  })
                ]
              }),
              parentUrl.trim() && problem && /* @__PURE__ */ jsx("p", {
                className: "hint",
                children: problem
              })
            ]
          }),
          /* @__PURE__ */ jsx(PromptChoices, {
            label: "Scenarios",
            choices: CONFLUENCE_PUBLISH_SCOPES,
            value: scope,
            onChange: (v) => {
              if (busy)
                return;
              setScope(v === "published" ? "published" : "all");
              restart();
            }
          }),
          features === null ? /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: "Loading the folder's features…"
          }) : features.length === 0 ? /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: "This folder has no features to publish."
          }) : /* @__PURE__ */ jsxs("fieldset", {
            className: "confluence-features",
            children: [
              /* @__PURE__ */ jsx("legend", {
                children: "Features"
              }),
              /* @__PURE__ */ jsx("ul", {
                children: features.map((f) => /* @__PURE__ */ jsxs("li", {
                  children: [
                    /* @__PURE__ */ jsxs("label", {
                      children: [
                        /* @__PURE__ */ jsx("input", {
                          type: "checkbox",
                          "aria-label": f.name,
                          checked: checked.has(f.file),
                          disabled: busy || states.get(f.file)?.kind === "done",
                          onChange: (e) => {
                            const next = new Set(checked);
                            if (e.target.checked)
                              next.add(f.file);
                            else
                              next.delete(f.file);
                            setChecked(next);
                          }
                        }),
                        f.name
                      ]
                    }),
                    !toFile && /* @__PURE__ */ jsx(FeatureRowStatus, {
                      feature: f,
                      state: states.get(f.file) ?? { kind: "waiting" },
                      onOpenLogs
                    })
                  ]
                }, f.file))
              })
            ]
          }),
          conflicts.length > 0 && !busy && /* @__PURE__ */ jsxs("p", {
            className: "confluence-conflict",
            role: "alert",
            children: [
              conflicts.length === 1 ? "A page was" : `${conflicts.length} pages were`,
              " changed in Confluence since last published from here. Publish anyway replaces those changes."
            ]
          }),
          fileError && /* @__PURE__ */ jsx(FailureLine, {
            service: "Confluence",
            error: fileError,
            details: null,
            onOpenLogs
          }),
          /* @__PURE__ */ jsxs("div", {
            className: "dialog-actions",
            children: [
              /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn btn-secondary",
                onClick: onClose,
                disabled: busy,
                children: states.size > 0 ? "Close" : "Cancel"
              }),
              /* @__PURE__ */ jsx("button", {
                type: "submit",
                className: `btn ${conflicts.length > 0 ? "btn-danger" : "btn-primary"}`,
                disabled: busy || problem !== null || pending.length === 0,
                children: label
              })
            ]
          })
        ]
      })
    })
  });
}

// plugins/confluence/src/ui/store.ts
var open = null;
var listeners = new Set;
function set(next) {
  if (next === open)
    return;
  open = next;
  for (const l of listeners)
    l();
}
async function folderFeatures(path) {
  try {
    const res = await fetch(`/api/folders/${encodeURIComponent(path)}/confluence`);
    if (res.ok) {
      const data = await res.json();
      return new Map(data.features.map((f) => [f.file, f]));
    }
  } catch {}
  return new Map;
}
var confluenceStore = {
  state: () => open,
  subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  openFeature(file) {
    set({ kind: "feature", file });
  },
  async openFolder({ path, label, features }) {
    const loading = { kind: "folder", path, label, features: null };
    set(loading);
    const known = await folderFeatures(path);
    if (open !== loading)
      return;
    set({ ...loading, features: features.map((f) => known.get(f.file) ?? { file: f.file, name: f.name }) });
  },
  close() {
    set(null);
  }
};

// plugins/confluence/src/ui/ConfluenceDialogs.tsx
function finishedMessage(results) {
  const created = results.filter((r) => r.created).length;
  const said = [
    ...created > 0 ? [`published ${created}`] : [],
    ...results.length - created > 0 ? [`updated ${results.length - created}`] : []
  ].join(", ");
  return `${said.charAt(0).toUpperCase()}${said.slice(1)} in Confluence`;
}
function ConfluenceDialogs({
  file,
  feature,
  applyFeature,
  confluencePublished,
  openObservability
}) {
  const open = useSyncExternalStore(confluenceStore.subscribe, confluenceStore.state, confluenceStore.state);
  const close = confluenceStore.close;
  const featureOpen = open?.kind === "feature" && open.file === file && feature !== null;
  const shown = featureOpen || open?.kind === "folder";
  const orphaned = open?.kind === "feature" && !featureOpen;
  useEffect(() => {
    if (orphaned)
      close();
  }, [orphaned, close]);
  useAppDialog(shown, close);
  const trapRef = useFocusTrap(shown);
  const [wikis, setWikis] = useState([]);
  useEffect(() => {
    if (!shown)
      return;
    let live = true;
    fetchConfluenceTokens().then((next) => {
      if (live)
        setWikis(next);
    });
    return () => {
      live = false;
    };
  }, [shown]);
  const openLogs = () => {
    close();
    openObservability("confluence");
  };
  if (featureOpen) {
    return /* @__PURE__ */ jsx(ConfluencePublishDialog, {
      file: open.file,
      featureName: feature.name,
      linkedUrl: feature.confluence?.url,
      initialParentUrl: feature.confluencePage?.parentUrl ?? "",
      wikis,
      trapRef,
      onClose: close,
      onOpenLogs: openLogs,
      onPublished: (result) => {
        confluencePublished(result);
        close();
      },
      onSavedFile: (saved) => {
        close();
        toast.success(`Saved “${saved.name}” — open it and copy the page into Confluence`);
        if (saved.warning)
          toast.error(saved.warning);
      }
    });
  }
  if (open?.kind !== "folder")
    return null;
  return /* @__PURE__ */ jsx(ConfluenceFolderPublishDialog, {
    folderPath: open.path,
    folderLabel: open.label,
    features: open.features,
    wikis,
    trapRef,
    onClose: close,
    onOpenLogs: openLogs,
    onPublished: applyFeature,
    onSavedFile: (saved, count) => {
      close();
      toast.success(`Saved ${count} page${count === 1 ? "" : "s"} as “${saved.name}” — open each file and copy its page into Confluence`);
      if (saved.warning)
        toast.error(saved.warning);
    },
    onFinished: (results) => {
      close();
      toast.success(finishedMessage(results));
      const warnings = results.flatMap((r) => r.warning ? [`${r.title}: ${r.warning}`] : []);
      if (warnings.length > 0)
        toast.error(warnings.join(" "));
    }
  }, `${open.path}:${open.features === null ? "loading" : "ready"}`);
}

// plugins/confluence/src/server/pause.ts
var DEFAULT_PAUSE_SECONDS = 1.5;

// plugins/confluence/src/ui/ConfluencePause.tsx
async function fetchConfluencePause() {
  try {
    const res = await fetch("/api/confluence/pause");
    if (!res.ok)
      return DEFAULT_PAUSE_SECONDS;
    const { pauseSeconds } = await res.json();
    return typeof pauseSeconds === "number" ? pauseSeconds : DEFAULT_PAUSE_SECONDS;
  } catch {
    return DEFAULT_PAUSE_SECONDS;
  }
}
async function saveConfluencePause(seconds) {
  const res = await fetch("/api/confluence/pause", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pauseSeconds: seconds })
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || typeof body.pauseSeconds !== "number")
    throw new Error(body.error ?? "The pause was not saved");
  return body.pauseSeconds;
}
function ConfluencePause({
  seconds,
  onSave
}) {
  const [draft, setDraft] = useState(String(seconds));
  useEffect(() => setDraft(String(seconds)), [seconds]);
  const commit = () => {
    const next = pauseSecondsFromDraft(draft, seconds);
    setDraft(String(next));
    if (next !== seconds)
      onSave(next);
  };
  return /* @__PURE__ */ jsxs("label", {
    className: "settings-row",
    children: [
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-label",
        children: [
          "Pause between calls (seconds)",
          /* @__PURE__ */ jsxs("span", {
            className: "settings-row-hint",
            children: [
              "Publishing waits this long after each call to the wiki before the next, so a folder's worth of pages stays under the wiki's rate limit. 0 is no pause; the default is",
              " ",
              DEFAULT_PAUSE_SECONDS,
              "."
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx("input", {
        type: "number",
        "aria-label": "Pause between calls to Confluence, in seconds",
        min: 0,
        max: MAX_PAUSE_SECONDS,
        step: 0.1,
        value: draft,
        onChange: (e) => setDraft(e.target.value),
        onBlur: commit,
        onKeyDown: (e) => {
          if (e.key === "Enter")
            e.currentTarget.blur();
        }
      })
    ]
  });
}

// plugins/confluence/src/ui/ConfluenceToken.tsx
async function postConfluenceToken(base, token) {
  try {
    const res = await fetch("/api/confluence/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base, token })
    });
    const data = await res.json();
    if (!res.ok || !data.base)
      return { error: data.error ?? "Confluence did not accept this token" };
    return { wiki: { base: data.base, user: data.user ?? "" } };
  } catch {
    return { error: "Could not save the token — is the server running?" };
  }
}
async function deleteConfluenceToken(base) {
  try {
    const res = await fetch("/api/confluence/tokens", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base })
    });
    if (!res.ok)
      return null;
    return (await res.json()).tokens ?? [];
  } catch {
    return null;
  }
}
function ConfluenceTokens({
  wikis,
  onChange
}) {
  const [base, setBase] = useState("");
  const [token, setToken] = useState("");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const cleanBase = normalizeConfluenceBase(base);
  const save = async () => {
    if (!token.trim() || !cleanBase)
      return;
    setBusy(true);
    setStatus(null);
    const result = await postConfluenceToken(cleanBase, token.trim());
    setBusy(false);
    if ("error" in result) {
      setStatus(result.error);
      return;
    }
    setToken("");
    setBase("");
    onChange([...wikis.filter((w) => w.base.toLowerCase() !== result.wiki.base.toLowerCase()), result.wiki]);
  };
  const remove = async (wiki) => {
    const next = await deleteConfluenceToken(wiki.base);
    if (next === null)
      setStatus(`Could not remove the token for ${wiki.base}`);
    else
      onChange(next);
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "paste-token confluence-tokens",
    children: [
      wikis.length > 0 && /* @__PURE__ */ jsx("ul", {
        className: "confluence-wikis",
        children: wikis.map((w) => /* @__PURE__ */ jsxs("li", {
          children: [
            /* @__PURE__ */ jsxs("span", {
              children: [
                /* @__PURE__ */ jsx("strong", {
                  children: w.base
                }),
                w.user && /* @__PURE__ */ jsxs("span", {
                  className: "hint",
                  children: [
                    " — as ",
                    w.user
                  ]
                })
              ]
            }),
            /* @__PURE__ */ jsx("button", {
              className: "link",
              onClick: () => void remove(w),
              "aria-label": `Remove the token for ${w.base}`,
              children: "Remove"
            })
          ]
        }, w.base))
      }),
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-hint",
        children: [
          wikis.length > 0 ? "Add another wiki" : "Add a wiki",
          " — its url and a personal access token:"
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "auth-row",
        children: [
          /* @__PURE__ */ jsx("input", {
            "aria-label": "Confluence url",
            className: "paste-token-host",
            value: base,
            onChange: (e) => setBase(e.target.value),
            placeholder: "https://wiki.acme.com"
          }),
          /* @__PURE__ */ jsx("input", {
            "aria-label": "Confluence personal access token",
            type: "password",
            autoComplete: "off",
            value: token,
            onChange: (e) => setToken(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter")
                save();
            },
            placeholder: "Personal access token"
          }),
          /* @__PURE__ */ jsx("button", {
            className: "secondary",
            disabled: busy || !token.trim() || !cleanBase,
            onClick: () => void save(),
            children: busy ? "Checking…" : "Save token"
          })
        ]
      }),
      /* @__PURE__ */ jsx("span", {
        className: "hint",
        children: "Create the token in Confluence under your profile → Personal Access Tokens, as a user who can add pages to the space. It is checked against the wiki and kept on this device only."
      }),
      status && /* @__PURE__ */ jsx("p", {
        className: "error",
        children: status
      })
    ]
  });
}

// plugins/confluence/src/server/template.ts
var TEMPLATE_PLACEHOLDERS = [
  { name: "jira", where: "page", kind: "markup", holds: "the feature's Jira tickets, each a link named by its number, ABC-123; empty when it has none" },
  { name: "feature", where: "page", kind: "text", holds: "the feature's name" },
  { name: "description", where: "page", kind: "markup", holds: "the feature's description" },
  { name: "scenarios", where: "page", kind: "list", holds: "each scenario being published, in the feature's order — inside a group, the group's" },
  { name: "noScenarios", where: "page", kind: "text", holds: "the note for a page with no scenario to show" },
  { name: "groups", where: "page", kind: "list", holds: "the scenarios as one group — or, with “Positive and negative scenarios” on, a Positive group and a Negative one" },
  { name: "polarity", where: "group", kind: "text", holds: "Positive or Negative; empty when the scenarios are not grouped" },
  { name: "polarityColour", where: "group", kind: "text", holds: "the group's colour: green for Positive, red for Negative" },
  { name: "number", where: "scenario", kind: "markup", holds: "the scenario's number, S1, as an anchor a reader can link to; empty for a draft" },
  { name: "name", where: "scenario", kind: "text", holds: "the scenario's name" },
  { name: "body", where: "scenario", kind: "markup", holds: "the scenario's steps" },
  { name: "status", where: "scenario", kind: "text", holds: "draft, proposed, published or implemented" },
  { name: "version", where: "scenario", kind: "text", holds: "the scenario's version number" },
  { name: "hasTests", where: "scenario", kind: "flag", holds: "whether the scenario links any test" },
  { name: "tests", where: "scenario", kind: "list", holds: "each test the scenario links" },
  { name: "test", where: "test", kind: "markup", holds: "a link to the test, named after it" }
];
var PLACEHOLDERS = new Map(TEMPLATE_PLACEHOLDERS.map((p) => [p.name, p]));
var SCOPE_SECTION = {
  group: "groups",
  scenario: "scenarios",
  test: "tests"
};
var DEFAULT_CONFLUENCE_TEMPLATE = `{{#jira}}
<p><strong>Jira:</strong> {{jira}}</p>
{{/jira}}
{{description}}
{{^scenarios}}
<p><em>{{noScenarios}}</em></p>
{{/scenarios}}
{{#groups}}
{{#polarity}}
<h1><span style="color: {{polarityColour}};">{{polarity}}</span></h1>
{{/polarity}}
{{#scenarios}}
<h2>{{#number}}{{number}} · {{/number}}{{name}}</h2>
{{body}}
{{#hasTests}}
<p><strong>Tests</strong></p>
<ul>
{{#tests}}
<li>{{test}}</li>
{{/tests}}
</ul>
{{/hasTests}}
{{/scenarios}}
{{/groups}}`;
var MAX_TEMPLATE_CHARS = 50000;
var tidyTemplate = (text) => text.replace(/\r\n?/g, `
`).trim();
function isDefaultTemplate(text) {
  const tidy = tidyTemplate(text ?? "");
  return tidy === "" || tidy === DEFAULT_CONFLUENCE_TEMPLATE;
}
var TOKEN = /<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|\{\{[ \t]*([#^/]?)[ \t]*([A-Za-z][A-Za-z0-9]*)[ \t]*\}\}|\{\{/g;
var LAYOUT = /[ \t]*\n[ \t]*/g;
var tag = (name, sigil = "") => `{{${sigil}${name}}}`;
function parse(template) {
  const root = [];
  const open = [];
  const sections = [];
  const markupValues = [];
  const masked = [];
  let problem = null;
  const fail = (at, message) => {
    problem ??= { at, message };
  };
  const nodes = () => open.at(-1)?.nodes ?? root;
  const text = (literal, verbatim = false) => {
    masked.push(literal);
    const kept = verbatim ? literal : literal.replace(LAYOUT, "");
    if (kept)
      nodes().push({ kind: "text", text: kept });
  };
  const inScope = (scope) => scope === "page" || open.some((s) => !s.inverted && s.name === SCOPE_SECTION[scope]);
  let last = 0;
  for (const m of template.matchAll(TOKEN)) {
    const at = m.index;
    text(template.slice(last, at));
    last = at + m[0].length;
    if (m[0].startsWith("<![CDATA[")) {
      text(m[0], true);
      continue;
    }
    const name = m[2];
    if (name === undefined) {
      fail(at, "{{ starts no placeholder — a placeholder is a name in double braces, like {{name}}");
      text(m[0], true);
      continue;
    }
    const sigil = m[1];
    const known = PLACEHOLDERS.get(name);
    if (!known)
      fail(at, `${tag(name, sigil)} is not a placeholder`);
    if (sigil === "/") {
      masked.push(" ".repeat(m[0].length));
      const section = open.at(-1);
      if (!section) {
        fail(at, `${tag(name, "/")} closes nothing`);
      } else if (section.name !== name) {
        fail(at, `${tag(name, "/")} closes ${tag(section.name, section.inverted ? "^" : "#")}, which wants ${tag(section.name, "/")}`);
      } else {
        open.pop();
        sections.push({ name, inner: [section.innerStart, at] });
      }
      continue;
    }
    if (known && !inScope(known.where)) {
      const giver = SCOPE_SECTION[known.where];
      fail(at, `${tag(name, sigil)} belongs inside ${tag(giver, "#")} … ${tag(giver, "/")}`);
    }
    if (sigil === "") {
      masked.push("x".repeat(m[0].length));
      if (known?.kind === "markup")
        markupValues.push({ name, at });
      nodes().push({ kind: "value", name });
      continue;
    }
    masked.push(" ".repeat(m[0].length));
    const section = { kind: "section", name, inverted: sigil === "^", nodes: [] };
    nodes().push(section);
    open.push({ name, inverted: section.inverted, nodes: section.nodes, at, innerStart: last });
  }
  text(template.slice(last));
  const unclosed = open.at(-1);
  if (unclosed) {
    fail(unclosed.at, `${tag(unclosed.name, unclosed.inverted ? "^" : "#")} is never closed — add ${tag(unclosed.name, "/")}`);
  }
  return { nodes: root, problem, markup: masked.join(""), sections, markupValues };
}
var OPEN_TAG = /<([A-Za-z][\w:.-]*)(?:\s+[A-Za-z_:][\w:.-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*\s*(\/?)>/y;
var CLOSE_TAG = /<\/([A-Za-z][\w:.-]*)\s*>/y;
var ENTITY = /&(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/y;
var BARE_AMP = /&(?!(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);)/;
var STANDS_ALONE = /^(?:br|hr|img|col|input|meta|link)$/i;
function checkMarkup(markup, [from, to], within) {
  const tags = [];
  const open = [];
  const done = (problem) => ({ problem, tags });
  const whole = within ? ` — the inside of ${tag(within, "#")} must hold whole tags` : "";
  let i = from;
  while (i < to) {
    const c = markup[i];
    if (c === "&") {
      ENTITY.lastIndex = i;
      const entity = ENTITY.exec(markup);
      if (!entity)
        return done({ at: i, message: "a bare & — write &amp;" });
      i += entity[0].length;
      continue;
    }
    if (c !== "<") {
      i++;
      continue;
    }
    if (markup.startsWith("<![CDATA[", i)) {
      const end = markup.indexOf("]]>", i);
      if (end < 0 || end + 3 > to)
        return done({ at: i, message: "<![CDATA[ is never closed — add ]]>" });
      i = end + 3;
      continue;
    }
    if (markup.startsWith("<!--", i)) {
      const end = markup.indexOf("-->", i);
      if (end < 0 || end + 3 > to)
        return done({ at: i, message: "<!-- is never closed — add -->" });
      i = end + 3;
      continue;
    }
    CLOSE_TAG.lastIndex = i;
    const close = CLOSE_TAG.exec(markup);
    if (close && i + close[0].length <= to) {
      const opened = open.pop();
      if (!opened) {
        return done({ at: i, message: within ? `</${close[1]}> closes a tag opened outside${whole}` : `</${close[1]}> closes nothing` });
      }
      if (opened.name !== close[1]) {
        if (STANDS_ALONE.test(opened.name)) {
          return done({ at: opened.at, message: `<${opened.name}> is never closed — write <${opened.name} />` });
        }
        return done({ at: i, message: `</${close[1]}> closes <${opened.name}>, which wants </${opened.name}>` });
      }
      tags.push([i, i + close[0].length]);
      i += close[0].length;
      continue;
    }
    OPEN_TAG.lastIndex = i;
    const opening = OPEN_TAG.exec(markup);
    if (!opening || i + opening[0].length > to) {
      return done({ at: i, message: "a < that starts no tag — write &lt;, or check the tag's attributes are quoted" });
    }
    const amp = BARE_AMP.exec(opening[0]);
    if (amp)
      return done({ at: i + amp.index, message: "a bare & — write &amp;" });
    if (opening[2] !== "/")
      open.push({ name: opening[1], at: i });
    tags.push([i, i + opening[0].length]);
    i += opening[0].length;
  }
  const unclosed = open.at(-1);
  if (unclosed) {
    const alone = STANDS_ALONE.test(unclosed.name) ? ` — write <${unclosed.name} />` : whole;
    return done({ at: unclosed.at, message: `<${unclosed.name}> is never closed${alone}` });
  }
  return done(null);
}
function templateProblem(text) {
  const template = text.replace(/\r\n?/g, `
`);
  if (tidyTemplate(template).length > MAX_TEMPLATE_CHARS) {
    return `The template is too long: ${tidyTemplate(template).length.toLocaleString("en-US")} characters, and at most ${MAX_TEMPLATE_CHARS.toLocaleString("en-US")} fit`;
  }
  const said = ({ at, message }) => `Line ${template.slice(0, at).split(`
`).length}: ${message}`;
  const parsed = parse(template);
  if (parsed.problem)
    return said(parsed.problem);
  const { markup } = parsed;
  const page = checkMarkup(markup, [0, markup.length], null);
  if (page.problem)
    return said(page.problem);
  for (const section of parsed.sections) {
    const inside = checkMarkup(markup, section.inner, section.name);
    if (inside.problem)
      return said(inside.problem);
  }
  for (const value of parsed.markupValues) {
    if (page.tags.some(([start, end]) => value.at > start && value.at < end)) {
      return said({ at: value.at, message: `${tag(value.name)} holds markup, so it cannot sit inside a tag` });
    }
  }
  const attachment = /<ri:attachment\b/.exec(markup);
  if (attachment) {
    return said({ at: attachment.index, message: 'a template cannot show an attachment — show an image by its url, with <ri:url ri:value="…" />' });
  }
  return null;
}

// plugins/confluence/src/ui/TemplateSetting.tsx
async function fetchConfluenceTemplate() {
  try {
    const res = await fetch("/api/confluence/template");
    if (!res.ok)
      return null;
    const data = await res.json();
    return typeof data.template === "string" && typeof data.file === "string" ? { file: data.file, template: data.template, isDefault: data.isDefault === true, ...data.problem ? { problem: data.problem } : {} } : null;
  } catch {
    return null;
  }
}
async function putConfluenceTemplate(template) {
  try {
    const res = await fetch("/api/confluence/template", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ template })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || typeof data.template !== "string" || typeof data.file !== "string") {
      return { error: data.error ?? `Saving the template failed (HTTP ${res.status})` };
    }
    return { stored: { file: data.file, template: data.template, isDefault: data.isDefault === true } };
  } catch {
    return { error: "Could not save the template — is the server running?" };
  }
}
function templateEditState(draft, stored) {
  const problem = templateProblem(draft);
  const same = (tidyTemplate(draft) || DEFAULT_CONFLUENCE_TEMPLATE) === (tidyTemplate(stored) || DEFAULT_CONFLUENCE_TEMPLATE);
  return { problem, canSave: problem === null && !same, canReset: !isDefaultTemplate(draft) };
}
var SCOPE_NOTE = {
  page: "",
  group: " — inside {{#groups}}",
  scenario: " — inside {{#scenarios}}",
  test: " — inside {{#tests}}"
};
function TemplatePlaceholders() {
  return /* @__PURE__ */ jsxs("details", {
    className: "confluence-template-help",
    children: [
      /* @__PURE__ */ jsx("summary", {
        children: "Placeholders"
      }),
      /* @__PURE__ */ jsxs("p", {
        children: [
          /* @__PURE__ */ jsx("code", {
            children: "{{name}}"
          }),
          " is filled in with a value. ",
          /* @__PURE__ */ jsx("code", {
            children: "{{#name}} … {{/name}}"
          }),
          " repeats for each item of a list, or shows once when the value is not empty; ",
          /* @__PURE__ */ jsx("code", {
            children: "{{^name}} … {{/name}}"
          }),
          " shows when it is empty. Everything from the feature arrives escaped. Line breaks and indentation are for reading only: the page gets none of them."
        ]
      }),
      /* @__PURE__ */ jsx("ul", {
        children: TEMPLATE_PLACEHOLDERS.map((p) => /* @__PURE__ */ jsxs("li", {
          children: [
            /* @__PURE__ */ jsx("code", {
              children: `{{${p.name}}}`
            }),
            " ",
            p.holds,
            SCOPE_NOTE[p.where]
          ]
        }, p.name))
      })
    ]
  });
}
function ConfluenceTemplateEditor({
  stored,
  readOnly = false,
  onSave
}) {
  const [draft, setDraft] = useState(stored.template);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => setDraft(stored.template), [stored.template]);
  const { problem, canSave, canReset } = useMemo(() => templateEditState(draft, stored.template), [draft, stored.template]);
  const save = async () => {
    setSaving(true);
    setError(await onSave(draft));
    setSaving(false);
  };
  const status = error ?? problem ?? (canSave ? "Changed — not saved yet." : stored.isDefault ? "The built-in template." : `This data folder's own template, in ${stored.file}.`);
  return /* @__PURE__ */ jsxs("div", {
    className: "confluence-template",
    children: [
      /* @__PURE__ */ jsx("textarea", {
        "aria-label": "Confluence page template",
        className: "confluence-template-text",
        rows: 16,
        spellCheck: false,
        autoCapitalize: "off",
        autoCorrect: "off",
        wrap: "off",
        readOnly,
        disabled: saving,
        value: draft,
        onChange: (e) => {
          setDraft(e.target.value);
          setError(null);
        }
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "confluence-template-tools",
        children: [
          !readOnly && /* @__PURE__ */ jsxs(Fragment2, {
            children: [
              /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "secondary",
                disabled: saving || !canSave,
                onClick: () => void save(),
                children: saving ? "Saving…" : "Save template"
              }),
              /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "link",
                disabled: saving || !canReset,
                onClick: () => setDraft(DEFAULT_CONFLUENCE_TEMPLATE),
                children: "Reset to default"
              })
            ]
          }),
          /* @__PURE__ */ jsx("span", {
            className: error || problem ? "error" : "hint",
            role: "status",
            children: status
          })
        ]
      }),
      /* @__PURE__ */ jsx(TemplatePlaceholders, {})
    ]
  });
}
function ConfluenceTemplateSetting({ readOnly = false }) {
  const [stored, setStored] = useState(null);
  useEffect(() => {
    let live = true;
    fetchConfluenceTemplate().then((t) => {
      if (live)
        setStored(t);
    });
    return () => {
      live = false;
    };
  }, []);
  if (!stored)
    return null;
  return /* @__PURE__ */ jsx("div", {
    className: "settings-row",
    children: /* @__PURE__ */ jsxs("span", {
      className: "settings-row-label",
      children: [
        "Page template",
        /* @__PURE__ */ jsxs("span", {
          className: "settings-row-hint",
          children: [
            "How a published page is laid out, as a wiki page or as a file: Confluence's storage format, with placeholders the app fills in. Kept in this data folder's ",
            stored.file,
            ", so everyone publishing from it gets the same page."
          ]
        }),
        /* @__PURE__ */ jsx(ConfluenceTemplateEditor, {
          stored,
          readOnly,
          onSave: async (template) => {
            const result = await putConfluenceTemplate(template);
            if ("error" in result)
              return result.error;
            setStored(result.stored);
            return null;
          }
        })
      ]
    })
  });
}

// plugins/confluence/src/ui/ConfluenceSettings.tsx
function ConfluenceSettings({ settings }) {
  const [wikis, setWikis] = useState([]);
  const [pause, setPause] = useState(DEFAULT_PAUSE_SECONDS);
  useEffect(() => {
    let live = true;
    fetchConfluenceTokens().then((next) => {
      if (live)
        setWikis(next);
    });
    fetchConfluencePause().then((next) => {
      if (live)
        setPause(next);
    });
    return () => {
      live = false;
    };
  }, []);
  const [attempt, setAttempt] = useState(0);
  const save = (seconds) => saveConfluencePause(seconds).then(setPause, (e) => {
    toast.error(e.message);
    setAttempt((n) => n + 1);
  });
  const locked = useRepoReadOnly() !== null || settings.readOnly === true;
  const dataDir = typeof settings.dataDir === "string" ? settings.dataDir : "";
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx("div", {
        className: "settings-row",
        children: /* @__PURE__ */ jsxs("span", {
          className: "settings-row-label",
          children: [
            "Confluence personal access tokens",
            /* @__PURE__ */ jsx("span", {
              className: "settings-row-hint",
              children: `With a token for the wiki, "Publish to Confluence…" in a feature's ⋯ menu publishes it as a page, a folder's publishes all its features, and "Import from Confluence…" reads pages into a new feature. Without one, "Publish to Confluence…" can still save a page as a file to copy into the wiki.`
            }),
            /* @__PURE__ */ jsx(ConfluenceTokens, {
              wikis,
              onChange: setWikis
            })
          ]
        })
      }),
      /* @__PURE__ */ jsx(ConfluencePause, {
        seconds: pause,
        onSave: save
      }, attempt),
      /* @__PURE__ */ jsx(ConfluenceTemplateSetting, {
        readOnly: locked
      }, dataDir)
    ]
  });
}

// plugins/confluence/src/ui/styles.ts
var CONFLUENCE_CSS = `
/* Settings → Confluence, the page template ("The page's layout is a
   template, edited in Settings"): the template in a field the row's full
   width, its buttons and what is wrong with it under it, then the
   placeholders it may use. */
.confluence-template {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.4rem;
  font-weight: 400;
}

.app-page .confluence-template-text {
  width: 100%;
  min-height: 12rem;
  padding: 0.5rem 0.7rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--text-1);
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  line-height: 1.55;
  resize: vertical;
  /* A template is read a tag to a line: a long one scrolls, it never wraps. */
  white-space: pre;
  overflow: auto;
}

.app-page .confluence-template-text:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--ring);
}

.confluence-template-tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  font-size: 0.8125rem;
}

.confluence-template-tools .error,
.confluence-template-tools .hint {
  margin: 0;
  flex: 1;
  min-width: 12rem;
}

.confluence-template-help {
  font-size: 0.8125rem;
  color: var(--text-2);
}

.confluence-template-help summary {
  cursor: pointer;
  color: var(--text-1);
}

.confluence-template-help p {
  margin: 0.5rem 0;
  line-height: 1.5;
}

.confluence-template-help ul {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  line-height: 1.45;
}

.confluence-template-help code {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--text-1);
}

/* Publishing a folder to Confluence: its features, each with a checkbox and
   how its publish went. */
.confluence-features {
  border: none;
  margin: 0;
  padding: 0;
  min-width: 0;
}

.confluence-features legend {
  padding: 0;
  margin-bottom: 0.3rem;
  font-size: 0.8125rem;
}

.confluence-features ul {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 16rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.confluence-features li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
  font-size: 0.8125rem;
}

.dialog .confluence-features li > label {
  display: flex;
  flex-direction: row;
  align-items: center;
  color: var(--text-1);
  font-size: 0.8125rem;
  font-weight: 400;
  gap: 0.4rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.confluence-features li > .hint,
.confluence-features li > .error {
  margin: 0;
}

.confluence-row-conflict {
  color: var(--status-proposed);
}
`;

// plugins/confluence/src/client.tsx
var ID = "confluence";
var LABEL = "Publish to Confluence…";
var canPublish = (ctx) => !ctx.demo && !ctx.hosted;
var plugin = {
  name: ID,
  inject: ["featureActions", "featureDialogs", "folderActions", "settings"],
  apply(ctx) {
    ctx.effect(() => () => confluenceStore.close());
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = ID;
        style.textContent = CONFLUENCE_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    ctx.effect(() => ctx.need("featureActions").add({
      id: ID,
      label: LABEL,
      icon: /* @__PURE__ */ jsx(BookOpen, {
        size: 13
      }),
      order: 100,
      when: canPublish,
      run: ({ file }) => confluenceStore.openFeature(file)
    }));
    ctx.effect(() => ctx.need("folderActions").add({
      id: ID,
      label: LABEL,
      icon: /* @__PURE__ */ jsx(BookOpen, {
        size: 13
      }),
      order: 100,
      when: canPublish,
      run: (folder) => confluenceStore.openFolder(folder)
    }));
    ctx.effect(() => ctx.need("featureDialogs").add({ id: ID, order: 100, Component: ConfluenceDialogs }));
    ctx.effect(() => ctx.need("settings").add({
      id: ID,
      title: "Confluence",
      hint: "Publish features as pages of a Confluence wiki, from a feature's ⋯ menu, or as files to copy into it by hand. One personal access token per wiki, kept on this device.",
      order: 800,
      when: ({ demo, hosted }) => !demo && !hosted,
      Component: ConfluenceSettings
    }));
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=41098C13F194A3E164756E2164756E21
//# sourceMappingURL=client.js.map
