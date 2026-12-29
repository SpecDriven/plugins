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
var renderMarkdown = m.renderMarkdown;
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

// plugins/agent-claude/src/modelMenu.ts
function narrowModels(all, listed) {
  if (listed.length === 0)
    return [...all];
  const out = [];
  for (const name of listed) {
    const row = all.find((m) => m.value === name) ?? all.find((m) => m.resolvedModel === name);
    out.push(row ?? { value: name, displayName: name, description: "" });
  }
  return out;
}
function inList(model, all, listed) {
  if (listed.includes(model))
    return true;
  if (all.length === 0)
    return listed.length === 0;
  return narrowModels(all, listed).some((m) => m.value === model || m.resolvedModel === model);
}

// plugins/agent-claude/src/settings.ts
var CLAUDE_EFFORTS = ["low", "medium", "high", "xhigh", "max"];
var CLAUDE_MODEL_ALIASES = ["opus", "sonnet", "haiku", "opusplan"];

// specdriven-shim:app/react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/agent-claude/src/ui/ClaudeSettings.tsx
var CLAUDE_API_USE_ID = "agent-claude.api";
function claudeCodeVersionAdvice(v) {
  if (!v || v.status !== "older" || !v.version)
    return null;
  return `Claude Code ${v.version} is older than ${v.sdkVersion}, the release this plugin is built for, so some features may not work. Update it: run claude update in a terminal, then reopen this page.`;
}
async function patchClaudeSettings(patch) {
  const result = await call("PUT", "/api/claude/settings", patch);
  return result.ok ? null : result.error;
}
async function fetchClaudeAuth() {
  try {
    const res = await fetch("/api/claude/auth");
    if (!res.ok)
      return null;
    return await res.json();
  } catch {
    return null;
  }
}
async function fetchAccountModels() {
  const result = await call("GET", "/api/claude/models");
  return result.ok && result.data.models.length > 0 ? result.data.models : null;
}
async function call(method, path, body) {
  try {
    const res = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok)
      return { ok: false, error: data.error ?? "Something went wrong" };
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Could not reach the app" };
  }
}
function claudeModelsOf(settings) {
  const all = settings.agentModels;
  if (!all || typeof all !== "object" || Array.isArray(all))
    return null;
  const list = all.claude;
  return Array.isArray(list) ? list.filter((m) => typeof m === "string") : [];
}
function signInText(info) {
  if (info.problem)
    return info.problem;
  if (info.server)
    return `Claude Code sends its API calls to ${info.server.label} (${info.server.url}), with the key kept in Settings → AI.`;
  return "Choose the API provider";
}
function serversFor(use, connections) {
  return connections.filter((c) => c.id === use?.override?.connection || (use?.needs ?? ["anthropic"]).every((n) => c.capabilities[n]));
}
function ClaudeApi({ info, onPicked }) {
  const now = useAi();
  const [refused, setRefused] = useState(null);
  const use = now?.uses.find((u) => u.id === CLAUDE_API_USE_ID);
  const servers = serversFor(use, now?.connections ?? []);
  const picked = use?.override?.connection ?? "";
  const pick = async (value) => {
    setRefused(await aiStore.patch({ uses: { [CLAUDE_API_USE_ID]: value } }));
    onPicked();
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "settings-row",
    children: [
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-label",
        children: [
          "API",
          /* @__PURE__ */ jsx("span", {
            className: `settings-row-hint${info.problem ? " ai-use-problem" : ""}`,
            children: signInText(info)
          }),
          refused && /* @__PURE__ */ jsx("span", {
            className: "settings-row-hint ai-use-problem",
            children: refused
          })
        ]
      }),
      now && !now.off && /* @__PURE__ */ jsx("span", {
        className: "ai-picker",
        children: /* @__PURE__ */ jsxs("select", {
          "aria-label": "Claude Code — answered by",
          value: picked,
          onChange: (e) => void pick({ connection: e.target.value }),
          children: [
            !picked && /* @__PURE__ */ jsx("option", {
              value: "",
              disabled: true,
              hidden: true,
              children: "Not set"
            }),
            servers.map((c) => /* @__PURE__ */ jsx("option", {
              value: c.id,
              children: c.available ? c.label : `${c.label} — not available`
            }, c.id)),
            picked && !servers.some((c) => c.id === picked) && /* @__PURE__ */ jsxs("option", {
              value: picked,
              children: [
                picked,
                " — not installed"
              ]
            })
          ]
        })
      })
    ]
  });
}
function ClaudeSettings({ models = null } = {}) {
  const [info, setInfo] = useState(null);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState(null);
  const [account, setAccount] = useState(null);
  const accountKey = info?.server ? `server ${info.server.url}` : info?.own?.url ? `own ${info.own.url}` : info?.own?.login?.loggedIn ? `login ${info.own.login.email ?? ""}` : null;
  useEffect(() => {
    setAccount(null);
    if (accountKey === null)
      return;
    let live = true;
    fetchAccountModels().then((models) => {
      if (live)
        setAccount(models);
    });
    return () => {
      live = false;
    };
  }, [accountKey]);
  const refresh = async () => {
    const next = await fetchClaudeAuth();
    setFailed(next === null);
    if (next)
      setInfo(next);
  };
  useEffect(() => {
    refresh();
  }, []);
  if (failed && !info)
    return /* @__PURE__ */ jsx("p", {
      className: "hint",
      children: "Could not read how Claude signs in."
    });
  if (!info)
    return /* @__PURE__ */ jsx("p", {
      className: "hint",
      children: "Checking how Claude signs in…"
    });
  return /* @__PURE__ */ jsxs("div", {
    className: "claude-settings",
    children: [
      /* @__PURE__ */ jsx(ClaudeApi, {
        info,
        onPicked: () => void refresh()
      }),
      claudeCodeVersionAdvice(info.claudeCode) && /* @__PURE__ */ jsx("p", {
        className: "error",
        role: "status",
        children: claudeCodeVersionAdvice(info.claudeCode)
      }),
      /* @__PURE__ */ jsx(DefaultModel, {
        info,
        models,
        account: accountKey === null ? null : account,
        offeredBy: info.server ? info.server.label : info.own?.url ? "the server Claude Code's settings name" : "your Claude account",
        refresh,
        onError: setError
      }),
      /* @__PURE__ */ jsx(DefaultEffort, {
        info,
        refresh,
        onError: setError
      }),
      error && /* @__PURE__ */ jsx("p", {
        className: "error",
        children: error
      })
    ]
  });
}
var EFFORT_NAMES = {
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max"
};
function DefaultEffort({
  info,
  refresh,
  onError
}) {
  const pick = async (value) => {
    const failed = await patchClaudeSettings({ defaultEffort: value ? value : null });
    onError(failed);
    await refresh();
  };
  return /* @__PURE__ */ jsxs("label", {
    className: "settings-row",
    children: [
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-label",
        children: [
          "Default effort",
          /* @__PURE__ */ jsx("span", {
            className: "settings-row-hint",
            children: "How hard Claude thinks in the coding agent pane, unless you pick another level there. A level the model does not take is lowered to one it does. Applies to sessions started after the change."
          })
        ]
      }),
      /* @__PURE__ */ jsxs("select", {
        "aria-label": "Default Claude effort",
        value: info.defaultEffort ?? "",
        onChange: (e) => void pick(e.target.value),
        children: [
          /* @__PURE__ */ jsx("option", {
            value: "",
            children: "Claude Code's default"
          }),
          CLAUDE_EFFORTS.map((e) => /* @__PURE__ */ jsx("option", {
            value: e,
            children: EFFORT_NAMES[e]
          }, e))
        ]
      })
    ]
  });
}
function DefaultModel({
  info,
  models,
  account = null,
  offeredBy = "your Claude account",
  refresh,
  onError
}) {
  const [draft, setDraft] = useState(info.defaultModel ?? "");
  useEffect(() => setDraft(info.defaultModel ?? ""), [info.defaultModel]);
  const commit = async (value = draft) => {
    const model = value.trim();
    setDraft(model);
    if (model === (info.defaultModel ?? ""))
      return;
    const failed = await patchClaudeSettings({ defaultModel: model || null });
    onError(failed);
    if (failed)
      setDraft(info.defaultModel ?? "");
    await refresh();
  };
  if (account && account.length > 0) {
    const menu = narrowModels(account, models ?? []).map((m) => ({ description: "", ...m }));
    const shown = draft && inList(draft, account, models ?? []) ? draft : menu[0].value;
    const options = menu.some((m) => m.value === shown) ? menu : [...menu, account.find((m) => m.value === shown) ?? { value: shown, displayName: shown, description: "" }];
    const narrowed = models !== null && models.length > 0;
    return /* @__PURE__ */ jsxs("label", {
      className: "settings-row",
      children: [
        /* @__PURE__ */ jsxs("span", {
          className: "settings-row-label",
          children: [
            "Default model",
            /* @__PURE__ */ jsxs("span", {
              className: "settings-row-hint",
              children: [
                "The model the coding agent pane and the app's other Claude calls start on, from the models ",
                offeredBy,
                " offers",
                narrowed ? ", narrowed to the Claude models listed below" : "",
                ". Applies to sessions started after the change."
              ]
            })
          ]
        }),
        /* @__PURE__ */ jsx("select", {
          "aria-label": "Default Claude model",
          value: shown,
          onChange: (e) => void commit(e.target.value),
          children: options.map((m) => /* @__PURE__ */ jsx("option", {
            value: m.value,
            title: m.description || undefined,
            children: accountModelLabel(m, account)
          }, m.value))
        })
      ]
    });
  }
  if (models) {
    const shown = (draft && models.includes(draft) ? draft : models[0]) || "";
    const options = models;
    return /* @__PURE__ */ jsxs("label", {
      className: "settings-row",
      children: [
        /* @__PURE__ */ jsxs("span", {
          className: "settings-row-label",
          children: [
            "Default model",
            /* @__PURE__ */ jsxs("span", {
              className: "settings-row-hint",
              children: [
                "The model the coding agent pane and the app's other Claude calls start on, from the Claude models listed below, the first until you choose another.",
                shown ? "" : " List some below to choose one here; until then Claude Code chooses.",
                " Applies to sessions started after the change."
              ]
            })
          ]
        }),
        shown ? /* @__PURE__ */ jsx("select", {
          "aria-label": "Default Claude model",
          value: shown,
          onChange: (e) => void commit(e.target.value),
          children: options.map((m) => /* @__PURE__ */ jsx("option", {
            value: m,
            children: m
          }, m))
        }) : /* @__PURE__ */ jsx("select", {
          "aria-label": "Default Claude model",
          value: "",
          disabled: true,
          children: /* @__PURE__ */ jsx("option", {
            value: "",
            children: "No models listed"
          })
        })
      ]
    });
  }
  return /* @__PURE__ */ jsxs("label", {
    className: "settings-row",
    children: [
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-label",
        children: [
          "Default model",
          /* @__PURE__ */ jsxs("span", {
            className: "settings-row-hint",
            children: [
              "The model the coding agent pane and the app's other Claude calls start on — an alias such as ",
              /* @__PURE__ */ jsx("code", {
                children: "opus"
              }),
              " or ",
              /* @__PURE__ */ jsx("code", {
                children: "sonnet"
              }),
              ", or a full model id. Empty uses Claude Code's own default. Applies to sessions started after the change."
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx("input", {
        "aria-label": "Default Claude model",
        list: "claude-model-aliases",
        value: draft,
        onChange: (e) => setDraft(e.target.value),
        onBlur: () => void commit(),
        onKeyDown: (e) => {
          if (e.key === "Enter")
            e.currentTarget.blur();
        },
        placeholder: "Claude Code's default",
        autoComplete: "off",
        spellCheck: false
      }),
      /* @__PURE__ */ jsx("datalist", {
        id: "claude-model-aliases",
        children: CLAUDE_MODEL_ALIASES.map((alias) => /* @__PURE__ */ jsx("option", {
          value: alias
        }, alias))
      })
    ]
  });
}
function accountModelLabel(model, account) {
  const row = !model.description && account.find((m) => m.resolvedModel === model.value) || model;
  const name = row.description.split(" · ")[0]?.trim() || row.displayName;
  return name && name !== model.value ? `${name} — ${model.value}` : model.value;
}

// plugins/agent-claude/src/client.tsx
var CLAUDE_SETTINGS_ORDER = CORE_SETTINGS_ORDER.workflow + 50;
function ClaudeSection({ settings }) {
  return /* @__PURE__ */ jsx(ClaudeSettings, {
    models: claudeModelsOf(settings)
  });
}
var plugin = {
  name: "agent-claude",
  inject: ["settings"],
  apply(ctx) {
    const settings = ctx.need("settings");
    ctx.effect(() => settings.add({
      id: "claude",
      title: "Claude",
      hint: "Where the Claude the app starts sends its API calls — an Anthropic API server from Settings → AI, or Claude Code's own sign-in — and the model it starts on.",
      order: CLAUDE_SETTINGS_ORDER,
      when: ({ demo, hosted }) => !demo && !hosted,
      Component: ClaudeSection
    }));
  }
};
var client_default2 = plugin;
export {
  CLAUDE_SETTINGS_ORDER,
  client_default2 as default
};

//# debugId=973C02928A84FBBE64756E2164756E21
//# sourceMappingURL=client.js.map
