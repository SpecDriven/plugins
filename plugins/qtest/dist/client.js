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

// plugins/qtest/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();

// plugins/qtest/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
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

// plugins/qtest/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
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

// plugins/qtest/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/qtest/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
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

// plugins/qtest/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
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

// plugins/qtest/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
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

// plugins/qtest/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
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

// plugins/qtest/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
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

// plugins/qtest/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/qtest/node_modules/lucide-react/dist/esm/Icon.mjs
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
  const hasAccessibleProp = Boolean(children) || hasA11yProp(rest);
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

// plugins/qtest/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
function createLucideIcon(iconDataOrName, iconNode = [], aliases = []) {
  const iconData = typeof iconDataOrName === "string" ? toLucideIconData(iconDataOrName, iconNode, aliases) : iconDataOrName;
  const Component2 = forwardRef(({ className, ...props }, ref) => createElement(Icon, {
    ref,
    icon: iconData,
    className,
    ...props
  }));
  if (iconData.name) {
    Component2.displayName = toPascalCase(iconData.name);
  }
  return Component2;
}

// plugins/qtest/node_modules/lucide-react/dist/esm/icons/clipboard-check.mjs
var __iconData = {
  name: "clipboard-check",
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
    ["path", { d: "m9 14 2 2 4-4", key: "df797q" }]
  ]
};
__iconData.node;
var ClipboardCheck = createLucideIcon(__iconData);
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
var normalizeQtestBase = m2.normalizeQtestBase;
var parseModuleUrl = m2.parseModuleUrl;
var postConfluencePublish = m2.postConfluencePublish;
var sameQtestBase = m2.sameQtestBase;
var slugify = m2.slugify;
var toast = m2.toast;
var useAppDialog = m2.useAppDialog;
var useFocusTrap = m2.useFocusTrap;

// specdriven-shim:react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/qtest/src/ui/QtestPublishDialog.tsx
var SCOPES = [
  { value: "all", label: "All scenarios", hint: "Published, proposed and draft" },
  { value: "published", label: "Published scenarios only" }
];
function parentModuleProblem(parentUrl, sites) {
  if (!parentUrl.trim())
    return "Paste the url of the module to create the test cases under.";
  const ref = parseModuleUrl(parentUrl);
  if (!ref)
    return "Not a qTest module url — select the module in Test Design and copy the address.";
  if (!sites.some((s) => sameQtestBase(s.base, ref.base))) {
    return `No token for ${ref.base} — add one in Settings → qTest.`;
  }
  return null;
}
async function postQtestPublish(file, p) {
  try {
    const res = await fetch(`/api/features/${encodeURIComponent(file)}/qtest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parentUrl: p.parentUrl.trim(), scope: p.scope })
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        kind: "failed",
        error: data.error ?? `Creating the test cases failed (HTTP ${res.status})`,
        status: res.status,
        ...data.details ? { details: data.details } : {}
      };
    }
    return { kind: "done", result: data };
  } catch {
    return { kind: "failed", error: "Could not reach the server — is it running?" };
  }
}
function QtestPublishDialog({
  file,
  featureName,
  linkedUrl,
  initialParentUrl,
  sites,
  trapRef,
  onPublished,
  onClose,
  onOpenLogs
}) {
  const [parentUrl, setParentUrl] = useState(initialParentUrl);
  const [scope, setScope] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [details, setDetails] = useState(null);
  const problem = parentModuleProblem(parentUrl, sites);
  const publish = async () => {
    if (problem || busy)
      return;
    setBusy(true);
    setError(null);
    setDetails(null);
    const outcome = await postQtestPublish(file, { parentUrl, scope });
    setBusy(false);
    if (outcome.kind === "failed") {
      setError(outcome.error);
      setDetails(outcome.details ?? null);
      return;
    }
    if (outcome.result.failure) {
      setError(outcome.result.failure.message);
      setDetails(outcome.result.failure.details ?? null);
    }
    onPublished(outcome.result);
  };
  return /* @__PURE__ */ jsx("div", {
    className: "dialog-backdrop",
    ...backdropDismiss(onClose),
    children: /* @__PURE__ */ jsx("div", {
      className: "dialog modal-dialog confluence-dialog qtest-dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Publish qTest Test Cases",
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
            children: "Publish qTest Test Cases"
          }),
          /* @__PURE__ */ jsxs("p", {
            children: [
              "Each scenario of ",
              /* @__PURE__ */ jsx("strong", {
                children: featureName
              }),
              " becomes a test case in a module named after the feature, under the parent module",
              linkedUrl ? /* @__PURE__ */ jsxs(Fragment2, {
                children: [
                  "; creating them again updates",
                  " ",
                  /* @__PURE__ */ jsx("a", {
                    href: linkedUrl,
                    target: "_blank",
                    rel: "noreferrer",
                    children: "its module"
                  })
                ]
              }) : null,
              "."
            ]
          }),
          /* @__PURE__ */ jsxs("label", {
            children: [
              "Parent module url",
              /* @__PURE__ */ jsx("input", {
                "aria-label": "Parent module url",
                autoFocus: true,
                value: parentUrl,
                onChange: (e) => setParentUrl(e.target.value),
                placeholder: "https://acme.qtestnet.com/p/12/portal/project#tab=testdesign&object=0&id=901"
              })
            ]
          }),
          parentUrl.trim() && problem && /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: problem
          }),
          /* @__PURE__ */ jsx(PromptChoices, {
            label: "Scenarios",
            choices: SCOPES,
            value: scope,
            onChange: (v) => setScope(v === "published" ? "published" : "all")
          }),
          error && /* @__PURE__ */ jsx(FailureLine, {
            service: "qTest",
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
                className: "btn btn-primary",
                disabled: busy || problem !== null,
                children: busy ? "Publishing…" : "Publish test cases"
              })
            ]
          })
        ]
      })
    })
  });
}

// plugins/qtest/src/ui/QtestToken.tsx
async function fetchQtestTokens() {
  try {
    const res = await fetch("/api/qtest/tokens");
    if (!res.ok)
      return [];
    const data = await res.json();
    return data.tokens ?? [];
  } catch {
    return [];
  }
}
async function postQtestToken(base, token) {
  try {
    const res = await fetch("/api/qtest/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base, token })
    });
    const data = await res.json();
    if (!res.ok || !data.base) {
      return { error: data.error ?? "qTest did not accept this token", ...data.details ? { details: data.details } : {} };
    }
    return { site: { base: data.base, user: data.user ?? "" } };
  } catch {
    return { error: "Could not save the token — is the server running?" };
  }
}
function QtestTokens({ sites, onChange }) {
  const saved = sites[0] ?? null;
  const [base, setBase] = useState(null);
  const [token, setToken] = useState("");
  const [status, setStatus] = useState(null);
  const [details, setDetails] = useState(null);
  const [busy, setBusy] = useState(false);
  const shownBase = base ?? saved?.base ?? "";
  const cleanBase = normalizeQtestBase(shownBase);
  const save = async () => {
    if (!token.trim() || !cleanBase)
      return;
    setBusy(true);
    setStatus(null);
    setDetails(null);
    const result = await postQtestToken(cleanBase, token.trim());
    setBusy(false);
    if ("error" in result) {
      setStatus(result.error);
      setDetails(result.details ?? null);
      return;
    }
    setToken("");
    setBase(null);
    onChange([result.site]);
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "paste-token confluence-tokens qtest-tokens",
    children: [
      /* @__PURE__ */ jsxs("div", {
        className: "auth-row",
        children: [
          /* @__PURE__ */ jsx("input", {
            "aria-label": "qTest url",
            className: "paste-token-host",
            value: shownBase,
            onChange: (e) => setBase(e.target.value),
            placeholder: "https://acme.qtestnet.com"
          }),
          /* @__PURE__ */ jsx("input", {
            "aria-label": "qTest Bearer token",
            type: "password",
            autoComplete: "off",
            value: token,
            onChange: (e) => setToken(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter")
                save();
            },
            placeholder: saved ? "Paste to replace" : "Bearer token"
          }),
          /* @__PURE__ */ jsx("button", {
            type: "button",
            className: "btn btn-secondary",
            disabled: busy || !token.trim() || !cleanBase,
            onClick: () => void save(),
            children: busy ? "Checking…" : "Save"
          })
        ]
      }),
      /* @__PURE__ */ jsxs("span", {
        className: "hint",
        children: [
          saved && /* @__PURE__ */ jsxs(Fragment2, {
            children: [
              "Token saved",
              saved.user ? ` — it reaches ${saved.user}` : "",
              ".",
              " "
            ]
          }),
          'Copy the Bearer token from qTest under your name → API & SDK, as a user who can add test cases to the project — with or without the leading "Bearer". It is checked against the site and kept on this device only.'
        ]
      }),
      status && /* @__PURE__ */ jsx(FailureLine, {
        service: "qTest",
        error: status,
        details
      })
    ]
  });
}

// plugins/qtest/src/ui/WikiQtestPublishDialog.tsx
async function publishPageThenCases(p) {
  const out = {};
  if (!p.pageDone) {
    out.page = await p.publishPage();
    if (out.page.kind !== "done")
      return out;
  }
  out.cases = await p.publishCases();
  return out;
}
function StepLine({ label, state }) {
  const said = state.kind === "busy" ? "publishing…" : state.kind === "done" ? state.text : state.kind === "failed" ? "failed" : "waiting";
  return /* @__PURE__ */ jsxs("li", {
    className: `publish-step publish-step-${state.kind}`,
    children: [
      /* @__PURE__ */ jsx("span", {
        className: "publish-step-label",
        children: label
      }),
      /* @__PURE__ */ jsx("span", {
        className: "publish-step-state",
        children: said
      })
    ]
  });
}
function WikiQtestPublishDialog({
  file,
  featureName,
  linkedPageUrl,
  linkedModuleUrl,
  initialParentPageUrl,
  initialParentModuleUrl,
  wikis,
  sites,
  trapRef,
  onPagePublished,
  onCasesPublished,
  onClose,
  onOpenLogs
}) {
  const [pageUrl, setPageUrl] = useState(initialParentPageUrl);
  const [moduleUrl, setModuleUrl] = useState(initialParentModuleUrl);
  const [scope, setScope] = useState("all");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(null);
  const [cases, setCases] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [pageError, setPageError] = useState(null);
  const [casesError, setCasesError] = useState(null);
  const pageProblem = confluenceParentUrlProblem(pageUrl, wikis);
  const moduleProblem = parentModuleProblem(moduleUrl, sites);
  const problem = pageProblem ?? moduleProblem;
  const started = busy || page !== null || pageError !== null || casesError !== null;
  const resetPage = () => {
    setPage(null);
    setConflict(null);
    setPageError(null);
    setCases(null);
    setCasesError(null);
  };
  const publish = async () => {
    if (problem || busy)
      return;
    setBusy(true);
    setPageError(null);
    setCasesError(null);
    setCases(null);
    const outcome = await publishPageThenCases({
      pageDone: page !== null,
      publishPage: () => postConfluencePublish(file, { parentUrl: pageUrl, scope, force: conflict !== null }),
      publishCases: () => postQtestPublish(file, { parentUrl: moduleUrl, scope })
    });
    setBusy(false);
    if (outcome.page) {
      if (outcome.page.kind === "conflict")
        return setConflict(outcome.page.conflict);
      if (outcome.page.kind === "failed") {
        return setPageError({ error: outcome.page.error, details: outcome.page.details ?? null });
      }
      setConflict(null);
      setPage(outcome.page.result);
      onPagePublished(outcome.page.result);
    }
    if (!outcome.cases)
      return;
    if (outcome.cases.kind === "failed") {
      return setCasesError({ error: outcome.cases.error, details: outcome.cases.details ?? null });
    }
    const written = outcome.cases.result;
    setCases(written);
    if (written.failure)
      setCasesError({ error: written.failure.message, details: written.failure.details ?? null });
    onCasesPublished(written);
  };
  const pageState = page ? { kind: "done", text: page.created ? "page created" : "page updated" } : busy ? { kind: "busy" } : pageError || conflict ? { kind: "failed" } : { kind: "pending" };
  const casesState = cases ? {
    kind: cases.failure ? "failed" : "done",
    text: [
      cases.created > 0 ? `${cases.created} created` : "",
      cases.updated > 0 ? `${cases.updated} updated` : "",
      (cases.deleted ?? 0) > 0 ? `${cases.deleted} deleted` : ""
    ].filter(Boolean).join(", ")
  } : busy && page ? { kind: "busy" } : casesError ? { kind: "failed" } : { kind: "pending" };
  return /* @__PURE__ */ jsx("div", {
    className: "dialog-backdrop",
    ...backdropDismiss(onClose),
    children: /* @__PURE__ */ jsx("div", {
      className: "dialog modal-dialog confluence-dialog wiki-qtest-dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Publish to Wiki & qTest",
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
            children: "Publish to Wiki & qTest"
          }),
          /* @__PURE__ */ jsxs("p", {
            children: [
              /* @__PURE__ */ jsx("strong", {
                children: featureName
              }),
              " becomes a page under the parent page",
              linkedPageUrl ? /* @__PURE__ */ jsxs(Fragment2, {
                children: [
                  " ",
                  "(updating",
                  " ",
                  /* @__PURE__ */ jsx("a", {
                    href: linkedPageUrl,
                    target: "_blank",
                    rel: "noreferrer",
                    children: "its page"
                  }),
                  ")"
                ]
              }) : null,
              ", and then each scenario a test case in a module named after the feature, under the parent module",
              linkedModuleUrl ? /* @__PURE__ */ jsxs(Fragment2, {
                children: [
                  " ",
                  "(updating",
                  " ",
                  /* @__PURE__ */ jsx("a", {
                    href: linkedModuleUrl,
                    target: "_blank",
                    rel: "noreferrer",
                    children: "its module"
                  }),
                  ")"
                ]
              }) : null,
              ". The test cases link their scenarios on the page."
            ]
          }),
          /* @__PURE__ */ jsxs("label", {
            children: [
              "Parent page url",
              /* @__PURE__ */ jsx("input", {
                "aria-label": "Parent page url",
                autoFocus: true,
                value: pageUrl,
                onChange: (e) => {
                  setPageUrl(e.target.value);
                  resetPage();
                },
                placeholder: "https://wiki.acme.com/spaces/ABC/pages/99999/Parent+Page"
              })
            ]
          }),
          pageUrl.trim() && pageProblem && /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: pageProblem
          }),
          /* @__PURE__ */ jsxs("label", {
            children: [
              "Parent module url",
              /* @__PURE__ */ jsx("input", {
                "aria-label": "Parent module url",
                value: moduleUrl,
                onChange: (e) => {
                  setModuleUrl(e.target.value);
                  setCasesError(null);
                },
                placeholder: "https://acme.qtestnet.com/p/12/portal/project#tab=testdesign&object=0&id=901"
              })
            ]
          }),
          moduleUrl.trim() && moduleProblem && /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: moduleProblem
          }),
          /* @__PURE__ */ jsx(PromptChoices, {
            label: "Scenarios",
            choices: CONFLUENCE_PUBLISH_SCOPES,
            value: scope,
            onChange: (v) => {
              setScope(v === "published" ? "published" : "all");
              resetPage();
            }
          }),
          started && /* @__PURE__ */ jsxs("ul", {
            className: "publish-steps",
            "aria-label": "Progress",
            children: [
              /* @__PURE__ */ jsx(StepLine, {
                label: "Wiki page",
                state: pageState
              }),
              /* @__PURE__ */ jsx(StepLine, {
                label: "qTest test cases",
                state: casesState
              })
            ]
          }),
          conflict && /* @__PURE__ */ jsx(ConfluenceConflictNotice, {
            conflict
          }),
          pageError && /* @__PURE__ */ jsx(FailureLine, {
            service: "Confluence",
            error: pageError.error,
            details: pageError.details,
            onOpenLogs: onOpenLogs ? () => onOpenLogs("confluence") : undefined
          }),
          casesError && /* @__PURE__ */ jsx(FailureLine, {
            service: "qTest",
            error: casesError.error,
            details: casesError.details,
            onOpenLogs: onOpenLogs ? () => onOpenLogs("qtest") : undefined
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
                children: busy ? "Publishing…" : conflict ? "Publish anyway" : page ? "Publish test cases" : "Publish"
              })
            ]
          })
        ]
      })
    })
  });
}

// plugins/qtest/src/ui/store.ts
var INITIAL = { open: null, sites: [], parentUrl: "", confluenceEnabled: false };
var state = INITIAL;
var listeners = new Set;
function set(patch) {
  state = { ...state, ...patch };
  for (const l of listeners)
    l();
}
var qtestStore = {
  state: () => state,
  subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  openDialog(kind, file) {
    set({ open: { kind, file } });
  },
  closeDialog() {
    set({ open: null });
  },
  setSites(sites) {
    set({ sites });
  },
  setParentUrl(parentUrl) {
    set({ parentUrl });
  },
  applySettings(payload) {
    if (!payload)
      return;
    const mine = payload.pluginSettings?.qtest;
    const parentUrl = typeof mine?.qtestParentUrl === "string" ? mine.qtestParentUrl : state.parentUrl;
    set({ parentUrl, confluenceEnabled: payload.confluenceEnabled === true });
  },
  reset() {
    state = INITIAL;
    for (const l of listeners)
      l();
  }
};
function useQtestStore() {
  return useSyncExternalStore(qtestStore.subscribe, qtestStore.state, qtestStore.state);
}

// plugins/qtest/src/ui/QtestDialogs.tsx
function qtestPublishedToast(data) {
  const open = { label: "Open module", run: () => window.open(data.module.url, "_blank", "noreferrer") };
  const what = [
    data.created > 0 ? `created ${data.created}` : "",
    data.updated > 0 ? `updated ${data.updated}` : "",
    (data.deleted ?? 0) > 0 ? `deleted ${data.deleted}` : "",
    (() => {
      const pids = (data.requirements ?? []).filter((r) => r.linked + r.alreadyLinked > 0).map((r) => r.pid);
      return pids.length > 0 ? `linked to ${pids.join(", ")}` : "";
    })()
  ].filter(Boolean).join(", ");
  if (what || !data.failure)
    toast.success(`qTest: ${what || "nothing to write"} for “${data.title}”`, { action: open });
  if (data.warning)
    toast.error(data.warning);
}
function QtestDialogs(props) {
  const { file, feature, applyFeature, confluencePublished, openObservability } = props;
  const { open, sites, parentUrl } = useQtestStore();
  const showing = open !== null && feature !== null && open.file === file ? open.kind : null;
  const [wikis, setWikis] = useState([]);
  const qtestTrapRef = useFocusTrap(showing === "qtest");
  const wikiTrapRef = useFocusTrap(showing === "wiki-qtest");
  useAppDialog(showing !== null, () => qtestStore.closeDialog());
  useEffect(() => {
    if (open !== null && open.file !== file)
      qtestStore.closeDialog();
  }, [open, file]);
  useEffect(() => {
    if (showing === null)
      return;
    let live = true;
    fetchQtestTokens().then((next) => {
      if (live)
        qtestStore.setSites(next);
    });
    if (showing === "wiki-qtest") {
      fetchConfluenceTokens().then((next) => {
        if (live)
          setWikis(next);
      });
    }
    return () => {
      live = false;
    };
  }, [showing]);
  if (showing === null || !file || !feature)
    return null;
  const published = (data) => {
    applyFeature(file, data);
    qtestStore.setParentUrl(data.parentUrl);
    qtestPublishedToast(data);
    if (!data.failure)
      qtestStore.closeDialog();
  };
  const leaveFor = (component) => {
    qtestStore.closeDialog();
    openObservability(component);
  };
  const close = () => qtestStore.closeDialog();
  const initialParentModuleUrl = feature.qtestModule?.parentUrl ?? parentUrl;
  return showing === "qtest" ? /* @__PURE__ */ jsx(QtestPublishDialog, {
    file,
    featureName: feature.name,
    linkedUrl: feature.qtest?.url,
    initialParentUrl: initialParentModuleUrl,
    sites,
    trapRef: qtestTrapRef,
    onClose: close,
    onOpenLogs: () => leaveFor("qtest"),
    onPublished: published
  }) : /* @__PURE__ */ jsx(WikiQtestPublishDialog, {
    file,
    featureName: feature.name,
    linkedPageUrl: feature.confluence?.url,
    linkedModuleUrl: feature.qtest?.url,
    initialParentPageUrl: feature.confluencePage?.parentUrl ?? "",
    initialParentModuleUrl,
    wikis,
    sites,
    trapRef: wikiTrapRef,
    onClose: close,
    onOpenLogs: leaveFor,
    onPagePublished: confluencePublished,
    onCasesPublished: published
  });
}

// plugins/qtest/src/ui/QtestSettings.tsx
function QtestSettings() {
  const { sites } = useQtestStore();
  useEffect(() => {
    let live = true;
    fetchQtestTokens().then((next) => {
      if (live)
        qtestStore.setSites(next);
    });
    return () => {
      live = false;
    };
  }, []);
  return /* @__PURE__ */ jsx("div", {
    className: "settings-row",
    children: /* @__PURE__ */ jsxs("span", {
      className: "settings-row-label",
      children: [
        "Create test cases from a feature",
        /* @__PURE__ */ jsx("span", {
          className: "settings-row-hint",
          children: `With a token for the site, a feature's ⋯ menu offers "Publish qTest Test Cases…": one module named after the feature under a parent module you pick, one test case per scenario. "Publish to Wiki & qTest…" publishes the Confluence page first and then the test cases, which link it.`
        }),
        /* @__PURE__ */ jsx(QtestTokens, {
          sites,
          onChange: (next) => qtestStore.setSites(next)
        })
      ]
    })
  });
}

// plugins/qtest/src/ui/styles.ts
var QTEST_CSS = `
.publish-steps {
  list-style: none;
  margin: 0;
  padding: 0.5rem 0.75rem;
  display: grid;
  gap: 0.25rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  font-size: 0.8125rem;
}

.publish-step {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
}

.publish-step-state {
  color: var(--text-2);
}

.publish-step-done .publish-step-state {
  color: var(--status-published, var(--text-2));
}

.publish-step-failed .publish-step-state {
  color: var(--danger-fg);
}
`;

// plugins/qtest/src/client.tsx
var ID = "qtest";
var canPublish = (ctx) => !ctx.demo && !ctx.hosted;
var plugin = {
  name: ID,
  inject: ["featureActions", "featureDialogs", "settings"],
  apply(ctx, config) {
    qtestStore.applySettings(config?.settings);
    ctx.on("settings/changed", (state2) => qtestStore.applySettings(state2));
    ctx.effect(() => () => qtestStore.reset());
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = ID;
        style.textContent = QTEST_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    const actions = ctx.need("featureActions");
    ctx.effect(() => actions.add({
      id: "qtest",
      label: "Publish qTest Test Cases…",
      icon: /* @__PURE__ */ jsx(ClipboardCheck, {
        size: 13
      }),
      order: 700,
      when: canPublish,
      async run({ file, feature }, app) {
        if (!feature.confluence) {
          const ok = await app.confirm({
            title: "No Confluence page",
            body: `“${feature.name}” has not been published to Confluence, so its test cases cannot link their scenarios there — they will name the spec file instead. Create the qTest test cases anyway?`,
            confirmLabel: "Create anyway",
            danger: false
          });
          if (!ok)
            return;
        }
        qtestStore.openDialog("qtest", file);
      }
    }));
    ctx.effect(() => actions.add({
      id: "wiki-qtest",
      label: "Publish to Wiki & qTest…",
      icon: /* @__PURE__ */ jsx(ClipboardCheck, {
        size: 13
      }),
      order: 701,
      when: (c) => canPublish(c) && qtestStore.state().confluenceEnabled,
      run: ({ file }) => qtestStore.openDialog("wiki-qtest", file)
    }));
    ctx.effect(() => ctx.need("featureDialogs").add({ id: "qtest", order: 700, Component: QtestDialogs }));
    ctx.effect(() => ctx.need("settings").add({
      id: "qtest-token",
      title: "qTest token",
      order: 700,
      when: ({ demo, hosted }) => !demo && !hosted,
      Component: QtestSettings
    }));
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=64D4208FC70B2C0064756E2164756E21
//# sourceMappingURL=client.js.map
