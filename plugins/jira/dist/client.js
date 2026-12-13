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

// specdriven-shim:react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/jira/src/ui/JiraPause.tsx
var DEFAULT_JIRA_PAUSE_SECONDS = 1.5;
async function fetchJiraPause() {
  try {
    const res = await fetch("/api/jira/pause");
    const body = await res.json();
    return res.ok && typeof body.pauseSeconds === "number" ? body.pauseSeconds : DEFAULT_JIRA_PAUSE_SECONDS;
  } catch {
    return DEFAULT_JIRA_PAUSE_SECONDS;
  }
}
async function saveJiraPause(seconds) {
  const res = await fetch("/api/jira/pause", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pauseSeconds: seconds })
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || typeof body.pauseSeconds !== "number")
    throw new Error(body.error ?? "The pause was not saved");
  return body.pauseSeconds;
}
function JiraPause({ seconds, onSave }) {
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
              "An import waits this long after each call to a Jira site before the next, so reading several issues stays under the site's rate limit. 0 is no pause; the default is ",
              DEFAULT_JIRA_PAUSE_SECONDS,
              "."
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx("input", {
        type: "number",
        "aria-label": "Pause between calls to Jira, in seconds",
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

// plugins/jira/src/ui/JiraToken.tsx
async function fetchJiraTokens() {
  try {
    const res = await fetch("/api/jira/tokens");
    if (!res.ok)
      return [];
    const data = await res.json();
    return data.tokens ?? [];
  } catch {
    return [];
  }
}
async function postJiraToken(base, token) {
  try {
    const res = await fetch("/api/jira/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base, token })
    });
    const data = await res.json();
    if (!res.ok || !data.base)
      return { error: data.error ?? "Jira did not accept this token" };
    return { site: { base: data.base, user: data.user ?? "" } };
  } catch {
    return { error: "Could not save the token — is the server running?" };
  }
}
async function deleteJiraToken(base) {
  try {
    const res = await fetch("/api/jira/tokens", {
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
function JiraTokens({ sites, onChange }) {
  const [base, setBase] = useState("");
  const [token, setToken] = useState("");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const cleanBase = normalizeJiraBase(base);
  const save = async () => {
    if (!token.trim() || !cleanBase)
      return;
    setBusy(true);
    setStatus(null);
    const result = await postJiraToken(cleanBase, token.trim());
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
    const next = await deleteJiraToken(site.base);
    if (next === null)
      setStatus(`Could not remove the token for ${site.base}`);
    else
      onChange(next);
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "paste-token confluence-tokens jira-tokens",
    children: [
      sites.length > 0 && /* @__PURE__ */ jsx("ul", {
        className: "confluence-wikis jira-sites",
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
              "aria-label": `Remove the token for ${s.base}`,
              children: "Remove"
            })
          ]
        }, s.base))
      }),
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-hint",
        children: [
          sites.length > 0 ? "Add another Jira site" : "Add a Jira site",
          " — its url and a personal access token:"
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "auth-row",
        children: [
          /* @__PURE__ */ jsx("input", {
            "aria-label": "Jira url",
            className: "paste-token-host",
            value: base,
            onChange: (e) => setBase(e.target.value),
            placeholder: "https://jira.acme.com"
          }),
          /* @__PURE__ */ jsx("input", {
            "aria-label": "Jira personal access token",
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
        children: "Create the token in Jira under your profile → Personal Access Tokens. It is checked against the site and kept on this device only; nothing is ever written to Jira."
      }),
      status && /* @__PURE__ */ jsx("p", {
        className: "error",
        children: status
      })
    ]
  });
}

// plugins/jira/src/ui/JiraSettings.tsx
function JiraSettings() {
  const [sites, setSites] = useState([]);
  const [pause, setPause] = useState(DEFAULT_JIRA_PAUSE_SECONDS);
  useEffect(() => {
    let live = true;
    fetchJiraTokens().then((next) => {
      if (live)
        setSites(next);
    });
    fetchJiraPause().then((next) => {
      if (live)
        setPause(next);
    });
    return () => {
      live = false;
    };
  }, []);
  const [attempt, setAttempt] = useState(0);
  const save = (seconds) => saveJiraPause(seconds).then(setPause, (e) => {
    toast.error(e.message);
    setAttempt((n) => n + 1);
  });
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx("div", {
        className: "settings-row",
        children: /* @__PURE__ */ jsxs("span", {
          className: "settings-row-label",
          children: [
            "Jira personal access tokens",
            /* @__PURE__ */ jsx("span", {
              className: "settings-row-hint",
              children: `With a token for the site, "Import from Jira…" in a folder's ⋯ menu reads Jira issues into a new feature. With Confluence on too, the combined "Import from Jira/Wiki…" reads both.`
            }),
            /* @__PURE__ */ jsx(JiraTokens, {
              sites,
              onChange: setSites
            })
          ]
        })
      }),
      /* @__PURE__ */ jsx(JiraPause, {
        seconds: pause,
        onSave: save
      }, attempt)
    ]
  });
}

// plugins/jira/src/client.tsx
var ID = "jira";
var plugin = {
  name: ID,
  inject: ["settings"],
  apply(ctx) {
    ctx.effect(() => ctx.need("settings").add({
      id: ID,
      title: "Jira",
      hint: "Read Jira issues into a new feature, from a folder's ⋯ menu. One personal access token per Jira site, kept on this device.",
      order: 750,
      when: ({ demo, hosted }) => !demo && !hosted,
      Component: JiraSettings
    }));
  }
};
var client_default2 = plugin;
export {
  client_default2 as default
};

//# debugId=D2EF6E1A11AC314764756E2164756E21
//# sourceMappingURL=client.js.map
