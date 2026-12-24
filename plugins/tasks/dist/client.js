// specdriven-shim:app/@specdriven/client
var m = globalThis.__specdriven?.modules?.["@specdriven/client"];
if (!m)
  throw new Error("SpecDriven did not publish @specdriven/client for plugins");
var client_default = m.default ?? m;
var AiPicker = m.AiPicker;
var Breadcrumbs = m.Breadcrumbs;
var CONFLUENCE_PUBLISH_SCOPES = m.CONFLUENCE_PUBLISH_SCOPES;
var CORE_SETTINGS_ORDER = m.CORE_SETTINGS_ORDER;
var ConfluenceConflictNotice = m.ConfluenceConflictNotice;
var FailureLine = m.FailureLine;
var MAX_PAUSE_SECONDS = m.MAX_PAUSE_SECONDS;
var MarkdownEditor = m.MarkdownEditor;
var Menu = m.Menu;
var ModelSelect = m.ModelSelect;
var PageSkeleton = m.PageSkeleton;
var Popover = m.Popover;
var ProgressRing = m.ProgressRing;
var PromptChoices = m.PromptChoices;
var SPECS_FOLDER = m.SPECS_FOLDER;
var SaveIndicator = m.SaveIndicator;
var SectionAction = m.SectionAction;
var SidebarRow = m.SidebarRow;
var SidebarSection = m.SidebarSection;
var StatusIcon = m.StatusIcon;
var Tooltip = m.Tooltip;
var agentModelsOf = m.agentModelsOf;
var agentsFromState = m.agentsFromState;
var aiStore = m.aiStore;
var backdropDismiss = m.backdropDismiss;
var cleanLine = m.cleanLine;
var cleanText = m.cleanText;
var confluenceParentUrlProblem = m.confluenceParentUrlProblem;
var createPromiseQueue = m.createPromiseQueue;
var dispositionFileName = m.dispositionFileName;
var externalLinkLabel = m.externalLinkLabel;
var featurePath = m.featurePath;
var featurePluginRecord = m.featurePluginRecord;
var fetchConfluenceTokens = m.fetchConfluenceTokens;
var formatEstimate = m.formatEstimate;
var formatExternalLink = m.formatExternalLink;
var formatWhen = m.formatWhen;
var isExternalLink = m.isExternalLink;
var isTypingTarget = m.isTypingTarget;
var linkOfProgram = m.linkOfProgram;
var listKeyDown = m.listKeyDown;
var markText = m.markText;
var modelProblem = m.modelProblem;
var normalizeAhaBase = m.normalizeAhaBase;
var normalizeConfluenceBase = m.normalizeConfluenceBase;
var normalizeJiraBase = m.normalizeJiraBase;
var oneShotAgents = m.oneShotAgents;
var pageFolderClient = m.pageFolderClient;
var parseAhaRecordUrl = m.parseAhaRecordUrl;
var parseAhaRef = m.parseAhaRef;
var parseConfluencePageUrl = m.parseConfluencePageUrl;
var parseEstimate = m.parseEstimate;
var parseFolderPage = m.parseFolderPage;
var parseJiraIssueUrl = m.parseJiraIssueUrl;
var pauseSecondsFromDraft = m.pauseSecondsFromDraft;
var postConfluencePublish = m.postConfluencePublish;
var pushHint = m.pushHint;
var sameAhaBase = m.sameAhaBase;
var sameConfluenceBase = m.sameConfluenceBase;
var sameJiraBase = m.sameJiraBase;
var saveBlob = m.saveBlob;
var scenarioPath = m.scenarioPath;
var serializeFolderPage = m.serializeFolderPage;
var shareUrl = m.shareUrl;
var slugify = m.slugify;
var toast = m.toast;
var useAgentPick = m.useAgentPick;
var useAi = m.useAi;
var useAppDialog = m.useAppDialog;
var useFocusTrap = m.useFocusTrap;
var useModalPrompts = m.useModalPrompts;
var useRepoReadOnly = m.useRepoReadOnly;
var useRevealActive = m.useRevealActive;
var useSpellCheck = m.useSpellCheck;
var useSyncProblem = m.useSyncProblem;
var whenText = m.whenText;
var withLinkOfProgram = m.withLinkOfProgram;

// plugins/tasks/src/ids.ts
var PLUGIN_ID = "tasks";
var CALENDAR_KEY = "googleCalendar";
var SETTINGS_ROUTE = "/api/tasks-settings";
// specdriven-shim:app/react
var m2 = globalThis.__specdriven?.modules?.["react"];
if (!m2)
  throw new Error("SpecDriven did not publish react for plugins");
var react_default = m2.default ?? m2;
var Activity = m2.Activity;
var Children = m2.Children;
var Component = m2.Component;
var Fragment = m2.Fragment;
var Profiler = m2.Profiler;
var PureComponent = m2.PureComponent;
var StrictMode = m2.StrictMode;
var Suspense = m2.Suspense;
var ViewTransition = m2.ViewTransition;
var act = m2.act;
var addTransitionType = m2.addTransitionType;
var cache = m2.cache;
var cacheSignal = m2.cacheSignal;
var captureOwnerStack = m2.captureOwnerStack;
var cloneElement = m2.cloneElement;
var createContext = m2.createContext;
var createElement = m2.createElement;
var createRef = m2.createRef;
var forwardRef = m2.forwardRef;
var isValidElement = m2.isValidElement;
var lazy = m2.lazy;
var memo = m2.memo;
var startTransition = m2.startTransition;
var unstable_useCacheRefresh = m2.unstable_useCacheRefresh;
var use = m2.use;
var useActionState = m2.useActionState;
var useCallback = m2.useCallback;
var useContext = m2.useContext;
var useDebugValue = m2.useDebugValue;
var useDeferredValue = m2.useDeferredValue;
var useEffect = m2.useEffect;
var useEffectEvent = m2.useEffectEvent;
var useId = m2.useId;
var useImperativeHandle = m2.useImperativeHandle;
var useInsertionEffect = m2.useInsertionEffect;
var useLayoutEffect = m2.useLayoutEffect;
var useMemo = m2.useMemo;
var useOptimistic = m2.useOptimistic;
var useReducer = m2.useReducer;
var useRef = m2.useRef;
var useState = m2.useState;
var useSyncExternalStore = m2.useSyncExternalStore;
var useTransition = m2.useTransition;
var version = m2.version;

// plugins/tasks/node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (value) => {
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
    return value;
  return (value.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join("-").toLowerCase();
};

// plugins/tasks/node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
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

// plugins/tasks/node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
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

// plugins/tasks/node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// plugins/tasks/node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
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

// plugins/tasks/node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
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

// plugins/tasks/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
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

// plugins/tasks/node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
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

// plugins/tasks/node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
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

// plugins/tasks/node_modules/lucide-react/dist/esm/context.mjs
"use client";
var LucideContext = createContext({});
var useLucideContext = () => useContext(LucideContext);

// plugins/tasks/node_modules/lucide-react/dist/esm/Icon.mjs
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

// plugins/tasks/node_modules/lucide-react/dist/esm/createLucideIcon.mjs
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

// plugins/tasks/node_modules/lucide-react/dist/esm/icons/calendar-plus.mjs
var __iconData = {
  name: "calendar-plus",
  size: 24,
  node: [
    ["path", { d: "M16 18h6", key: "987eiv" }],
    ["path", { d: "M16 2v3", key: "otl347" }],
    ["path", { d: "M19 15v6", key: "10aioa" }],
    ["path", { d: "M21 11.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.3", key: "19px6g" }],
    ["path", { d: "M3 9h18", key: "1pudct" }],
    ["path", { d: "M8 2v3", key: "1ioesn" }]
  ]
};
__iconData.node;
var CalendarPlus = createLucideIcon(__iconData);
// plugins/tasks/node_modules/lucide-react/dist/esm/icons/list-todo.mjs
var __iconData2 = {
  name: "list-todo",
  size: 24,
  node: [
    ["path", { d: "M13 5h8", key: "a7qcls" }],
    ["path", { d: "M13 12h8", key: "h98zly" }],
    ["path", { d: "M13 19h8", key: "c3s6r1" }],
    ["path", { d: "m3 17 2 2 4-4", key: "1jhpwq" }],
    ["rect", { x: "3", y: "4", width: "6", height: "6", rx: "1", key: "cif1o7" }]
  ]
};
__iconData2.node;
var ListTodo = createLucideIcon(__iconData2);
// plugins/tasks/src/tab.ts
var TASKS_TAB = {
  folder: PLUGIN_ID,
  title: "Tasks",
  noun: "task",
  placeholder: "Ship v2",
  empty: "No tasks yet",
  done: true,
  ordered: true,
  projects: true,
  icon: ListTodo,
  shortcut: "g t",
  order: 20
};

// plugins/tasks/src/ui/calendar.ts
var ESTIMATE_PRESETS = [15, 30, 60, 120, 240, 480];
function nextQuarterHour(now) {
  const next = new Date(now.getTime());
  next.setSeconds(0, 0);
  const over = next.getMinutes() % 15;
  if (over !== 0 || now.getSeconds() !== 0) {
    next.setMinutes(next.getMinutes() - over + 15);
  }
  return next;
}
function utcStamp(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}
function calendarDates(start, minutes) {
  const end = new Date(start.getTime() + minutes * 60000);
  return `${utcStamp(start)}/${utcStamp(end)}`;
}
function googleCalendarUrl(event) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: calendarDates(event.start, event.minutes),
    details: event.details
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
function localInputValue(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` + `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function fromLocalInput(value) {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m)
    return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

// specdriven-shim:app/react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/tasks/src/ui/AddToCalendarForm.tsx
var HINTS = {
  loading: "Asking Claude how long this will take…",
  claude: "Suggested by Claude — change it if you know better.",
  stored: "The estimate on the task; change it if things have moved on.",
  manual: "How long will this take? Pick one, or type an estimate like 1h 30m."
};
function AddToCalendarForm({
  estimateText,
  onEstimateChange,
  startLocal,
  onStartChange,
  proposal,
  url,
  onSubmit,
  onCancel
}) {
  const minutes = parseEstimate(estimateText);
  const invalid = estimateText.trim() !== "" && minutes === null;
  return /* @__PURE__ */ jsxs("form", {
    className: "calendar-form",
    onSubmit: (e) => {
      e.preventDefault();
      if (!url)
        return;
      window.open(url, "_blank", "noopener");
      onSubmit();
    },
    children: [
      /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: HINTS[proposal]
      }),
      /* @__PURE__ */ jsxs("label", {
        className: "calendar-field",
        children: [
          /* @__PURE__ */ jsx("span", {
            children: "Estimate"
          }),
          /* @__PURE__ */ jsx("input", {
            type: "text",
            "aria-label": "Estimate",
            value: estimateText,
            placeholder: "1h 30m",
            disabled: proposal === "loading",
            "aria-invalid": invalid || undefined,
            onChange: (e) => onEstimateChange(e.target.value),
            autoFocus: true
          })
        ]
      }),
      proposal !== "loading" && /* @__PURE__ */ jsx("div", {
        className: "calendar-presets",
        role: "group",
        "aria-label": "Estimate presets",
        children: ESTIMATE_PRESETS.map((preset) => /* @__PURE__ */ jsx("button", {
          type: "button",
          className: `chip${minutes === preset ? "" : " muted"}`,
          "aria-pressed": minutes === preset,
          onClick: () => onEstimateChange(formatEstimate(preset)),
          children: formatEstimate(preset)
        }, preset))
      }),
      invalid && /* @__PURE__ */ jsx("p", {
        className: "hint error",
        children: "Write an estimate like 30m, 2h or 1h 30m."
      }),
      /* @__PURE__ */ jsxs("label", {
        className: "calendar-field",
        children: [
          /* @__PURE__ */ jsx("span", {
            children: "Start"
          }),
          /* @__PURE__ */ jsx("input", {
            type: "datetime-local",
            "aria-label": "Start",
            value: startLocal,
            onChange: (e) => onStartChange(e.target.value)
          })
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "dialog-actions",
        children: [
          /* @__PURE__ */ jsx("button", {
            type: "button",
            className: "btn btn-secondary",
            onClick: onCancel,
            children: "Cancel"
          }),
          url ? /* @__PURE__ */ jsx("a", {
            className: "button-link",
            href: url,
            target: "_blank",
            rel: "noopener noreferrer",
            onClick: onSubmit,
            children: "Add to Google Calendar"
          }) : /* @__PURE__ */ jsx("a", {
            className: "button-link",
            "aria-disabled": "true",
            role: "link",
            children: "Add to Google Calendar"
          })
        ]
      })
    ]
  });
}

// plugins/tasks/src/ui/calendarSwitch.ts
var on = false;
var changes = 0;
var listeners = new Set;
function set(next) {
  if (next === on)
    return;
  on = next;
  for (const l of [...listeners])
    l();
}
var calendarSwitch = {
  subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: () => on,
  async load() {
    const at = changes;
    const res = await fetch(SETTINGS_ROUTE).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    if (data && at === changes)
      set(data[CALENDAR_KEY] === true);
  },
  async save(next) {
    changes += 1;
    const was = on;
    set(next);
    let refusal = null;
    try {
      const res = await fetch(SETTINGS_ROUTE, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [CALENDAR_KEY]: next })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        refusal = data.error ?? "Could not save the setting";
      }
    } catch {
      refusal = "Could not save the setting — is the server running?";
    }
    if (refusal !== null)
      set(was);
    return refusal;
  },
  reset() {
    changes += 1;
    set(false);
  }
};
var useCalendarSwitch = () => useSyncExternalStore(calendarSwitch.subscribe, calendarSwitch.get, calendarSwitch.get);

// plugins/tasks/src/ui/CalendarChip.tsx
var EXCERPT_MAX = 300;
async function proposedEstimate(fileName, signal) {
  const res = await fetch(`/api/tasks/${encodeURIComponent(fileName)}/estimate`, { method: "POST", signal });
  const data = await res.json().catch(() => ({}));
  if (res.ok && typeof data.minutes === "number")
    return data.minutes;
  if (res.status === 503 || res.status === 403)
    return null;
  return data.error ?? null;
}
function CalendarChip({ page, text, link, save }) {
  const on = useCalendarSwitch();
  const [open, setOpen] = useState(false);
  const [estimateText, setEstimateText] = useState("");
  const [proposal, setProposal] = useState("manual");
  const [startLocal, setStartLocal] = useState("");
  const asking = useRef(null);
  const close = () => {
    asking.current?.abort();
    asking.current = null;
    setOpen(false);
  };
  useEffect(() => {
    if (!on)
      close();
  }, [on]);
  useEffect(() => () => asking.current?.abort(), []);
  const show = () => {
    asking.current?.abort();
    setStartLocal(localInputValue(nextQuarterHour(new Date)));
    setOpen(true);
    if (page.estimate) {
      setEstimateText(formatEstimate(page.estimate));
      setProposal("stored");
      return;
    }
    setEstimateText("");
    setProposal("loading");
    const abort = new AbortController;
    asking.current = abort;
    proposedEstimate(page.fileName, abort.signal).catch((e) => `Could not ask for an estimate: ${e.message}`).then((answer) => {
      if (abort.signal.aborted)
        return;
      if (typeof answer === "number") {
        setEstimateText(formatEstimate(answer));
        setProposal("claude");
        return;
      }
      if (answer)
        toast.error(answer);
      setProposal("manual");
    });
  };
  const keepEstimate = async (minutes) => {
    if ((page.estimate ?? 0) === minutes)
      return;
    const next = serializeFolderPage({ ...parseFolderPage(text), estimate: minutes });
    if (await save(next, "estimate"))
      toast.success(`Estimated at ${formatEstimate(minutes)} — saved locally.`);
  };
  const submit = () => {
    const minutes = parseEstimate(estimateText);
    if (minutes !== null)
      keepEstimate(minutes);
    close();
  };
  const eventUrl = () => {
    const minutes = parseEstimate(estimateText);
    const start = fromLocalInput(startLocal);
    if (minutes === null || start === null)
      return null;
    const shared = shareUrl(link);
    const body = parseFolderPage(text).body.trim();
    const excerpt = body.length > EXCERPT_MAX ? `${body.slice(0, EXCERPT_MAX)}…` : body;
    return googleCalendarUrl({
      title: page.name,
      start,
      minutes,
      details: excerpt ? `${excerpt}

${shared}` : shared
    });
  };
  if (!on)
    return null;
  return /* @__PURE__ */ jsxs("span", {
    className: "chip-anchor calendar-anchor",
    children: [
      /* @__PURE__ */ jsxs("button", {
        type: "button",
        className: `chip page-estimate${page.estimate ? " has-estimate" : " muted"}`,
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        onClick: () => open ? close() : show(),
        children: [
          /* @__PURE__ */ jsx(CalendarPlus, {
            size: 14,
            "aria-hidden": "true"
          }),
          page.estimate ? formatEstimate(page.estimate) : "Add to calendar"
        ]
      }),
      /* @__PURE__ */ jsx(Popover, {
        open,
        onClose: close,
        label: "Add this task to Google Calendar",
        className: "chip-popover",
        containerSelector: ".calendar-anchor",
        children: open && /* @__PURE__ */ jsx(AddToCalendarForm, {
          estimateText,
          onEstimateChange: setEstimateText,
          startLocal,
          onStartChange: setStartLocal,
          proposal,
          url: eventUrl(),
          onSubmit: submit,
          onCancel: close
        })
      })
    ]
  });
}

// plugins/tasks/src/ui/TasksSettings.tsx
function TasksSettings() {
  const on = useCalendarSwitch();
  const toggle = async (next) => {
    const refusal = await calendarSwitch.save(next);
    if (refusal)
      toast.error(refusal);
  };
  return /* @__PURE__ */ jsxs("label", {
    className: "settings-row",
    children: [
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-label",
        children: [
          "Google Calendar",
          /* @__PURE__ */ jsx("span", {
            className: "settings-row-hint",
            children: on ? "An Add to calendar button on every task: an estimate of the time it takes, proposed by the model set in Settings → AI, and a prefilled Google Calendar event. Nothing is sent to Google until you confirm the event there." : "Tasks have no calendar button."
          })
        ]
      }),
      /* @__PURE__ */ jsxs("span", {
        className: "switch",
        children: [
          /* @__PURE__ */ jsx("input", {
            type: "checkbox",
            role: "switch",
            "aria-label": "Google Calendar",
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
  });
}

// plugins/tasks/src/ui/styles.ts
var TASKS_CSS = `
/* Add a task to Google Calendar (specs/app/tasks.feature.md): the calendar
   chip's popover — an estimate, its presets, a start, and the link that is
   the form's submit, dressed as the dialogs' primary button. */
.calendar-form {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.calendar-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.8125rem;
  color: var(--text-2);
}

.calendar-field input {
  color: var(--text-1);
}

.calendar-field input[aria-invalid="true"] {
  border-color: var(--danger-fg);
}

.calendar-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.chip.page-estimate.has-estimate {
  color: var(--accent);
  border-color: currentColor;
}

.dialog-actions a.button-link {
  display: inline-flex;
  align-items: center;
  height: 1.75rem;
  padding: 0 0.7rem;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: var(--accent);
  color: var(--on-accent);
  font-size: 0.8125rem;
  font-weight: 500;
  text-decoration: none;
}

.dialog-actions a.button-link:hover:not([aria-disabled="true"]) {
  background: var(--accent-hover);
}

.dialog-actions a.button-link[aria-disabled="true"] {
  opacity: 0.5;
  cursor: not-allowed;
}
`;

// plugins/tasks/src/client.tsx
var folder = pageFolderClient(TASKS_TAB, { chips: CalendarChip });
var tasks = {
  name: PLUGIN_ID,
  inject: ["tabs", "settings"],
  async apply(ctx, config) {
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = PLUGIN_ID;
        style.textContent = TASKS_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    ctx.effect(() => ctx.need("settings").add({
      id: PLUGIN_ID,
      title: "Tasks",
      order: CORE_SETTINGS_ORDER.project + 50,
      Component: TasksSettings
    }));
    ctx.effect(() => () => calendarSwitch.reset());
    calendarSwitch.load();
    await folder.apply(ctx, config);
  }
};
var client_default2 = tasks;
export {
  client_default2 as default
};

//# debugId=EAFBE740CB958F2D64756E2164756E21
//# sourceMappingURL=client.js.map
