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

// plugins/import-specs/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => {
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
    return value;
  return (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();
};

// plugins/import-specs/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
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

// plugins/import-specs/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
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

// plugins/import-specs/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/import-specs/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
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

// plugins/import-specs/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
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

// plugins/import-specs/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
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

// plugins/import-specs/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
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

// plugins/import-specs/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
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

// plugins/import-specs/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/import-specs/node_modules/lucide-react/dist/esm/Icon.mjs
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

// plugins/import-specs/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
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

// plugins/import-specs/node_modules/lucide-react/dist/esm/icons/import.mjs
var __iconData = {
  name: "import",
  size: 24,
  node: [
    ["path", { d: "M12 3v12", key: "1x0j5s" }],
    ["path", { d: "m8 11 4 4 4-4", key: "1dohi6" }],
    [
      "path",
      {
        d: "M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4",
        key: "1ywtjm"
      }
    ]
  ]
};
__iconData.node;
var Import = createLucideIcon(__iconData);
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

// plugins/import-specs/src/ids.ts
var PLUGIN_ID = "import-specs";
var AHA_IMPORT_KEY = "ahaImport";

// specdriven-shim:react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/import-specs/src/ui/AhaImportDialog.tsx
var SCOPES = [
  { value: "requirements", label: "Requirements as scenarios", hint: "Each requirement becomes a proposed scenario" },
  { value: "description", label: "Description only" }
];
var SITE_KEY = "specdriven.ahaSite";
function lastSite(sites) {
  try {
    const kept = localStorage.getItem(SITE_KEY);
    if (kept && sites.some((s) => sameAhaBase(s.base, kept)))
      return kept;
  } catch {}
  return sites[0]?.base ?? "";
}
function importUrlProblem(url, base, sites) {
  if (!url.trim())
    return "Paste the url of the Aha! feature to import, or its reference number (APP-123).";
  const byUrl = parseAhaRecordUrl(url);
  const ref = byUrl ?? (base ? parseAhaRef(url, base) : null);
  if (!ref) {
    if (sites.length === 0)
      return "No Aha! API key on this device — add one in Settings → Import specs.";
    return "Not an Aha! feature url — open the feature in Aha! and copy the address, or type its reference number.";
  }
  if (ref.kind !== "feature")
    return `Only an Aha! feature can be imported for now; ${ref.ref} is an ${ref.kind}.`;
  if (!sites.some((s) => sameAhaBase(s.base, ref.base))) {
    return `No API key for ${ref.base} — add one in Settings → Import specs.`;
  }
  return null;
}
function AhaImportDialog({
  folder,
  sites,
  trapRef,
  onImported,
  onClose
}) {
  const [url, setUrl] = useState("");
  const [base, setBase] = useState(() => lastSite(sites));
  const [scope, setScope] = useState("requirements");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const problem = importUrlProblem(url, base, sites);
  const bareRef = url.trim() !== "" && parseAhaRecordUrl(url) === null;
  const chooseSite = (next) => {
    setBase(next);
    try {
      localStorage.setItem(SITE_KEY, next);
    } catch {}
  };
  const importNow = async () => {
    if (problem || busy)
      return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/aha/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), base, folder, scope })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? `Importing failed (HTTP ${res.status})`);
        return;
      }
      onImported(data);
    } catch {
      setError("Could not reach the server — is it running?");
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ jsx("div", {
    className: "dialog-backdrop",
    ...backdropDismiss(onClose),
    children: /* @__PURE__ */ jsx("div", {
      className: "dialog modal-dialog confluence-dialog aha-dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Import from Aha!",
      ref: trapRef,
      onClick: (e) => e.stopPropagation(),
      children: /* @__PURE__ */ jsxs("form", {
        className: "modal-form",
        onSubmit: (e) => {
          e.preventDefault();
          importNow();
        },
        children: [
          /* @__PURE__ */ jsx("h3", {
            children: "Import from Aha!"
          }),
          /* @__PURE__ */ jsxs("p", {
            children: [
              "The Aha! feature becomes a new feature ",
              folder ? /* @__PURE__ */ jsxs(Fragment2, {
                children: [
                  "in ",
                  /* @__PURE__ */ jsx("strong", {
                    children: folder
                  })
                ]
              }) : "at the top level",
              ": its name and description from Aha!, and a link back to the record."
            ]
          }),
          /* @__PURE__ */ jsxs("label", {
            children: [
              "Aha! feature url",
              /* @__PURE__ */ jsx("input", {
                "aria-label": "Aha! feature url",
                autoFocus: true,
                value: url,
                onChange: (e) => setUrl(e.target.value),
                placeholder: "https://acme.aha.io/features/APP-123"
              })
            ]
          }),
          bareRef && sites.length > 1 && /* @__PURE__ */ jsxs("label", {
            children: [
              "Aha! site",
              /* @__PURE__ */ jsx("select", {
                "aria-label": "Aha! site",
                value: base,
                onChange: (e) => chooseSite(e.target.value),
                children: sites.map((s) => /* @__PURE__ */ jsx("option", {
                  value: s.base,
                  children: s.base
                }, s.base))
              })
            ]
          }),
          url.trim() && problem && /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: problem
          }),
          /* @__PURE__ */ jsx(PromptChoices, {
            label: "Bring along",
            choices: SCOPES,
            value: scope,
            onChange: (v) => setScope(v === "description" ? "description" : "requirements")
          }),
          error && /* @__PURE__ */ jsx("p", {
            className: "error",
            children: error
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
                children: busy ? "Importing…" : "Import"
              })
            ]
          })
        ]
      })
    })
  });
}

// plugins/import-specs/src/ui/AhaToken.tsx
async function fetchAhaTokens() {
  try {
    const res = await fetch("/api/aha/tokens");
    if (!res.ok)
      return [];
    const data = await res.json();
    return data.tokens ?? [];
  } catch {
    return [];
  }
}
async function postAhaToken(base, token) {
  try {
    const res = await fetch("/api/aha/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base, token })
    });
    const data = await res.json();
    if (!res.ok || !data.base)
      return { error: data.error ?? "Aha! did not accept this API key" };
    return { site: { base: data.base, user: data.user ?? "" } };
  } catch {
    return { error: "Could not save the key — is the server running?" };
  }
}
async function deleteAhaToken(base) {
  try {
    const res = await fetch("/api/aha/tokens", {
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
function AhaTokens({ sites, onChange }) {
  const [base, setBase] = useState("");
  const [token, setToken] = useState("");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const cleanBase = normalizeAhaBase(base);
  const save = async () => {
    if (!token.trim() || !cleanBase)
      return;
    setBusy(true);
    setStatus(null);
    const result = await postAhaToken(cleanBase, token.trim());
    setBusy(false);
    if ("error" in result) {
      setStatus(result.error);
      return;
    }
    setToken("");
    setBase("");
    onChange([...sites.filter((s) => s.base.toLowerCase() !== result.site.base.toLowerCase()), result.site]);
  };
  const remove = async (site) => {
    const next = await deleteAhaToken(site.base);
    if (next === null)
      setStatus(`Could not remove the key for ${site.base}`);
    else
      onChange(next);
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "paste-token confluence-tokens aha-tokens",
    children: [
      sites.length > 0 && /* @__PURE__ */ jsx("ul", {
        className: "confluence-wikis aha-sites",
        children: sites.map((s) => /* @__PURE__ */ jsxs("li", {
          children: [
            /* @__PURE__ */ jsxs("span", {
              children: [
                /* @__PURE__ */ jsx("strong", {
                  children: s.base
                }),
                s.user && /* @__PURE__ */ jsxs("span", {
                  className: "hint",
                  children: [
                    " — as ",
                    s.user
                  ]
                })
              ]
            }),
            /* @__PURE__ */ jsx("button", {
              className: "link",
              onClick: () => void remove(s),
              "aria-label": `Remove the key for ${s.base}`,
              children: "Remove"
            })
          ]
        }, s.base))
      }),
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-hint",
        children: [
          sites.length > 0 ? "Add another Aha! site" : "Add an Aha! site",
          " — its url and an API key:"
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "auth-row",
        children: [
          /* @__PURE__ */ jsx("input", {
            "aria-label": "Aha! url",
            className: "paste-token-host",
            value: base,
            onChange: (e) => setBase(e.target.value),
            placeholder: "https://acme.aha.io"
          }),
          /* @__PURE__ */ jsx("input", {
            "aria-label": "Aha! API key",
            type: "password",
            autoComplete: "off",
            value: token,
            onChange: (e) => setToken(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter")
                save();
            },
            placeholder: "API key"
          }),
          /* @__PURE__ */ jsx("button", {
            className: "secondary",
            disabled: busy || !token.trim() || !cleanBase,
            onClick: () => void save(),
            children: busy ? "Checking…" : "Save key"
          })
        ]
      }),
      /* @__PURE__ */ jsx("span", {
        className: "hint",
        children: "Create the key in Aha! under your avatar → Settings → Personal → Developer → API keys. It is checked against the site and kept on this device only."
      }),
      status && /* @__PURE__ */ jsx("p", {
        className: "error",
        children: status
      })
    ]
  });
}

// plugins/import-specs/src/server/sources.ts
var MAX_JIRA_SOURCES = 5;
var MAX_WIKI_SOURCES = 5;
var MAX_SCENARIOS = 15;
function classifyWith(readers) {
  return (url) => {
    const trimmed = url.trim();
    const issue = readers.parseJiraIssueUrl(trimmed);
    if (issue)
      return { kind: "jira", url: trimmed, base: issue.base, key: issue.key };
    const page = readers.parseConfluencePageUrl(trimmed);
    if (page)
      return { kind: "wiki", url: trimmed, base: page.base, page };
    return null;
  };
}
// plugins/import-specs/src/ui/ImportDialog.tsx
var classifySource = classifyWith({ parseJiraIssueUrl, parseConfluencePageUrl });
async function fetchImportSites() {
  try {
    const res = await fetch("/api/import/sites");
    if (!res.ok)
      return {};
    return await res.json();
  } catch {
    return {};
  }
}
var IMPORT_USE = "import.propose";
function pageLabel(url) {
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop() ?? "";
    const words = decodeURIComponent(last.replace(/\+/g, " "));
    return /^\d+$/.test(words) || words.includes(".") || !words ? "Confluence page" : words;
  } catch {
    return "Confluence page";
  }
}
function sourceRow(url) {
  const ref = classifySource(url);
  if (!ref)
    return null;
  return { url: ref.url, kind: ref.kind, label: ref.kind === "jira" ? ref.key : pageLabel(ref.url) };
}
function sourceProblem(url, rows, jiraSites, wikis, mode = "both") {
  if (!url.trim())
    return null;
  const ref = classifySource(url);
  if (!ref) {
    return mode === "jira" ? "Not a Jira issue url — open the issue in the browser and copy the address." : mode === "wiki" ? "Not a Confluence page url — open the page in the browser and copy the address." : "Not a Jira issue or Confluence page url — open it in the browser and copy the address.";
  }
  if (mode === "jira" && ref.kind !== "jira")
    return "This import takes only Jira issues.";
  if (mode === "wiki" && ref.kind !== "wiki")
    return "This import takes only Confluence pages.";
  if (rows.some((r) => r.url.toLowerCase() === ref.url.toLowerCase()))
    return "That one is already in the list.";
  if (ref.kind === "jira") {
    if (rows.filter((r) => r.kind === "jira").length >= MAX_JIRA_SOURCES) {
      return `At most ${MAX_JIRA_SOURCES} Jira issues can be read at once.`;
    }
    if (!jiraSites.some((s) => sameJiraBase(s.base, ref.base))) {
      return `No Jira token for ${ref.base} — add one in Settings → Jira.`;
    }
    return null;
  }
  if (rows.filter((r) => r.kind === "wiki").length >= MAX_WIKI_SOURCES) {
    return `At most ${MAX_WIKI_SOURCES} Confluence pages can be read at once.`;
  }
  if (!wikis.some((w) => sameConfluenceBase(w.base, ref.base))) {
    return `No Confluence token for ${ref.base} — add one in Settings → Confluence.`;
  }
  return null;
}
function review(result, earlier) {
  const scenarios = result.scenarios.map((s) => ({ ...s, keep: true, open: false }));
  return {
    title: earlier?.title ?? result.title,
    scenarios: earlier ? [...earlier.scenarios, ...scenarios] : scenarios,
    more: result.more,
    agent: result.agent,
    sources: earlier?.sources ?? result.sources
  };
}
function ImportFromJiraWikiDialog({
  folder,
  mode = "both",
  jiraSites,
  wikis,
  agents,
  agentModels = {},
  trapRef,
  initialProposal,
  onCreated,
  onClose
}) {
  const { choices, chosen, offered, menu, model, sentModel, badModel, chooseAgent, chooseModel: setModel } = useAgentPick(IMPORT_USE, agents, agentModels);
  const [url, setUrl] = useState("");
  const [rows, setRows] = useState([]);
  const [proposal, setProposal] = useState(initialProposal ?? null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const problem = sourceProblem(url, rows, jiraSites, wikis, mode);
  const title = mode === "jira" ? "Import from Jira" : mode === "wiki" ? "Import from Confluence" : "Import from Jira/Wiki";
  const fieldLabel = mode === "jira" ? "Jira issue url" : mode === "wiki" ? "Confluence page url" : "Jira issue or Confluence page url";
  const urlPlaceholder = mode === "wiki" ? "https://wiki.acme.com/spaces/ABC/pages/99999/Page" : "https://jira.acme.com/browse/ABC-123";
  const sourcesWord = mode === "jira" ? "The issues are" : mode === "wiki" ? "The pages are" : "The issues and pages are";
  const add = () => {
    const row = sourceRow(url);
    if (!row || problem)
      return;
    setRows((prev) => [...prev, row]);
    setUrl("");
    setError(null);
  };
  const propose = async (earlier) => {
    if (busy)
      return;
    setBusy(earlier ? "more" : "analyze");
    setError(null);
    try {
      const res = await fetch("/api/import/propose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sources: rows.map((r) => r.url),
          ...mode !== "both" ? { only: mode } : {},
          ...chosen ? { agent: chosen.id } : {},
          ...sentModel ? { model: sentModel } : {},
          ...earlier ? { exclude: earlier.scenarios.map((s) => s.name) } : {}
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? `Reading the sources failed (HTTP ${res.status})`);
        return;
      }
      setProposal(review(data, earlier));
    } catch {
      setError("Could not reach the server — is it running?");
    } finally {
      setBusy(null);
    }
  };
  const create = async () => {
    if (!proposal || busy)
      return;
    const kept = proposal.scenarios.filter((s) => s.keep);
    if (!proposal.title.trim() || kept.length === 0)
      return;
    setBusy("create");
    setError(null);
    try {
      const res = await fetch("/api/import/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder,
          title: proposal.title.trim(),
          scenarios: kept.map(({ name, body, sources }) => ({ name, body, sources })),
          sources: proposal.sources
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? `Creating the feature failed (HTTP ${res.status})`);
        return;
      }
      onCreated(data);
    } catch {
      setError("Could not reach the server — is it running?");
    } finally {
      setBusy(null);
    }
  };
  const update = (i, patch) => setProposal((p) => p ? { ...p, scenarios: p.scenarios.map((s, j) => j === i ? { ...s, ...patch } : s) } : p);
  const where = folder ? /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      "in ",
      /* @__PURE__ */ jsx("strong", {
        children: folder
      })
    ]
  }) : "at the top level";
  const kept = proposal?.scenarios.filter((s) => s.keep).length ?? 0;
  return /* @__PURE__ */ jsx("div", {
    className: "dialog-backdrop",
    ...backdropDismiss(onClose),
    children: /* @__PURE__ */ jsx("div", {
      className: "dialog modal-dialog confluence-dialog import-dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": title,
      ref: trapRef,
      onClick: (e) => e.stopPropagation(),
      children: proposal === null ? /* @__PURE__ */ jsxs("form", {
        className: "modal-form",
        onSubmit: (e) => {
          e.preventDefault();
          if (url.trim())
            add();
          else
            propose();
        },
        children: [
          /* @__PURE__ */ jsx("h3", {
            children: title
          }),
          /* @__PURE__ */ jsxs("p", {
            children: [
              sourcesWord,
              " read with this device's tokens, and an agent proposes a feature ",
              where,
              ": a title and up to ",
              MAX_SCENARIOS,
              " scenarios, which you review before anything is written."
            ]
          }),
          rows.length > 0 && /* @__PURE__ */ jsx("ul", {
            className: "import-sources",
            "aria-label": "Sources",
            children: rows.map((r) => /* @__PURE__ */ jsxs("li", {
              children: [
                /* @__PURE__ */ jsx("span", {
                  className: `import-kind import-kind-${r.kind}`,
                  children: r.kind === "jira" ? "Jira" : "Confluence"
                }),
                /* @__PURE__ */ jsx("span", {
                  className: "import-source-label",
                  title: r.url,
                  children: r.label
                }),
                /* @__PURE__ */ jsx("button", {
                  type: "button",
                  className: "link",
                  "aria-label": `Remove ${r.label}`,
                  onClick: () => setRows((prev) => prev.filter((x) => x.url !== r.url)),
                  children: "Remove"
                })
              ]
            }, r.url))
          }),
          /* @__PURE__ */ jsxs("label", {
            children: [
              fieldLabel,
              /* @__PURE__ */ jsxs("div", {
                className: "import-add",
                children: [
                  /* @__PURE__ */ jsx("input", {
                    "aria-label": fieldLabel,
                    autoFocus: true,
                    value: url,
                    onChange: (e) => setUrl(e.target.value),
                    placeholder: urlPlaceholder
                  }),
                  /* @__PURE__ */ jsx("button", {
                    type: "button",
                    className: "btn btn-secondary",
                    disabled: !url.trim() || problem !== null,
                    onClick: add,
                    children: "Add"
                  })
                ]
              })
            ]
          }),
          problem && /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: problem
          }),
          choices.length > 1 ? /* @__PURE__ */ jsxs("label", {
            children: [
              "Analyze with",
              /* @__PURE__ */ jsx("select", {
                "aria-label": "Analyze with",
                value: chosen?.id ?? "",
                onChange: (e) => chooseAgent(e.target.value),
                children: choices.map((a) => /* @__PURE__ */ jsx("option", {
                  value: a.id,
                  children: a.label
                }, a.id))
              })
            ]
          }) : chosen ? /* @__PURE__ */ jsxs("p", {
            className: "hint",
            children: [
              "Analyzed by ",
              chosen.label,
              "."
            ]
          }) : /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: "No agent can read the sources — install the Claude or Codex agent plugin."
          }),
          chosen && /* @__PURE__ */ jsxs("label", {
            children: [
              "Model",
              /* @__PURE__ */ jsx(ModelSelect, {
                ariaLabel: "Model",
                models: menu,
                value: model,
                fallback: offered?.model ?? null,
                onChange: setModel
              })
            ]
          }),
          badModel ? /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: badModel
          }) : chosen && menu.length === 0 && /* @__PURE__ */ jsxs("p", {
            className: "hint",
            children: [
              chosen.label,
              " lists no models — set up its sign-in, or list some, in Settings → ",
              chosen.label,
              "."
            ]
          }),
          error && /* @__PURE__ */ jsx("p", {
            className: "error",
            children: error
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
                type: "button",
                className: "btn btn-primary",
                disabled: busy !== null || rows.length === 0 || !chosen || badModel !== null,
                onClick: () => void propose(),
                children: busy === "analyze" ? `Reading ${rows.length} source${rows.length === 1 ? "" : "s"} and asking ${chosen?.label ?? "the agent"}…` : "Analyze"
              })
            ]
          })
        ]
      }) : /* @__PURE__ */ jsxs("form", {
        className: "modal-form",
        onSubmit: (e) => {
          e.preventDefault();
          create();
        },
        children: [
          /* @__PURE__ */ jsx("h3", {
            children: "Review the proposed feature"
          }),
          /* @__PURE__ */ jsxs("p", {
            children: [
              proposal.agent,
              " proposed ",
              proposal.scenarios.length,
              " scenario",
              proposal.scenarios.length === 1 ? "" : "s",
              " ",
              "from ",
              proposal.sources.length,
              " source",
              proposal.sources.length === 1 ? "" : "s",
              ". Keep what fits, rename what needs it; the feature is created ",
              where,
              " with the kept scenarios as proposed."
            ]
          }),
          /* @__PURE__ */ jsxs("label", {
            children: [
              "Feature title",
              /* @__PURE__ */ jsx("input", {
                "aria-label": "Feature title",
                value: proposal.title,
                onChange: (e) => setProposal((p) => p ? { ...p, title: e.target.value } : p)
              })
            ]
          }),
          /* @__PURE__ */ jsx("ul", {
            className: "import-scenarios",
            "aria-label": "Proposed scenarios",
            children: proposal.scenarios.map((s, i) => /* @__PURE__ */ jsxs("li", {
              className: s.keep ? "" : "dropped",
              children: [
                /* @__PURE__ */ jsxs("div", {
                  className: "import-scenario-row",
                  children: [
                    /* @__PURE__ */ jsx("input", {
                      type: "checkbox",
                      "aria-label": `Keep ${s.name}`,
                      checked: s.keep,
                      onChange: (e) => update(i, { keep: e.target.checked })
                    }),
                    /* @__PURE__ */ jsx("input", {
                      "aria-label": `Scenario ${i + 1} name`,
                      className: "import-scenario-name",
                      value: s.name,
                      onChange: (e) => update(i, { name: e.target.value })
                    }),
                    /* @__PURE__ */ jsx("button", {
                      type: "button",
                      className: "link",
                      "aria-expanded": s.open,
                      onClick: () => update(i, { open: !s.open }),
                      children: s.open ? "Hide" : "Show"
                    })
                  ]
                }),
                s.open && /* @__PURE__ */ jsx("pre", {
                  className: "import-scenario-body",
                  children: s.body
                })
              ]
            }, `${i}-${s.name}`))
          }),
          proposal.more.length > 0 && /* @__PURE__ */ jsxs("p", {
            className: "import-more",
            children: [
              "The sources describe ",
              proposal.more.length,
              " more scenario",
              proposal.more.length === 1 ? "" : "s",
              ":",
              " ",
              proposal.more.join(", "),
              ".",
              " ",
              /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "link",
                disabled: busy !== null,
                onClick: () => void propose(proposal),
                children: busy === "more" ? "Asking for the rest…" : "Continue"
              })
            ]
          }),
          error && /* @__PURE__ */ jsx("p", {
            className: "error",
            children: error
          }),
          /* @__PURE__ */ jsxs("div", {
            className: "dialog-actions",
            children: [
              /* @__PURE__ */ jsx("button", {
                type: "button",
                className: "btn btn-secondary",
                onClick: () => setProposal(null),
                disabled: busy !== null,
                children: "Back"
              }),
              /* @__PURE__ */ jsx("button", {
                type: "submit",
                className: "btn btn-primary",
                disabled: busy !== null || kept === 0 || !proposal.title.trim(),
                children: busy === "create" ? "Creating…" : `Create feature with ${kept} scenario${kept === 1 ? "" : "s"}`
              })
            ]
          })
        ]
      })
    })
  });
}

// plugins/import-specs/src/ui/store.ts
var EMPTY = { open: null, kinds: [], aha: false, specs: false, agents: [], agentModels: {} };
var state = EMPTY;
var listeners = new Set;
function set(patch) {
  state = { ...state, ...patch };
  for (const l of listeners)
    l();
}
function section(payload) {
  const all = payload.pluginSettings;
  const own = all && typeof all === "object" ? all[PLUGIN_ID] : null;
  return own && typeof own === "object" ? own : {};
}
function ahaImportIn(payload) {
  return section(payload)[AHA_IMPORT_KEY] === true;
}
function specsOnIn(payload) {
  if (!Array.isArray(payload.plugins))
    return true;
  const row = payload.plugins.find((p) => !!p && typeof p === "object" && p.id === "specs");
  return row?.active === true;
}
var importStore = {
  state: () => state,
  subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  apply(payload) {
    set({
      kinds: Array.isArray(payload.importKinds) ? payload.importKinds.filter((k) => typeof k === "string") : [],
      aha: ahaImportIn(payload),
      specs: specsOnIn(payload),
      agents: agentsFromState(payload),
      agentModels: agentModelsOf(payload)
    });
  },
  open(kind, folder) {
    set({ open: { kind, folder } });
  },
  close() {
    if (state.open !== null)
      set({ open: null });
  },
  reset() {
    set(EMPTY);
  }
};

// plugins/import-specs/src/ui/ImportDialogs.tsx
function importMode(kinds) {
  const jira = kinds.includes("jira");
  const wiki = kinds.includes("wiki");
  return jira && wiki ? "both" : jira ? "jira" : "wiki";
}
function ImportDialogs({ featureCreated, refreshSettings }) {
  const { open, kinds, agents, agentModels } = useSyncExternalStore(importStore.subscribe, importStore.state, importStore.state);
  const close = importStore.close;
  const shown = open !== null;
  useAppDialog(shown, close);
  const trapRef = useFocusTrap(shown);
  const [sites, setSites] = useState({});
  const [ahaSites, setAhaSites] = useState([]);
  useEffect(() => {
    if (!open)
      return;
    let live = true;
    if (open.kind === "import") {
      fetchImportSites().then((next) => {
        if (live)
          setSites(next);
      });
    } else {
      fetchAhaTokens().then((next) => {
        if (live)
          setAhaSites(next);
      });
    }
    return () => {
      live = false;
    };
  }, [open]);
  if (open?.kind === "import") {
    return /* @__PURE__ */ jsx(ImportFromJiraWikiDialog, {
      folder: open.folder,
      mode: importMode(kinds),
      jiraSites: sites.jira ?? [],
      wikis: sites.wiki ?? [],
      agents,
      agentModels,
      trapRef,
      onClose: close,
      onCreated: (data) => {
        close();
        featureCreated(data.fileName, open.folder);
        toast.success(`Imported “${data.title}” with ${data.scenarios} scenario${data.scenarios === 1 ? "" : "s"}`);
      }
    });
  }
  if (open?.kind === "aha") {
    return /* @__PURE__ */ jsx(AhaImportDialog, {
      folder: open.folder,
      sites: ahaSites,
      trapRef,
      onClose: close,
      onImported: (data) => {
        close();
        if (data.ahaLinks)
          refreshSettings();
        featureCreated(data.fileName, open.folder);
        const link = { label: "Open in Aha!", run: () => window.open(data.url, "_blank", "noreferrer") };
        const what = data.scenarios > 0 ? ` with ${data.scenarios} scenario${data.scenarios === 1 ? "" : "s"}` : "";
        toast.success(`Imported “${data.title}” from Aha!${what}`, { action: link });
        if (data.warning)
          toast.error(data.warning);
      }
    }, ahaSites.map((s) => s.base).join(" "));
  }
  return null;
}

// plugins/import-specs/src/ui/ImportSettings.tsx
function ImportSettings({ settings, patchSettings }) {
  const saved = ahaImportIn(settings);
  const [on, setOn] = useState(saved);
  useEffect(() => setOn(saved), [saved]);
  const [sites, setSites] = useState([]);
  useEffect(() => {
    if (!on)
      return;
    let live = true;
    fetchAhaTokens().then((next) => {
      if (live)
        setSites(next);
    });
    return () => {
      live = false;
    };
  }, [on]);
  const toggle = async (next) => {
    setOn(next);
    if (!await patchSettings({ pluginSettings: { [PLUGIN_ID]: { [AHA_IMPORT_KEY]: next } } })) {
      setOn(!next);
    }
  };
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsxs("label", {
        className: "settings-row",
        children: [
          /* @__PURE__ */ jsxs("span", {
            className: "settings-row-label",
            children: [
              "Import features from Aha!",
              /* @__PURE__ */ jsx("span", {
                className: "settings-row-hint",
                children: on ? `With a key for the site, "Import from Aha!…" turns an Aha! feature into a feature here: its name and description, its requirements as scenarios, each linking its Aha! record. Importing switches Aha! links on.` : "Import from Aha! is off: nothing in the app offers it. Keys already saved are kept."
              })
            ]
          }),
          /* @__PURE__ */ jsxs("span", {
            className: "switch",
            children: [
              /* @__PURE__ */ jsx("input", {
                type: "checkbox",
                role: "switch",
                "aria-label": "Import features from Aha!",
                checked: on,
                onChange: (e) => void toggle(e.target.checked)
              }),
              /* @__PURE__ */ jsx("span", {
                className: "switch-track",
                "aria-hidden": "true"
              })
            ]
          })
        ]
      }),
      on && /* @__PURE__ */ jsx("div", {
        className: "settings-row",
        children: /* @__PURE__ */ jsxs("span", {
          className: "settings-row-label",
          children: [
            "Aha! API keys",
            /* @__PURE__ */ jsx(AhaTokens, {
              sites,
              onChange: setSites
            })
          ]
        })
      })
    ]
  });
}

// plugins/import-specs/src/ui/styles.ts
var IMPORT_CSS = `
.import-dialog .import-sources {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.import-dialog .import-sources li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
  min-width: 0;
}

.import-dialog .import-source-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.import-dialog .import-kind {
  flex: none;
  font-size: 0.6875rem;
  font-weight: 500;
  padding: 0.05rem 0.4rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  color: var(--text-2);
}

.import-dialog .import-add {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.import-dialog .import-add input {
  flex: 1 1 auto;
  min-width: 0;
}

.import-dialog .import-scenarios {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-height: min(40vh, 22rem);
  overflow-y: auto;
}

.import-dialog .import-scenarios li.dropped .import-scenario-name {
  color: var(--text-2);
  text-decoration: line-through;
}

.import-dialog .import-scenario-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.import-dialog .import-scenario-row input[type="checkbox"] {
  flex: none;
  margin: 0;
}

.import-dialog .import-scenario-name {
  flex: 1 1 auto;
  min-width: 0;
}

.import-dialog .import-scenario-body {
  margin: 0.25rem 0 0.5rem 1.75rem;
  padding: 0.5rem 0.75rem;
  font: inherit;
  font-size: 0.8125rem;
  white-space: pre-wrap;
  background: var(--surface-2);
  border-radius: var(--radius-sm);
}

.import-dialog .import-more {
  font-size: 0.8125rem;
  color: var(--text-2);
}
`;

// plugins/import-specs/src/client.tsx
var canImport = () => importStore.state().kinds.some((k) => k === "jira" || k === "wiki");
var canImportAha = () => importStore.state().aha;
var specsOn = () => importStore.state().specs;
var plugin = {
  name: PLUGIN_ID,
  inject: ["folderActions", "featureDialogs", "commands", "settings"],
  apply(ctx, config) {
    const live = config?.demo !== true;
    importStore.apply(config?.settings ?? {});
    ctx.on("settings/changed", (state) => importStore.apply(state));
    ctx.effect(() => () => importStore.reset());
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = PLUGIN_ID;
        style.textContent = IMPORT_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    const offered = (ctx) => live && !ctx.demo && !ctx.hosted;
    ctx.effect(() => ctx.need("folderActions").add({
      id: PLUGIN_ID,
      label: "Import here…",
      icon: /* @__PURE__ */ jsx(Import, {
        size: 13
      }),
      order: 50,
      when: (folder) => offered(folder) && canImport(),
      run: ({ path }) => importStore.open("import", path)
    }));
    ctx.effect(() => ctx.need("folderActions").add({
      id: "import-aha",
      label: "Import from Aha! here…",
      icon: /* @__PURE__ */ jsx(Import, {
        size: 13
      }),
      order: 51,
      when: (folder) => offered(folder) && canImportAha(),
      run: ({ path }) => importStore.open("aha", path)
    }));
    ctx.effect(() => ctx.need("commands").add({
      id: PLUGIN_ID,
      label: "Import…",
      keys: [],
      group: "Create",
      icon: /* @__PURE__ */ jsx(Import, {
        size: 14
      }),
      order: 50,
      when: () => live && specsOn() && canImport(),
      run: (app) => importStore.open("import", app.selectedFolder())
    }));
    ctx.effect(() => ctx.need("commands").add({
      id: "import-aha",
      label: "Import from Aha!…",
      keys: [],
      group: "Create",
      icon: /* @__PURE__ */ jsx(Import, {
        size: 14
      }),
      order: 51,
      when: () => live && specsOn() && canImportAha(),
      run: (app) => importStore.open("aha", app.selectedFolder())
    }));
    ctx.effect(() => ctx.need("featureDialogs").add({ id: PLUGIN_ID, order: 50, Component: ImportDialogs }));
    ctx.effect(() => ctx.need("settings").add({
      id: PLUGIN_ID,
      title: "Import specs",
      hint: "Features made from what a team already wrote. Jira issues and Confluence pages are read by those plugins, with a token for the site, and a model proposes the scenarios; an Aha! feature comes in with its requirements as scenarios.",
      order: CORE_SETTINGS_ORDER.links + 50,
      when: ({ demo, hosted }) => !demo && !hosted,
      Component: ImportSettings
    }));
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=5D9821A18BB41B1364756E2164756E21
//# sourceMappingURL=client.js.map
