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

// plugins/jira/src/pane/actions.ts
var HOURS_ACTIONS = ["search", "worklogs", "add", "edit", "remove", "whoami", "update", "fields"];
var ACTION_LABELS = {
  search: "Searches issues",
  worklogs: "Lists an issue's worklogs",
  add: "Adds a worklog",
  edit: "Changes a worklog",
  remove: "Deletes a worklog",
  whoami: "Says who is signed in",
  update: "Changes an issue",
  fields: "Finds a field by its name"
};

// specdriven-shim:react/jsx-runtime
var m3 = globalThis.__specdriven?.modules?.["react/jsx-runtime"];
if (!m3)
  throw new Error("SpecDriven did not publish react/jsx-runtime for plugins");
var jsx_runtime_default = m3.default ?? m3;
var Fragment2 = m3.Fragment;
var jsx = m3.jsx;
var jsxs = m3.jsxs;

// plugins/jira/src/ui/JiraMcp.tsx
var SIGN_IN_POLL_MS = 2000;
async function fetchJiraMcp() {
  try {
    const res = await fetch("/api/jira/mcp");
    if (!res.ok)
      return [];
    return (await res.json()).servers ?? [];
  } catch {
    return [];
  }
}
async function send(method, path, body, failed) {
  try {
    const res = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok || !data.servers)
      return { error: data.error ?? failed };
    return { servers: data.servers, ...data.page ? { page: data.page } : {} };
  } catch {
    return { error: `${failed} — is the server running?` };
  }
}
var postJiraMcp = (site, url) => send("POST", "/api/jira/mcp", { site, url }, "The MCP server was not added");
var signInJiraMcp = (site) => send("POST", "/api/jira/mcp/sign-in", { site }, "The MCP server was not reached");
var putJiraMcpTool = (site, tool, action) => send("PUT", "/api/jira/mcp/tool", { site, tool, ...action ? { action } : {} }, "The tool was not saved");
var deleteJiraMcp = (site) => send("DELETE", "/api/jira/mcp", { site }, "The MCP server was not removed");
function isHttpUrl(text) {
  try {
    return /^https?:$/.test(new URL(text.trim()).protocol);
  } catch {
    return false;
  }
}
function standing(server) {
  if (server.page)
    return "waiting for the sign-in in your browser";
  return server.signedIn ? "signed in" : "not signed in";
}
function JiraMcp({
  servers,
  onChange,
  open = (page) => void window.open(page, "_blank", "noopener")
}) {
  const [site, setSite] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(null);
  const cleanSite = normalizeJiraBase(site);
  const ready = cleanSite !== null && isHttpUrl(url);
  const waits = servers.some((s) => s.page);
  useEffect(() => {
    if (!waits)
      return;
    const timer = setInterval(() => void fetchJiraMcp().then(onChange), SIGN_IN_POLL_MS);
    return () => clearInterval(timer);
  }, [waits, onChange]);
  const take = (answer) => {
    if ("error" in answer) {
      setStatus(answer.error);
      return false;
    }
    onChange(answer.servers);
    if (answer.page && isHttpUrl(answer.page))
      open(answer.page);
    return true;
  };
  const act = async (what, call) => {
    setBusy(what);
    setStatus(null);
    const done = take(await call());
    setBusy(null);
    return done;
  };
  const add = async () => {
    if (!ready)
      return;
    if (await act("add", () => postJiraMcp(cleanSite, url.trim()))) {
      setSite("");
      setUrl("");
    }
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "paste-token confluence-tokens jira-mcp",
    children: [
      servers.length > 0 && /* @__PURE__ */ jsx("ul", {
        className: "confluence-wikis jira-mcp-servers",
        children: servers.map((s) => /* @__PURE__ */ jsxs("li", {
          children: [
            /* @__PURE__ */ jsxs("span", {
              children: [
                /* @__PURE__ */ jsx("strong", {
                  children: s.site
                }),
                /* @__PURE__ */ jsxs("span", {
                  className: "hint",
                  children: [
                    " ",
                    "— through ",
                    s.url,
                    ", ",
                    standing(s)
                  ]
                }),
                s.page && isHttpUrl(s.page) && /* @__PURE__ */ jsxs(Fragment2, {
                  children: [
                    /* @__PURE__ */ jsx("br", {}),
                    /* @__PURE__ */ jsxs("span", {
                      className: "hint",
                      children: [
                        /* @__PURE__ */ jsx("a", {
                          href: s.page,
                          target: "_blank",
                          rel: "noreferrer",
                          children: "Open the sign-in page"
                        }),
                        " ",
                        "if your browser did not."
                      ]
                    })
                  ]
                }),
                s.tools && /* @__PURE__ */ jsxs(Fragment2, {
                  children: [
                    /* @__PURE__ */ jsx("br", {}),
                    /* @__PURE__ */ jsxs("label", {
                      className: "hint",
                      children: [
                        "Reads an issue with",
                        " ",
                        /* @__PURE__ */ jsxs("select", {
                          "aria-label": `The tool that reads an issue of ${s.site}`,
                          value: s.tool ?? "",
                          onChange: (e) => void act(`tool ${s.site}`, () => putJiraMcpTool(s.site, e.target.value)),
                          children: [
                            /* @__PURE__ */ jsx("option", {
                              value: "",
                              children: s.tool || !s.reads ? "the tool found by its name" : `${s.reads} (found by its name)`
                            }),
                            s.tools.map((tool) => /* @__PURE__ */ jsx("option", {
                              value: tool,
                              children: tool
                            }, tool))
                          ]
                        })
                      ]
                    }),
                    s.reads === null && /* @__PURE__ */ jsxs(Fragment2, {
                      children: [
                        /* @__PURE__ */ jsx("br", {}),
                        /* @__PURE__ */ jsx("span", {
                          className: "error",
                          children: s.tool ? `The server has no tool named ${s.tool} — choose another.` : "None of the server's tools is named as one that reads an issue — choose it."
                        })
                      ]
                    })
                  ]
                }),
                s.tools && s.hours && /* @__PURE__ */ jsxs("details", {
                  className: "hint",
                  children: [
                    /* @__PURE__ */ jsxs("summary", {
                      children: [
                        "Tools for the Jira tab",
                        HOURS_ACTIONS.some((a) => s.hours[a] === null) && " — some are missing"
                      ]
                    }),
                    /* @__PURE__ */ jsx("div", {
                      className: "jira-mcp-hours",
                      children: HOURS_ACTIONS.map((action) => {
                        const chosen = s.chosen?.[action] ?? "";
                        const found = s.hours[action];
                        return /* @__PURE__ */ jsxs("label", {
                          style: { display: "contents" },
                          children: [
                            /* @__PURE__ */ jsx("span", {
                              children: ACTION_LABELS[action]
                            }),
                            /* @__PURE__ */ jsxs("select", {
                              "aria-label": `The tool that ${ACTION_LABELS[action].toLowerCase()} on ${s.site}`,
                              value: chosen,
                              onChange: (e) => void act(`tool ${s.site}`, () => putJiraMcpTool(s.site, e.target.value, action)),
                              children: [
                                /* @__PURE__ */ jsx("option", {
                                  value: "",
                                  children: chosen ? "the tool found by its name" : found ? `${found} (found by its name)` : "none found — not available"
                                }),
                                s.tools.map((tool) => /* @__PURE__ */ jsx("option", {
                                  value: tool,
                                  children: tool
                                }, tool))
                              ]
                            })
                          ]
                        }, action);
                      })
                    })
                  ]
                }),
                s.error && /* @__PURE__ */ jsxs(Fragment2, {
                  children: [
                    /* @__PURE__ */ jsx("br", {}),
                    /* @__PURE__ */ jsx("span", {
                      className: "error",
                      children: s.error
                    })
                  ]
                })
              ]
            }),
            /* @__PURE__ */ jsx("button", {
              className: "link",
              disabled: busy !== null,
              onClick: () => void act(`sign in ${s.site}`, () => signInJiraMcp(s.site)),
              "aria-label": `${s.signedIn ? "Check" : "Sign in to"} the MCP server for ${s.site}`,
              children: busy === `sign in ${s.site}` ? "Connecting…" : s.signedIn ? "Check" : "Sign in"
            }),
            /* @__PURE__ */ jsx("button", {
              className: "link",
              disabled: busy !== null,
              onClick: () => void act(`remove ${s.site}`, () => deleteJiraMcp(s.site)),
              "aria-label": `Remove the MCP server for ${s.site}`,
              children: "Remove"
            })
          ]
        }, s.site))
      }),
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-hint",
        children: [
          servers.length > 0 ? "Add another Jira site" : "Add a Jira site",
          " — its url and its MCP server's:"
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "auth-row",
        children: [
          /* @__PURE__ */ jsx("input", {
            "aria-label": "Jira url, for its MCP server",
            className: "paste-token-host",
            value: site,
            onChange: (e) => setSite(e.target.value),
            placeholder: "https://jira.acme.com"
          }),
          /* @__PURE__ */ jsx("input", {
            "aria-label": "MCP server url",
            value: url,
            onChange: (e) => setUrl(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter")
                add();
            },
            placeholder: "https://mcp.acme.com/jira/mcp"
          }),
          /* @__PURE__ */ jsx("button", {
            className: "secondary",
            disabled: busy !== null || !ready,
            onClick: () => void add(),
            children: busy === "add" ? "Connecting…" : "Connect"
          })
        ]
      }),
      /* @__PURE__ */ jsx("span", {
        className: "hint",
        children: 'The server is reached over HTTP ("transport": "http"). When it asks for a sign-in, the page opens in your browser; what signs in is kept on this device only. The import writes nothing to Jira; the Jira tab writes worklogs and the changes to an issue its chat proposed, each only when you press the button that says so.'
      }),
      status && /* @__PURE__ */ jsx("p", {
        className: "error",
        children: status
      })
    ]
  });
}

// plugins/jira/src/ui/JiraModels.tsx
var LM_STUDIO_URL = "http://localhost:1234/v1";
var ANTHROPIC_URL = "https://api.anthropic.com";
async function send2(method, path, body) {
  try {
    const res = await fetch(path, {
      method,
      ...body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok)
      return { error: data.error ?? `The app answered ${res.status}` };
    return data;
  } catch {
    return { error: "The app did not answer — is it running?" };
  }
}
async function fetchJiraModels() {
  const answer = await send2("GET", "/api/jira/models");
  return "error" in answer ? [] : answer.models ?? [];
}
function onThisDevice(baseUrl) {
  try {
    const { hostname } = new URL(baseUrl.trim());
    return hostname === "localhost" || hostname === "[::1]" || hostname === "::1" || /^127\./.test(hostname) || hostname.endsWith(".localhost");
  } catch {
    return true;
  }
}
var KIND_LABEL = { openai: "OpenAI-compatible", anthropic: "Anthropic" };
var REMOTE_NOTICE = "This address is not on this device: what you ask, and the Jira issues the model is shown, are sent to it.";
function JiraModels({ models, onChange }) {
  const [kind, setKind] = useState("openai");
  const [baseUrl, setBaseUrl] = useState(LM_STUDIO_URL);
  const [model, setModel] = useState("");
  const [key, setKey] = useState("");
  const [offered, setOffered] = useState(null);
  const [busy, setBusy] = useState(null);
  const [status, setStatus] = useState(null);
  const [checks, setChecks] = useState({});
  const pickKind = (next) => {
    setKind(next);
    setBaseUrl(next === "anthropic" ? ANTHROPIC_URL : LM_STUDIO_URL);
    setOffered(null);
    setModel("");
  };
  const list = async () => {
    setBusy("list");
    setStatus(null);
    const answer = await send2("POST", "/api/jira/models/available", { kind, baseUrl, ...key ? { key } : {} });
    setBusy(null);
    if ("error" in answer)
      return setStatus(answer.error);
    setOffered(answer.models);
    if (!model && answer.models[0])
      setModel(answer.models[0]);
    if (answer.models.length === 0)
      setStatus("The server lists no model — load one, or type its name.");
  };
  const add = async () => {
    if (!model.trim())
      return;
    setBusy("add");
    setStatus(null);
    const answer = await send2("POST", "/api/jira/models", { kind, baseUrl, model, key });
    setBusy(null);
    if ("error" in answer)
      return setStatus(answer.error);
    onChange(answer.models);
    setModel("");
    setKey("");
  };
  const remove = async (id) => {
    setBusy(`remove ${id}`);
    const answer = await send2("DELETE", "/api/jira/models", { id });
    setBusy(null);
    if ("error" in answer)
      return setStatus(answer.error);
    onChange(answer.models);
  };
  const check = async (id) => {
    setBusy(`check ${id}`);
    const answer = await send2("POST", "/api/jira/models/check", { id });
    setBusy(null);
    setChecks((was) => ({ ...was, [id]: "error" in answer ? { ok: false, message: answer.error } : answer }));
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "paste-token confluence-tokens jira-models",
    children: [
      models.length > 0 && /* @__PURE__ */ jsx("ul", {
        className: "confluence-wikis",
        children: models.map((m) => /* @__PURE__ */ jsxs("li", {
          children: [
            /* @__PURE__ */ jsxs("span", {
              children: [
                /* @__PURE__ */ jsx("strong", {
                  children: m.model
                }),
                /* @__PURE__ */ jsxs("span", {
                  className: "hint",
                  children: [
                    " ",
                    "— ",
                    KIND_LABEL[m.kind],
                    ", ",
                    m.baseUrl,
                    m.hasKey && ", with a key",
                    m.remote && ", not on this device"
                  ]
                }),
                checks[m.id] && /* @__PURE__ */ jsxs(Fragment2, {
                  children: [
                    /* @__PURE__ */ jsx("br", {}),
                    /* @__PURE__ */ jsx("span", {
                      className: checks[m.id].ok ? "hint" : "error",
                      children: checks[m.id].message
                    })
                  ]
                })
              ]
            }),
            /* @__PURE__ */ jsx("button", {
              className: "link",
              disabled: busy !== null,
              onClick: () => void check(m.id),
              "aria-label": `Check that ${m.model} calls tools`,
              children: busy === `check ${m.id}` ? "Checking…" : "Check"
            }),
            /* @__PURE__ */ jsx("button", {
              className: "link",
              disabled: busy !== null,
              onClick: () => void remove(m.id),
              "aria-label": `Remove the model ${m.model}`,
              children: "Remove"
            })
          ]
        }, m.id))
      }),
      /* @__PURE__ */ jsxs("span", {
        className: "settings-row-hint",
        children: [
          models.length > 0 ? "Add another model" : "Add a model",
          " — its server and its name:"
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "auth-row",
        children: [
          /* @__PURE__ */ jsxs("select", {
            "aria-label": "The kind of model server",
            value: kind,
            onChange: (e) => pickKind(e.target.value),
            children: [
              /* @__PURE__ */ jsx("option", {
                value: "openai",
                children: "OpenAI-compatible (LM Studio, …)"
              }),
              /* @__PURE__ */ jsx("option", {
                value: "anthropic",
                children: "Anthropic"
              })
            ]
          }),
          /* @__PURE__ */ jsx("input", {
            "aria-label": "Model server address",
            className: "paste-token-host",
            value: baseUrl,
            onChange: (e) => {
              setBaseUrl(e.target.value);
              setOffered(null);
            },
            placeholder: LM_STUDIO_URL
          }),
          /* @__PURE__ */ jsx("input", {
            "aria-label": "Model server key",
            type: "password",
            autoComplete: "off",
            value: key,
            onChange: (e) => setKey(e.target.value),
            placeholder: kind === "anthropic" ? "API key" : "API key (none for LM Studio)"
          })
        ]
      }),
      /* @__PURE__ */ jsxs("div", {
        className: "auth-row",
        children: [
          offered && offered.length > 0 ? /* @__PURE__ */ jsx("select", {
            "aria-label": "Model",
            value: model,
            onChange: (e) => setModel(e.target.value),
            children: offered.map((name) => /* @__PURE__ */ jsx("option", {
              value: name,
              children: name
            }, name))
          }) : /* @__PURE__ */ jsx("input", {
            "aria-label": "Model",
            value: model,
            onChange: (e) => setModel(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter")
                add();
            },
            placeholder: "The model's name, as the server lists it"
          }),
          /* @__PURE__ */ jsx("button", {
            className: "secondary",
            disabled: busy !== null || !baseUrl.trim(),
            onClick: () => void list(),
            children: busy === "list" ? "Asking…" : "List models"
          }),
          /* @__PURE__ */ jsx("button", {
            className: "secondary",
            disabled: busy !== null || !model.trim() || !baseUrl.trim(),
            onClick: () => void add(),
            children: busy === "add" ? "Saving…" : "Add"
          })
        ]
      }),
      !onThisDevice(baseUrl) && /* @__PURE__ */ jsx("span", {
        className: "hint jira-model-remote",
        children: REMOTE_NOTICE
      }),
      /* @__PURE__ */ jsx("span", {
        className: "hint",
        children: "The model must call tools: press Check once it is added. It only asks the plugin for views and proposes worklogs and changes to an issue — it never writes to Jira. A key is kept on this device only."
      }),
      status && /* @__PURE__ */ jsx("p", {
        className: "error",
        children: status
      })
    ]
  });
}
function useJiraModels() {
  const [models, setModels] = useState([]);
  useEffect(() => {
    let live = true;
    fetchJiraModels().then((next) => {
      if (live)
        setModels(next);
    });
    return () => {
      live = false;
    };
  }, []);
  return [models, setModels];
}

// plugins/jira/src/ui/JiraSettings.tsx
function JiraSettings() {
  const [servers, setServers] = useState([]);
  const [models, setModels] = useJiraModels();
  useEffect(() => {
    let live = true;
    fetchJiraMcp().then((next) => {
      if (live)
        setServers(next);
    });
    return () => {
      live = false;
    };
  }, []);
  return /* @__PURE__ */ jsxs(Fragment2, {
    children: [
      /* @__PURE__ */ jsx("div", {
        className: "settings-row",
        children: /* @__PURE__ */ jsxs("span", {
          className: "settings-row-label",
          children: [
            "Jira sites",
            /* @__PURE__ */ jsx("span", {
              className: "settings-row-hint",
              children: `Jira is reached through a Jira MCP server, signed in to at your browser. With a site here, "Import from Jira…" in a folder's ⋯ menu reads its issues into a new feature, and the Jira tab shows the hours logged on your issues.`
            }),
            /* @__PURE__ */ jsx(JiraMcp, {
              servers,
              onChange: setServers
            })
          ]
        })
      }),
      /* @__PURE__ */ jsx("div", {
        className: "settings-row",
        children: /* @__PURE__ */ jsxs("span", {
          className: "settings-row-label",
          children: [
            "Models for the chat",
            /* @__PURE__ */ jsx("span", {
              className: "settings-row-hint",
              children: "The Jira tab's chat field asks one of these. The tab's lists and forms work without any."
            }),
            /* @__PURE__ */ jsx(JiraModels, {
              models,
              onChange: setModels
            })
          ]
        })
      })
    ]
  });
}

// plugins/jira/src/pane/duration.ts
var LONGEST_WORKLOG_SECONDS = 24 * 60 * 60;
var HOURS = "h|hr|hrs|hour|hours";
var MINUTES = "m|min|mins|minute|minutes";
var PARTS = new RegExp(`^(?:(\\d+(?:[.,]\\d+)?)\\s*(?:${HOURS}))?\\s*(?:(\\d+)\\s*(?:${MINUTES}))?$`, "i");
function readDuration(typed) {
  const text = typed.trim();
  if (!text)
    return { ok: false, error: "Enter a time, like 1h 30m" };
  if (/\d\s*(d|day|days|w|wk|week|weeks)\b/i.test(text)) {
    return { ok: false, error: "Give the time in hours and minutes, like 6h — how long a day is differs from one Jira to the next" };
  }
  let minutes;
  if (/^\d+(?:[.,]\d+)?$/.test(text)) {
    minutes = Number(text.replace(",", ".")) * 60;
  } else {
    const parts = PARTS.exec(text);
    if (!parts || parts[1] === undefined && parts[2] === undefined) {
      return { ok: false, error: `"${text}" is not a time — write it like 1h 30m, 90m or 1.5` };
    }
    minutes = Number((parts[1] ?? "0").replace(",", ".")) * 60 + Number(parts[2] ?? "0");
  }
  const seconds = Math.round(minutes) * 60;
  if (seconds <= 0)
    return { ok: false, error: "A worklog is at least a minute" };
  if (seconds > LONGEST_WORKLOG_SECONDS)
    return { ok: false, error: "One worklog is 24 hours at most" };
  return { ok: true, value: seconds };
}
function sayDuration(seconds) {
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0)
    return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
var two = (n) => String(n).padStart(2, "0");
function dayOf(date) {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
function readDay(typed, now) {
  const text = typed.trim().toLowerCase();
  if (!text || text === "today")
    return { ok: true, value: dayOf(now) };
  if (text === "yesterday")
    return { ok: true, value: dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) };
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (parts) {
    const [y, m, d] = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
    const date = new Date(y, m - 1, d);
    if (date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d)
      return { ok: true, value: text };
  }
  return { ok: false, error: `"${typed.trim()}" is not a day — write it like ${dayOf(now)}` };
}
function dayStarted(started) {
  const at = new Date(started.replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
  return Number.isNaN(at.getTime()) ? "" : dayOf(at);
}

// plugins/jira/src/ui/pane/store.ts
var EMPTY = {
  loaded: false,
  problem: null,
  sites: [],
  models: [],
  model: null,
  mine: {},
  items: [],
  asking: false,
  working: null
};
var state = EMPTY;
var listeners = new Set;
var hangUp = null;
function set(patch) {
  state = { ...state, ...patch };
  for (const l of listeners)
    l();
}
var paneStore = {
  get: () => state,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  reset() {
    hangUp?.abort();
    hangUp = null;
    state = EMPTY;
    for (const l of listeners)
      l();
  }
};
var usePane = () => useSyncExternalStore(paneStore.subscribe, paneStore.get, paneStore.get);

class PaneError extends Error {
  status;
  details;
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
async function call(method, path, body) {
  let res;
  try {
    res = await fetch(path, {
      method,
      ...body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    });
  } catch {
    throw new PaneError("The app did not answer — is it running?", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new PaneError(data.error ?? `The app answered ${res.status}`, res.status, data.details);
  return data;
}
var failed = (e) => ({ error: e.message, ...e instanceof PaneError && e.details ? { details: e.details } : {} });
async function loadMine(site) {
  set({ mine: { ...state.mine, [site]: { loading: true } } });
  try {
    const { block } = await call("GET", `/api/jira/pane/issues?site=${encodeURIComponent(site)}`);
    set({ mine: { ...state.mine, [site]: { block } } });
  } catch (e) {
    set({ mine: { ...state.mine, [site]: failed(e) } });
  }
}
async function loadPane() {
  try {
    const [pane, thread] = await Promise.all([
      call("GET", "/api/jira/pane"),
      call("GET", "/api/jira/pane/thread")
    ]);
    const model = pane.models.some((m) => m.id === pane.model) ? pane.model : pane.models[0]?.id ?? null;
    set({ loaded: true, problem: null, sites: pane.sites, models: pane.models, model, ...state.asking ? {} : { items: thread.items } });
    await Promise.all(pane.sites.filter((s) => s.can.list).map((s) => loadMine(s.base)));
  } catch (e) {
    if (e instanceof PaneError && e.status === 403)
      set({ loaded: "off", problem: e.message });
    else
      set({ loaded: true, problem: e.message });
  }
}
function pickModel(id) {
  set({ model: id });
}
var sameIssue = (a, b) => a.kind === "issue" && a.site === b.site && a.issue.key === b.issue.key;
function place(block, at) {
  if (at && state.items.some((i) => i.kind === "block" && i.block.id === at)) {
    set({ items: state.items.map((i) => i.kind === "block" && i.block.id === at ? { ...i, block } : i) });
  } else {
    set({ items: [...state.items, { kind: "block", id: block.id, block }] });
  }
}
function refreshIssue(issue) {
  set({
    items: state.items.map((i) => i.kind === "block" && sameIssue(i.block, issue) ? { ...i, block: { ...issue, id: i.block.id } } : i)
  });
}
async function doing(run) {
  try {
    await run();
    return null;
  } catch (e) {
    return failed(e);
  }
}
var openIssue = (site, key, blockId) => doing(async () => {
  const { block } = await call("POST", "/api/jira/pane/thread/issue", { site, key, ...blockId ? { blockId } : {} });
  place(block, blockId);
});
var saveWorklog = (draft, blockId) => doing(async () => {
  const { block } = await call("POST", "/api/jira/pane/worklog", { ...draft, blockId });
  place({ ...block, id: blockId }, blockId);
  refreshIssue(block);
  loadMine(draft.site);
});
var deleteWorklog = (draft, blockId) => doing(async () => {
  const { block } = await call("DELETE", "/api/jira/pane/worklog", { ...draft, blockId });
  place({ ...block, id: blockId }, blockId);
  refreshIssue(block);
  loadMine(draft.site);
});
var confirmProposal = (id, edits) => doing(async () => {
  const done = await call("POST", `/api/jira/pane/proposals/${encodeURIComponent(id)}`, edits);
  place(done.proposal, id);
  refreshIssue(done.issue);
  loadMine(done.issue.site);
});
var dismissProposal = (id) => doing(async () => {
  const { proposal } = await call("DELETE", `/api/jira/pane/proposals/${encodeURIComponent(id)}`);
  place(proposal, id);
});
var newChat = () => doing(async () => {
  stopAsking();
  await call("DELETE", "/api/jira/pane/thread");
  set({ items: [] });
});
function take(event) {
  if (event.type === "item")
    set({ items: [...state.items, event.item], working: null });
  else if (event.type === "text") {
    set({ items: state.items.map((i) => i.kind === "text" && i.id === event.id ? { ...i, text: i.text + event.delta } : i), working: null });
  } else if (event.type === "working")
    set({ working: event.tool });
}
async function readLines(body, each) {
  const reader = body.getReader();
  const decoder = new TextDecoder;
  let rest = "";
  const give = (line) => {
    if (!line.trim())
      return;
    try {
      each(JSON.parse(line));
    } catch {}
  };
  for (;; ) {
    const { done, value } = await reader.read();
    if (done)
      break;
    rest += decoder.decode(value, { stream: true });
    const lines = rest.split(`
`);
    rest = lines.pop() ?? "";
    lines.forEach(give);
  }
  give(rest);
}
var said = (text) => ({ kind: "error", id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`, text });
async function ask(text) {
  const model = state.model;
  if (!model || state.asking || !text.trim())
    return;
  const stop = new AbortController;
  hangUp = stop;
  set({ asking: true, working: null });
  try {
    const res = await fetch("/api/jira/pane/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.trim(), model }),
      signal: stop.signal
    });
    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({}));
      set({ items: [...state.items, said(data.error ?? `The app answered ${res.status}`)] });
    } else {
      await readLines(res.body, take);
    }
  } catch (e) {
    if (!stop.signal.aborted)
      set({ items: [...state.items, said(`The answer stopped: ${e.message}`)] });
  } finally {
    if (hangUp === stop)
      hangUp = null;
    set({ asking: false, working: null });
  }
}
function stopAsking() {
  hangUp?.abort();
}

// plugins/jira/src/ui/pane/Blocks.tsx
var hours = (seconds) => seconds === null ? "—" : seconds === 0 ? "0h" : sayDuration(seconds);
function asOf(when) {
  const at = new Date(when);
  return Number.isNaN(at.getTime()) ? "" : at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}
function Refusal({ problem }) {
  if (!problem)
    return null;
  return /* @__PURE__ */ jsx(FailureLine, {
    service: "Jira",
    error: problem.error,
    details: problem.details ?? null
  });
}
function useAct() {
  const [busy, setBusy] = useState(null);
  const [problem, setProblem] = useState(null);
  const act = async (what, run) => {
    setBusy(what);
    setProblem(null);
    const outcome = await run();
    setBusy(null);
    setProblem(outcome);
    return outcome === null;
  };
  return { busy, problem, setProblem, act };
}
function IssueTable({ site, issues, onOpen }) {
  if (issues.length === 0)
    return /* @__PURE__ */ jsx("p", {
      className: "hint jira-pane-empty",
      children: "No issues."
    });
  return /* @__PURE__ */ jsxs("table", {
    className: "jira-issues",
    children: [
      /* @__PURE__ */ jsx("thead", {
        children: /* @__PURE__ */ jsxs("tr", {
          children: [
            /* @__PURE__ */ jsx("th", {
              children: "Issue"
            }),
            /* @__PURE__ */ jsx("th", {
              children: "Summary"
            }),
            /* @__PURE__ */ jsx("th", {
              children: "Status"
            }),
            /* @__PURE__ */ jsx("th", {
              className: "jira-num",
              title: "Logged on the issue and its sub-tasks",
              children: "Logged"
            })
          ]
        })
      }),
      /* @__PURE__ */ jsx("tbody", {
        children: issues.map((issue) => /* @__PURE__ */ jsxs("tr", {
          children: [
            /* @__PURE__ */ jsx("td", {
              children: /* @__PURE__ */ jsx("button", {
                className: "link",
                onClick: () => onOpen?.(site, issue.key),
                "aria-label": `Show the hours of ${issue.key}`,
                children: issue.key
              })
            }),
            /* @__PURE__ */ jsx("td", {
              children: issue.summary
            }),
            /* @__PURE__ */ jsx("td", {
              children: issue.status
            }),
            /* @__PURE__ */ jsx("td", {
              className: "jira-num",
              children: hours(issue.totalSeconds ?? issue.spentSeconds)
            })
          ]
        }, issue.key))
      })
    ]
  });
}
function Foot({ site, when }) {
  return /* @__PURE__ */ jsxs("p", {
    className: "hint jira-block-foot",
    children: [
      site,
      asOf(when) && ` · read at ${asOf(when)}`
    ]
  });
}
function IssuesView({ block }) {
  const { problem, act } = useAct();
  return /* @__PURE__ */ jsxs("section", {
    className: "jira-block",
    "aria-label": block.title,
    children: [
      /* @__PURE__ */ jsx("h3", {
        children: block.title
      }),
      /* @__PURE__ */ jsx(IssueTable, {
        site: block.site,
        issues: block.issues,
        onOpen: (site, key) => void act(key, () => openIssue(site, key))
      }),
      /* @__PURE__ */ jsx(Refusal, {
        problem
      }),
      /* @__PURE__ */ jsx(Foot, {
        site: block.site,
        when: block.asOf
      })
    ]
  });
}
function draftProblem(time, date, now = new Date) {
  const read = readDuration(time);
  if (!read.ok)
    return read.error;
  const day = readDay(date, now);
  return day.ok ? null : day.error;
}
function WorklogFields({
  label,
  time,
  date,
  comment,
  onChange,
  disabled,
  noComment
}) {
  return /* @__PURE__ */ jsxs("div", {
    className: "jira-worklog-fields",
    children: [
      /* @__PURE__ */ jsx("input", {
        "aria-label": `Time spent on ${label}`,
        className: "jira-time",
        value: time,
        placeholder: "1h 30m",
        disabled,
        onChange: (e) => onChange({ time: e.target.value, date, comment })
      }),
      /* @__PURE__ */ jsx("input", {
        "aria-label": `Day of the work on ${label}`,
        type: "date",
        value: date,
        disabled,
        onChange: (e) => onChange({ time, date: e.target.value, comment })
      }),
      noComment ? /* @__PURE__ */ jsx("span", {
        className: "hint",
        children: "No comment: this site's MCP server logs the time without one."
      }) : /* @__PURE__ */ jsx("input", {
        "aria-label": `Comment on the work on ${label}`,
        className: "jira-comment",
        value: comment,
        placeholder: "What was done (optional)",
        disabled,
        onChange: (e) => onChange({ time, date, comment: e.target.value })
      })
    ]
  });
}
var blank = () => ({ time: "", date: dayOf(new Date), comment: "" });
function IssueView({ block }) {
  const { issue, site, can, worklogs } = block;
  const { busy, problem, setProblem, act } = useAct();
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const draft = (fields, worklogId) => ({
    site,
    key: issue.key,
    ...worklogId ? { worklogId } : {},
    ...fields
  });
  const save = async (fields, worklogId) => {
    const wrong = draftProblem(fields.time, fields.date);
    if (wrong)
      return setProblem({ error: wrong });
    if (await act(worklogId ? `save ${worklogId}` : "log", () => saveWorklog(draft(fields, worklogId), block.id))) {
      if (worklogId)
        setEditing(null);
      else
        setForm(blank());
    }
  };
  const edit = (w) => {
    setDeleting(null);
    setEditing({ id: w.id, time: sayDuration(w.seconds), date: dayStarted(w.started) || dayOf(new Date), comment: w.comment });
  };
  const remove = async (w) => {
    if (deleting !== w.id)
      return setDeleting(w.id);
    await act(`delete ${w.id}`, () => deleteWorklog(draft({ time: "", date: "", comment: "" }, w.id), block.id));
    setDeleting(null);
  };
  const own = issue.spentSeconds;
  const all = issue.totalSeconds ?? own;
  return /* @__PURE__ */ jsxs("section", {
    className: "jira-block jira-issue",
    "aria-label": `${issue.key} ${issue.summary}`,
    children: [
      /* @__PURE__ */ jsxs("header", {
        className: "jira-issue-head",
        children: [
          /* @__PURE__ */ jsxs("h3", {
            children: [
              /* @__PURE__ */ jsx("a", {
                href: issue.url,
                target: "_blank",
                rel: "noreferrer",
                children: issue.key
              }),
              " ",
              issue.summary
            ]
          }),
          /* @__PURE__ */ jsx("button", {
            className: "link",
            disabled: busy !== null,
            onClick: () => void act("refresh", () => openIssue(site, issue.key, block.id)),
            children: busy === "refresh" ? "Reading…" : "Refresh"
          })
        ]
      }),
      /* @__PURE__ */ jsxs("p", {
        className: "jira-issue-total",
        children: [
          /* @__PURE__ */ jsx("strong", {
            children: hours(all)
          }),
          " logged",
          issue.subtasks.length > 0 && /* @__PURE__ */ jsxs("span", {
            className: "hint",
            children: [
              " ",
              "— ",
              hours(own),
              " on ",
              issue.key,
              " itself, the rest on its sub-tasks"
            ]
          }),
          /* @__PURE__ */ jsxs("span", {
            className: "hint",
            children: [
              " ",
              "· ",
              issue.type,
              " · ",
              issue.status
            ]
          })
        ]
      }),
      issue.subtasks.length > 0 && /* @__PURE__ */ jsxs(Fragment2, {
        children: [
          /* @__PURE__ */ jsx("h4", {
            children: "Sub-tasks"
          }),
          /* @__PURE__ */ jsx(IssueTable, {
            site,
            issues: issue.subtasks,
            onOpen: (s, key) => void act(key, () => openIssue(s, key))
          })
        ]
      }),
      /* @__PURE__ */ jsx("h4", {
        children: "Worklogs"
      }),
      worklogs === null ? /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: "This site's MCP server has no tool that lists worklogs — choose one in Settings → Jira."
      }) : worklogs.length === 0 ? /* @__PURE__ */ jsxs("p", {
        className: "hint jira-pane-empty",
        children: [
          "Nothing logged on ",
          issue.key,
          " itself."
        ]
      }) : /* @__PURE__ */ jsx("ul", {
        className: "jira-worklogs",
        children: worklogs.map((w) => editing?.id === w.id ? /* @__PURE__ */ jsxs("li", {
          className: "jira-worklog-editing",
          children: [
            /* @__PURE__ */ jsx(WorklogFields, {
              label: `${issue.key}, worklog of ${dayStarted(w.started)}`,
              ...editing,
              onChange: (next) => setEditing({ id: w.id, ...next }),
              disabled: busy !== null
            }),
            /* @__PURE__ */ jsx("button", {
              className: "btn btn-secondary",
              disabled: busy !== null,
              onClick: () => void save(editing, w.id),
              children: busy === `save ${w.id}` ? "Saving…" : "Save"
            }),
            /* @__PURE__ */ jsx("button", {
              className: "link",
              disabled: busy !== null,
              onClick: () => setEditing(null),
              children: "Cancel"
            })
          ]
        }, w.id) : /* @__PURE__ */ jsxs("li", {
          children: [
            /* @__PURE__ */ jsx("span", {
              className: "jira-worklog-time",
              children: sayDuration(w.seconds)
            }),
            /* @__PURE__ */ jsxs("span", {
              className: "jira-worklog-what",
              children: [
                dayStarted(w.started) || "no day",
                " · ",
                w.author,
                w.comment && /* @__PURE__ */ jsxs("span", {
                  className: "hint",
                  children: [
                    " — ",
                    w.comment
                  ]
                })
              ]
            }),
            w.mine && can.edit && /* @__PURE__ */ jsx("button", {
              className: "link",
              disabled: busy !== null,
              onClick: () => edit(w),
              "aria-label": `Edit my worklog of ${sayDuration(w.seconds)} on ${dayStarted(w.started)}`,
              children: "Edit"
            }),
            w.mine && can.remove && /* @__PURE__ */ jsx("button", {
              className: "link jira-danger",
              disabled: busy !== null,
              onClick: () => void remove(w),
              "aria-label": `Delete my worklog of ${sayDuration(w.seconds)} on ${dayStarted(w.started)}`,
              children: busy === `delete ${w.id}` ? "Deleting…" : deleting === w.id ? "Delete it from Jira?" : "Delete"
            })
          ]
        }, w.id))
      }),
      can.add ? /* @__PURE__ */ jsxs("form", {
        className: "jira-log-form",
        onSubmit: (e) => {
          e.preventDefault();
          save(form);
        },
        children: [
          /* @__PURE__ */ jsx(WorklogFields, {
            label: issue.key,
            ...form,
            onChange: setForm,
            disabled: busy !== null,
            noComment: can.comment === false
          }),
          /* @__PURE__ */ jsx("button", {
            className: "btn btn-secondary",
            type: "submit",
            disabled: busy !== null || !form.time.trim(),
            children: busy === "log" ? "Logging…" : `Log on ${issue.key}`
          })
        ]
      }) : /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: "This site's MCP server has no tool that adds a worklog — choose one in Settings → Jira."
      }),
      /* @__PURE__ */ jsx(Refusal, {
        problem
      }),
      /* @__PURE__ */ jsx(Foot, {
        site,
        when: block.asOf
      })
    ]
  });
}
var PROPOSAL_VERB = { add: "Log", edit: "Change", delete: "Delete" };
function ProposalView({ block }) {
  const { draft, action } = block;
  const { busy, problem, setProblem, act } = useAct();
  const [fields, setFields] = useState({ time: draft.time, date: draft.date, comment: draft.comment });
  const open = block.state === "open";
  const confirm = () => {
    if (action !== "delete") {
      const wrong = draftProblem(fields.time, fields.date);
      if (wrong)
        return setProblem({ error: wrong });
    }
    act("confirm", () => confirmProposal(block.id, fields));
  };
  const title = action === "add" ? `Log time on ${draft.key}` : action === "edit" ? `Change a worklog on ${draft.key}` : `Delete a worklog on ${draft.key}`;
  return /* @__PURE__ */ jsxs("section", {
    className: `jira-block jira-proposal jira-proposal-${block.state}`,
    "aria-label": title,
    children: [
      /* @__PURE__ */ jsx("h3", {
        children: title
      }),
      /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: block.summary
      }),
      block.was && /* @__PURE__ */ jsxs("p", {
        className: "hint",
        children: [
          "As it is now: ",
          block.was.time,
          " on ",
          block.was.date,
          block.was.comment && ` — ${block.was.comment}`
        ]
      }),
      action === "delete" ? null : open ? /* @__PURE__ */ jsx(WorklogFields, {
        label: draft.key,
        ...fields,
        onChange: setFields,
        disabled: busy !== null,
        noComment: block.noComment === true
      }) : /* @__PURE__ */ jsxs("p", {
        children: [
          draft.time,
          " on ",
          draft.date,
          draft.comment && ` — ${draft.comment}`
        ]
      }),
      open ? /* @__PURE__ */ jsxs("div", {
        className: "jira-proposal-buttons",
        children: [
          /* @__PURE__ */ jsx("button", {
            className: action === "delete" ? "btn btn-danger" : "btn btn-primary",
            disabled: busy !== null,
            onClick: confirm,
            children: busy === "confirm" ? "Writing…" : `${PROPOSAL_VERB[action]} in Jira`
          }),
          /* @__PURE__ */ jsx("button", {
            className: "link",
            disabled: busy !== null,
            onClick: () => void act("dismiss", () => dismissProposal(block.id)),
            children: "Dismiss"
          }),
          /* @__PURE__ */ jsx("span", {
            className: "hint",
            children: "Nothing is written until you press the button."
          })
        ]
      }) : /* @__PURE__ */ jsx("p", {
        className: "jira-proposal-state",
        children: block.state === "done" ? `${block.result ?? "Written"}.` : block.state === "dismissed" ? "Dismissed — nothing was written." : "Expired when the app restarted — nothing was written. Ask again."
      }),
      /* @__PURE__ */ jsx(Refusal, {
        problem
      }),
      /* @__PURE__ */ jsx(Foot, {
        site: draft.site,
        when: block.asOf
      })
    ]
  });
}
function changeProblem(changes, values) {
  const left = changes.filter((c) => (values[c.name] ?? "").trim());
  if (left.length === 0)
    return "Nothing is left to change — dismiss the card instead.";
  for (const c of left) {
    if (!c.json)
      continue;
    try {
      JSON.parse(values[c.name]);
    } catch (e) {
      return `${c.name} is not JSON: ${e.message}`;
    }
  }
  return null;
}
var rowsOf = (value) => Math.min(12, Math.max(1, value.split(`
`).length));
function ChangeView({ block }) {
  const { busy, problem, setProblem, act } = useAct();
  const [values, setValues] = useState(() => Object.fromEntries(block.changes.map((c) => [c.name, c.value])));
  const open = block.state === "open";
  const confirm = () => {
    const wrong = changeProblem(block.changes, values);
    if (wrong)
      return setProblem({ error: wrong });
    act("confirm", () => confirmProposal(block.id, { changes: values }));
  };
  const title = `Change ${block.key}`;
  return /* @__PURE__ */ jsxs("section", {
    className: `jira-block jira-proposal jira-proposal-${block.state}`,
    "aria-label": title,
    children: [
      /* @__PURE__ */ jsx("h3", {
        children: title
      }),
      /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: block.summary
      }),
      /* @__PURE__ */ jsx("dl", {
        className: "jira-change",
        children: block.changes.map((c) => /* @__PURE__ */ jsxs("div", {
          children: [
            /* @__PURE__ */ jsx("dt", {
              children: c.name
            }),
            /* @__PURE__ */ jsx("dd", {
              children: open ? /* @__PURE__ */ jsx("textarea", {
                "aria-label": `${c.name} of the change to ${block.key}`,
                className: c.json ? "jira-change-json" : undefined,
                rows: rowsOf(values[c.name] ?? ""),
                spellCheck: !c.json,
                value: values[c.name] ?? "",
                disabled: busy !== null,
                onChange: (e) => setValues({ ...values, [c.name]: e.target.value })
              }) : /* @__PURE__ */ jsx("pre", {
                className: c.json ? "jira-change-json" : undefined,
                children: c.value
              })
            })
          ]
        }, c.name))
      }),
      open ? /* @__PURE__ */ jsxs("div", {
        className: "jira-proposal-buttons",
        children: [
          /* @__PURE__ */ jsx("button", {
            className: "btn btn-primary",
            disabled: busy !== null,
            onClick: confirm,
            children: busy === "confirm" ? "Writing…" : "Change in Jira"
          }),
          /* @__PURE__ */ jsx("button", {
            className: "link",
            disabled: busy !== null,
            onClick: () => void act("dismiss", () => dismissProposal(block.id)),
            children: "Dismiss"
          }),
          /* @__PURE__ */ jsx("span", {
            className: "hint",
            children: "Nothing is written until you press the button."
          })
        ]
      }) : /* @__PURE__ */ jsx("p", {
        className: "jira-proposal-state",
        children: block.state === "done" ? `${block.result ?? "Written"}.` : block.state === "dismissed" ? "Dismissed — nothing was written." : "Expired when the app restarted — nothing was written. Ask again."
      }),
      /* @__PURE__ */ jsx(Refusal, {
        problem
      }),
      /* @__PURE__ */ jsx(Foot, {
        site: block.site,
        when: block.asOf
      })
    ]
  });
}
function NoteView({ block }) {
  if (block.tone === "error")
    return /* @__PURE__ */ jsx(FailureLine, {
      service: "Jira",
      error: block.text,
      details: block.details ?? null
    });
  return /* @__PURE__ */ jsx("p", {
    className: "jira-note",
    children: block.text
  });
}
function BlockView({ block }) {
  switch (block.kind) {
    case "issues":
      return /* @__PURE__ */ jsx(IssuesView, {
        block
      });
    case "issue":
      return /* @__PURE__ */ jsx(IssueView, {
        block
      });
    case "proposal":
      return /* @__PURE__ */ jsx(ProposalView, {
        block
      });
    case "change":
      return /* @__PURE__ */ jsx(ChangeView, {
        block
      });
    case "note":
      return /* @__PURE__ */ jsx(NoteView, {
        block
      });
    default:
      return /* @__PURE__ */ jsxs("p", {
        className: "hint",
        children: [
          "A view this version of the Jira plugin cannot show (",
          String(block.kind),
          ")."
        ]
      });
  }
}

// plugins/jira/src/ui/pane/JiraPane.tsx
var WORKING = {
  show_my_issues: "Reading your open issues…",
  find_issues: "Searching Jira…",
  show_issue: "Reading the issue…",
  propose_worklog: "Reading the issue for a worklog…",
  propose_worklog_edit: "Reading the worklog…",
  propose_worklog_delete: "Reading the worklog…",
  read_issue: "Reading the issue's fields…",
  find_fields: "Looking up Jira's fields…",
  propose_issue_change: "Reading the issue for a change…"
};
var modelLabel = (m) => `${m.model}${m.remote ? " (not on this device)" : ""}`;
function MineView({ site, mine }) {
  const [problem, setProblem] = useState(null);
  return /* @__PURE__ */ jsxs("section", {
    className: "jira-block jira-mine",
    "aria-label": `My open issues on ${site.base}`,
    children: [
      /* @__PURE__ */ jsxs("header", {
        className: "jira-issue-head",
        children: [
          /* @__PURE__ */ jsx("h3", {
            children: "My open issues"
          }),
          /* @__PURE__ */ jsxs("span", {
            className: "hint",
            children: [
              site.base,
              site.user && ` · ${site.user}`
            ]
          }),
          site.can.list && /* @__PURE__ */ jsx("button", {
            className: "link",
            disabled: !!mine && "loading" in mine,
            onClick: () => void loadMine(site.base),
            children: "Refresh"
          })
        ]
      }),
      site.problem ? /* @__PURE__ */ jsx("p", {
        className: "error",
        children: site.problem
      }) : !site.can.list ? /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: "This site's MCP server has no tool that searches issues — choose one in Settings → Jira."
      }) : !mine || ("loading" in mine) ? /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: "Reading Jira…"
      }) : ("error" in mine) ? /* @__PURE__ */ jsx(FailureLine, {
        service: "Jira",
        error: mine.error,
        details: mine.details ?? null
      }) : /* @__PURE__ */ jsx(IssueTable, {
        site: site.base,
        issues: mine.block.issues,
        onOpen: (base, key) => {
          setProblem(null);
          openIssue(base, key).then((refused) => setProblem(refused?.error ?? null));
        }
      }),
      problem && /* @__PURE__ */ jsx("p", {
        className: "error",
        children: problem
      })
    ]
  });
}
function ThreadItemView({ item }) {
  switch (item.kind) {
    case "user":
      return /* @__PURE__ */ jsx("p", {
        className: "jira-said",
        children: item.text
      });
    case "text":
      return item.text ? /* @__PURE__ */ jsx("p", {
        className: "jira-answer",
        children: item.text
      }) : null;
    case "block":
      return /* @__PURE__ */ jsx(BlockView, {
        block: item.block
      });
    case "error":
      return /* @__PURE__ */ jsx(FailureLine, {
        service: "The model's server",
        error: item.text,
        details: item.details ?? null
      });
    default:
      return null;
  }
}
function Composer({ pane, onOpenSettings }) {
  const [text, setText] = useState("");
  const none = pane.models.length === 0;
  const picked = pane.models.find((m) => m.id === pane.model);
  const send = () => {
    if (none || pane.asking || !text.trim())
      return;
    ask(text);
    setText("");
  };
  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };
  return /* @__PURE__ */ jsx("div", {
    className: "jira-composer",
    children: /* @__PURE__ */ jsxs("div", {
      className: "jira-composer-box",
      "data-disabled": none ? "" : undefined,
      children: [
        /* @__PURE__ */ jsx("textarea", {
          "aria-label": "Message to the model",
          rows: 2,
          value: text,
          disabled: none,
          placeholder: none ? "Set up a model in Settings → Jira to ask in words" : "Ask about your issues, or to log time — “2h on ABC-12 for yesterday”",
          onChange: (e) => setText(e.target.value),
          onKeyDown: onKey
        }),
        /* @__PURE__ */ jsxs("div", {
          className: "jira-composer-bar",
          children: [
            none ? /* @__PURE__ */ jsx("button", {
              className: "link",
              onClick: onOpenSettings,
              children: "Set up a model in Settings → Jira"
            }) : /* @__PURE__ */ jsx("select", {
              "aria-label": "The model that is asked",
              value: pane.model ?? "",
              onChange: (e) => pickModel(e.target.value),
              disabled: pane.asking,
              children: pane.models.map((m) => /* @__PURE__ */ jsx("option", {
                value: m.id,
                children: modelLabel(m)
              }, m.id))
            }),
            picked?.remote && /* @__PURE__ */ jsxs("span", {
              className: "hint",
              children: [
                "What you ask, and the issues it is shown, go to ",
                new URL(picked.baseUrl).host,
                "."
              ]
            }),
            /* @__PURE__ */ jsx("span", {
              className: "jira-composer-gap"
            }),
            pane.asking ? /* @__PURE__ */ jsx("button", {
              className: "btn btn-secondary",
              onClick: stopAsking,
              children: "Stop"
            }) : /* @__PURE__ */ jsx("button", {
              className: "btn btn-primary",
              disabled: none || !text.trim(),
              onClick: send,
              children: "Send"
            })
          ]
        })
      ]
    })
  });
}
function JiraPane({ app }) {
  const pane = usePane();
  const end = useRef(null);
  useEffect(() => {
    loadPane();
  }, []);
  const size = pane.items.length;
  const last = pane.items[size - 1];
  const tail = last?.kind === "text" ? last.text.length : 0;
  useEffect(() => {
    if (size > 0)
      end.current?.scrollIntoView({ block: "end" });
  }, [size, tail, pane.working]);
  if (pane.loaded === "off")
    return /* @__PURE__ */ jsx("p", {
      className: "hint jira-pane-off",
      children: pane.problem ?? "The Jira tab is not available here."
    });
  return /* @__PURE__ */ jsxs("div", {
    className: "jira-pane",
    children: [
      /* @__PURE__ */ jsxs("div", {
        className: "jira-thread",
        children: [
          pane.loaded === false && /* @__PURE__ */ jsx("p", {
            className: "hint",
            children: "Reading Jira…"
          }),
          pane.problem && /* @__PURE__ */ jsx("p", {
            className: "error",
            children: pane.problem
          }),
          pane.loaded === true && pane.sites.length === 0 && !pane.problem && /* @__PURE__ */ jsxs("p", {
            className: "jira-pane-empty",
            children: [
              "No Jira site yet.",
              " ",
              /* @__PURE__ */ jsx("button", {
                className: "link",
                onClick: app.openSettings,
                children: "Add one in Settings → Jira"
              }),
              ", with its MCP server."
            ]
          }),
          pane.sites.map((site) => /* @__PURE__ */ jsx(MineView, {
            site,
            mine: pane.mine[site.base]
          }, site.base)),
          pane.items.map((item) => /* @__PURE__ */ jsx(ThreadItemView, {
            item
          }, item.id)),
          pane.asking && /* @__PURE__ */ jsx("p", {
            className: "hint jira-working",
            children: pane.working ? WORKING[pane.working] ?? "Reading Jira…" : "The model is answering…"
          }),
          /* @__PURE__ */ jsx("div", {
            ref: end
          })
        ]
      }),
      /* @__PURE__ */ jsx(Composer, {
        pane,
        onOpenSettings: app.openSettings
      })
    ]
  });
}
function abilities(site) {
  if (site.problem)
    return site.problem;
  const { can } = site;
  if (!can.list && !can.read)
    return "no tool for hours";
  const writes = [can.add && "log", can.edit && "edit", can.remove && "delete"].filter(Boolean);
  const hours = writes.length ? `hours: read, ${writes.join(", ")}` : "hours: read only";
  return can.change ? `${hours} · issues: change, in the chat` : hours;
}
function JiraSidebar({ app }) {
  const pane = usePane();
  useEffect(() => {
    if (paneNeedsLoad(pane))
      loadPane();
  }, []);
  const clear = async () => {
    if (await app.confirm({ title: "Start a new chat?", body: "The conversation kept on this device is forgotten. Nothing changes in Jira.", confirmLabel: "New chat", danger: false })) {
      newChat();
    }
  };
  return /* @__PURE__ */ jsxs("div", {
    className: "jira-sidebar",
    children: [
      /* @__PURE__ */ jsx("button", {
        className: "btn btn-secondary",
        disabled: pane.items.length === 0,
        onClick: () => void clear(),
        children: "New chat"
      }),
      /* @__PURE__ */ jsx("h4", {
        children: "Sites"
      }),
      pane.sites.length === 0 ? /* @__PURE__ */ jsx("p", {
        className: "hint",
        children: "None yet."
      }) : /* @__PURE__ */ jsx("ul", {
        children: pane.sites.map((site) => /* @__PURE__ */ jsxs("li", {
          children: [
            /* @__PURE__ */ jsx("strong", {
              children: new URL(site.base).host
            }),
            /* @__PURE__ */ jsxs("span", {
              className: "hint",
              children: [
                site.user && `${site.user} · `,
                abilities(site)
              ]
            })
          ]
        }, site.base))
      }),
      /* @__PURE__ */ jsx("button", {
        className: "link",
        onClick: app.openSettings,
        children: "Sites and models…"
      })
    ]
  });
}
var paneNeedsLoad = (pane) => pane.loaded === false;

// plugins/jira/src/ui/styles.ts
var JIRA_CSS = `
.jira-pane {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  font-size: 0.8125rem;
}

.jira-thread {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.jira-thread > * {
  width: 100%;
  max-width: 54rem;
  margin: 0 auto;
}

.jira-pane-off {
  padding: 1rem;
}

.jira-block {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-1);
  padding: 0.75rem 0.9rem;
}

.jira-block h3 {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
}

.jira-block h4 {
  margin: 0.75rem 0 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-2);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.jira-issue-head {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
}

.jira-issue-head h3 {
  flex: 1;
  min-width: 0;
}

.jira-issue-total {
  margin: 0.4rem 0 0;
}

.jira-issue-total strong {
  font-size: 1.125rem;
}

.jira-issues {
  width: 100%;
  margin-top: 0.4rem;
  border-collapse: collapse;
}

.jira-issues th {
  text-align: left;
  font-weight: 500;
  color: var(--text-2);
  padding: 0.2rem 0.5rem 0.2rem 0;
  border-bottom: 1px solid var(--border);
}

.jira-issues td {
  padding: 0.3rem 0.5rem 0.3rem 0;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
}

.jira-issues td:first-child {
  white-space: nowrap;
}

.jira-issues tr:last-child td {
  border-bottom: none;
}

.jira-issues .jira-num {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  padding-right: 0;
}

.jira-worklogs {
  list-style: none;
  margin: 0;
  padding: 0;
}

.jira-worklogs li {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  padding: 0.25rem 0;
  border-bottom: 1px solid var(--border);
}

.jira-worklogs li:last-child {
  border-bottom: none;
}

.jira-worklog-time {
  min-width: 4.5rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.jira-worklog-what {
  flex: 1;
  min-width: 0;
}

.jira-log-form,
.jira-worklog-editing,
.jira-proposal-buttons {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.6rem;
}

.jira-worklog-fields {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 0.4rem;
  min-width: 0;
}

.jira-worklog-fields input {
  height: 1.75rem;
  padding: 0 0.5rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--text-1);
  font: inherit;
}

.jira-worklog-fields .jira-time {
  width: 6rem;
}

.jira-worklog-fields .jira-comment {
  flex: 1;
  min-width: 10rem;
}

.jira-danger,
button.link.jira-danger {
  color: var(--danger-fg);
}

.jira-proposal {
  border-color: var(--accent);
}

.jira-proposal-done,
.jira-proposal-dismissed,
.jira-proposal-expired {
  border-color: var(--border);
}

.jira-proposal-state {
  margin: 0.5rem 0 0;
  color: var(--text-2);
}

.jira-proposal-done .jira-proposal-state {
  color: var(--status-published, var(--text-1));
}

.jira-change {
  display: grid;
  gap: 0.5rem;
  margin: 0.6rem 0 0;
}

.jira-change dt {
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 0.75rem;
  color: var(--text-2);
}

.jira-change dd {
  margin: 0.15rem 0 0;
}

.jira-change textarea,
.jira-change pre {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin: 0;
  padding: 0.35rem 0.5rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--text-1);
  font: inherit;
  line-height: 1.4;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.jira-change textarea {
  resize: vertical;
}

.jira-change pre {
  border-color: var(--border);
  background: transparent;
}

.jira-change .jira-change-json {
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 0.75rem;
}

.jira-block-foot {
  margin: 0.6rem 0 0;
  font-size: 0.75rem;
}

.jira-said {
  align-self: flex-end;
  width: auto;
  max-width: min(40rem, 85%);
  margin: 0 0 0 auto;
  padding: 0.45rem 0.75rem;
  border-radius: var(--radius-md);
  background: var(--accent-soft);
  white-space: pre-wrap;
}

.jira-thread > .jira-said {
  width: auto;
  margin-right: max(0px, calc((100% - 54rem) / 2));
}

.jira-answer,
.jira-note {
  margin-top: 0;
  margin-bottom: 0;
  white-space: pre-wrap;
  line-height: 1.5;
}

.jira-composer {
  padding: 0.6rem 1rem 0.8rem;
  border-top: 1px solid var(--border);
}

.jira-composer-box {
  max-width: 54rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg, 10px);
  background: var(--surface-2);
}

.jira-composer-box:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--ring);
}

.jira-composer-box[data-disabled] {
  background: var(--surface-1);
}

.jira-composer textarea {
  width: 100%;
  max-height: 40vh;
  padding: 0.6rem 0.75rem 0.3rem;
  border: none;
  background: transparent;
  color: var(--text-1);
  font: inherit;
  line-height: 1.45;
  resize: none;
}

.jira-composer textarea:focus {
  outline: none;
}

.jira-composer-bar {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.3rem 0.5rem 0.45rem 0.75rem;
}

.jira-composer-bar select {
  max-width: 18rem;
  height: 1.6rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-2);
  font: inherit;
}

.jira-composer-gap {
  flex: 1;
}

.jira-sidebar {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.75rem;
  font-size: 0.8125rem;
}

.jira-sidebar h4 {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  color: var(--text-2);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.jira-sidebar ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.4rem;
}

.jira-sidebar li {
  display: grid;
}

.jira-models li {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
}

.jira-models li > span:first-child {
  flex: 1;
  min-width: 0;
}

.jira-mcp-hours {
  display: grid;
  grid-template-columns: max-content minmax(0, 20rem);
  gap: 0.2rem 0.6rem;
  align-items: center;
  margin-top: 0.3rem;
}
`;

// plugins/jira/src/client.tsx
var ID = "jira";
var PATH = "/jira";
var JiraIcon = forwardRef(({ size = 16, ...props }, ref) => /* @__PURE__ */ jsxs("svg", {
  ref,
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  ...props,
  children: [
    /* @__PURE__ */ jsx("rect", {
      x: "3",
      y: "4",
      width: "18",
      height: "16",
      rx: "2"
    }),
    /* @__PURE__ */ jsx("path", {
      d: "M7 9h4M7 13h3"
    }),
    /* @__PURE__ */ jsx("circle", {
      cx: "16",
      cy: "13",
      r: "3"
    }),
    /* @__PURE__ */ jsx("path", {
      d: "M16 11.6V13l1 .7"
    })
  ]
}));
var jiraTab = {
  id: ID,
  title: "Jira",
  icon: JiraIcon,
  order: 750,
  route: {
    match: (pathname) => pathname === PATH ? {} : null,
    path: () => PATH,
    key: () => ID,
    title: () => "Jira",
    home: {}
  },
  Sidebar: JiraSidebar,
  Pane: JiraPane,
  subscribe: paneStore.subscribe
};
async function paneRefused() {
  try {
    return (await fetch("/api/jira/pane/thread")).status === 403;
  } catch {
    return false;
  }
}
var plugin = {
  name: ID,
  inject: ["settings", "tabs"],
  apply(ctx, config) {
    const { demo } = config ?? {};
    ctx.effect(() => ctx.need("settings").add({
      id: ID,
      title: "Jira",
      hint: "Jira through its MCP server, signed in to at the browser: issues read into a new feature from a folder's ⋯ menu, and the Jira tab's logged hours and chat. Kept on this device.",
      order: 750,
      when: ({ demo, hosted }) => !demo && !hosted,
      Component: JiraSettings
    }));
    if (demo)
      return;
    ctx.effect(() => () => paneStore.reset());
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = ID;
        style.textContent = JIRA_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    const tabs = ctx.need("tabs");
    ctx.effect(() => {
      let off = tabs.add(jiraTab);
      const withdraw = () => {
        const done = off?.();
        off = null;
        return done;
      };
      paneRefused().then((refused) => {
        if (refused)
          withdraw();
      });
      return withdraw;
    });
  }
};
var client_default2 = plugin;
export {
  client_default2 as default,
  jiraTab
};

//# debugId=34C57B678704DA4864756E2164756E21
//# sourceMappingURL=client.js.map
