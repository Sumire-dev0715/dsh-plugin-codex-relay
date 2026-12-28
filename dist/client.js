window.__ModuleLoader__.load({id:"dsh-plugin-codex-relay",factory:require=>{const module={exports:{}};const exports=module.exports;
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ui/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// ui/dot.tsx
var React5 = __toESM(require("react"), 1);

// src/cloud.js
var repository = "Sumire-dev0715/dsh-plugin-codex-relay";
var tag = "v0.7.0";
var digest = "c4fd2382883a996efa7ec5a87d4507991099147f6e99437ac0425fe0afdbca49";
var file = "skills/dsh-remote-tools/client.py";
var download = `https://raw.githubusercontent.com/${repository}/refs/tags/${tag}/${file}`;
var client = "/workspace/.dsh-codex-relay/client.py";
var health = `python3 -I ${client} health`;
var prepare = [
  `从公库 ${repository} 的 ${tag} 获取 ${file}，仅用于本次云端任务。`,
  `校验 SHA-256 必须等于 ${digest}。先检查 ${client}，匹配则复用。`,
  `否则从已检出的工具仓库取该文件，或仅下载 ${download} 到临时文件。`,
  `校验通过后才可放入 ${client}（按需创建目录，拒绝符号链接）。不要修改仓库或云环境配置。`,
  `下载失败或校验不符请停止并通知 Dot，禁止执行未校验的文件。验证后执行 ${health}。`
].join("\n");

// src/dot/core.js
var efforts = ["Low", "Medium", "High", "XHigh", "Max", "Ultra", "Persistent"];
function normalizeEffort(value) {
  const index = ["低", "中", "高", "超高"].indexOf(value);
  return index < 0 ? value : efforts[index];
}
var isAstra = (model) => /^(?:gpt[- ]?)?6\.3[ -]+astra$/i.test(model.trim());

// ui/letter.js
var generatedSubject = /\[(?:DSH-[a-f0-9]+|Dot)\] [a-f0-9]{32}/i;
var metadata = /^(?:任务(?:名称|名|\s*ID)|(?:任务|对话)?链接)\s*[：:]\s*(?:DSH-\S+|[a-f\d-]{16,}|https:\/\/chatgpt\.com\/\S+)$/i;
function replyText(raw) {
  const lines = raw.split("\n");
  const end = lines.findIndex((line, i) => /^(?:由\s*ChatGPT\s*中的个人助理\s*dot\s*发送[。.]?|On .+ wrote:|[在于].+写道[：:])$/i.test(line.trim()) || i > 0 && !lines[i - 1].trim() && /^>/.test(line) && /^>/.test(lines[i + 1]));
  const reply = end < 0 ? lines : lines.slice(0, end);
  if (end >= 0) {
    while (reply.length && /^(?:---?)?$/.test(reply.at(-1).trim())) reply.pop();
  }
  return reply.filter((line) => !metadata.test(line.trim())).join("\n").trim().replace(/\n{3,}/g, "\n\n");
}
function readLetter(mail) {
  const raw = mail.body.replace(/\r\n?/g, "\n").trim();
  const body = replyText(raw);
  const subject = generatedSubject.test(mail.subject) ? "" : mail.subject?.trim();
  const first = body.split("\n", 1)[0];
  const stopped = /^(?:本次)?任务(?:已(?:按要求)?停止|执行失败|已失败|已终止)(?:[。！!，,：:\s]|$)/.test(first);
  const missing = stopped && body.split("\n").some((line) => line.includes(client) && /缺少|找不到|缺失|不存在/.test(line));
  const summary = missing ? "任务已停止，云环境缺少 client.py" : first;
  return {
    ...mail,
    subject,
    title: subject || summary || "查看邮件",
    body: body || raw,
    original: body && body !== raw ? mail.body : "",
    notice: stopped ? summary.slice(0, 120) : "",
    hint: missing ? "请检查云任务能否读取公开工具仓库或访问 raw.githubusercontent.com，再发送追问。" : ""
  };
}

// ui/guide.tsx
var React = __toESM(require("react"), 1);
var copyKey = 'clip.exe < "$HOME/.config/dsh-remote-tools/access.key"';
var urlPattern = /^https:\/\/[a-z\d-]+\.[a-z\d-]+\.ts\.net$/i;
function Copy({ text, children }) {
  const [result, set] = React.useState("");
  React.useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => set(""), 2500);
    return () => clearTimeout(timer);
  }, [result]);
  return /* @__PURE__ */ React.createElement("button", { type: "button", disabled: !text, onClick: async () => {
    try {
      await navigator.clipboard.writeText(text);
      set("已复制");
    } catch {
      set("请手动复制");
    }
  } }, result || children);
}
function Guide() {
  const [input, edit] = React.useState("");
  const url = input.trim().replace(/\/$/, "");
  const valid = urlPattern.test(url);
  return /* @__PURE__ */ React.createElement("details", { className: "relay-guide" }, /* @__PURE__ */ React.createElement("summary", null, "首次连接 · 配置 Codex 云环境"), /* @__PURE__ */ React.createElement("section", null, /* @__PURE__ */ React.createElement("style", null, `
        .relay-guide{padding:12px 0}
        .relay-guide summary{cursor:pointer;font-weight:600}
        .relay-guide summary:hover{color:#5681eb}
        .relay-guide code{overflow-wrap:anywhere}
      `), /* @__PURE__ */ React.createElement("b", null, "1　工具仓库"), /* @__PURE__ */ React.createElement("small", null, "新聊天会请 Dot 指定 ", repository, "。Codex 从 ", tag, " 获取客户端并校验，无需编辑云环境脚本。"), /* @__PURE__ */ React.createElement("b", null, "2　连接 Tailscale"), /* @__PURE__ */ React.createElement("small", null, "本机和云环境加入同一私有网络。用 Serve 将 HTTPS 443 转到 127.0.0.1:18765。保留已有路由，不要转发 DSH Web 或使用 Funnel。"), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("code", null, "DSH_REMOTE_URL"), /* @__PURE__ */ React.createElement(Copy, { text: "DSH_REMOTE_URL" }, "复制变量名")), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("label", null, "环境变量值", /* @__PURE__ */ React.createElement(
    "input",
    {
      "aria-label": "Tailscale HTTPS 地址",
      value: input,
      onChange: (e) => edit(e.target.value),
      placeholder: "https://机器名.网络名.ts.net"
    }
  )), /* @__PURE__ */ React.createElement(Copy, { text: valid ? url : "" }, "复制地址")), input && !valid && /* @__PURE__ */ React.createElement("small", null, "请粘贴 Serve 的完整 HTTPS 地址，不含端口和路径。"), /* @__PURE__ */ React.createElement("b", null, "3　设置 HTTP 密钥"), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("code", null, "DSH_REMOTE_KEY"), /* @__PURE__ */ React.createElement(Copy, { text: "DSH_REMOTE_KEY" }, "复制密钥名")), /* @__PURE__ */ React.createElement("small", null, "限制为 ", valid ? url : "你的 Serve 主机", "，可选时再限定 POST /v1/。在本机 WSL 运行下方命令，将剪贴板内容直接粘贴到 HTTP 密钥框。不要粘贴给 Dot。"), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("code", null, copyKey), /* @__PURE__ */ React.createElement(Copy, { text: copyKey }, "复制 WSL 命令")), /* @__PURE__ */ React.createElement("b", null, "4　验证连接"), /* @__PURE__ */ React.createElement("small", null, "授权临时项目后，点「新聊天 → 填入连接测试」并发送。也可复制检查要求，直接在 Codex 云任务中使用。"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Copy, { text: prepare + "\n只检查连接，回复版本和授权有效期，不读写本机项目文件。" }, "复制检查要求"))));
}

// ui/panel.tsx
var React2 = __toESM(require("react"), 1);
var css = `
.insp-panel{font-size:14px;line-height:1.55;max-width:760px;margin:auto;padding:0 0 24px;overflow-wrap:anywhere;color:inherit;--line:color-mix(in srgb,currentColor 14%,transparent);--fill:color-mix(in srgb,currentColor 4%,transparent)}
.insp-panel *{box-sizing:border-box}
.insp-panel header,.insp-panel .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.insp-panel header{justify-content:space-between}
.insp-panel h2,.insp-panel h3{margin:0;font-weight:600}
.insp-panel h2{font-size:20px}.insp-panel h3{font-size:15px}
.insp-panel small{opacity:.75;font-size:12px;overflow-wrap:anywhere;display:block}
.insp-panel section{grid-template-columns:minmax(0,1fr);border:1px solid var(--line);padding:16px;border-radius:14px;margin-top:14px;display:grid;gap:12px}
.insp-panel input:not([type=checkbox]),.insp-panel select,.insp-panel textarea,.insp-panel button{color:inherit;font:inherit;border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--fill);width:100%;min-width:0}
.insp-panel option{color:CanvasText;background:Canvas}
.insp-panel .row>label:not(.tick){flex:1;min-width:125px}
.insp-panel button{width:auto;cursor:pointer}.insp-panel button:hover{border-color:currentColor}
.insp-panel .path-field{position:relative;display:flex;align-items:center}
.insp-panel .path-field input{padding-right:44px}
.insp-panel .path-field button{position:absolute;right:4px;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border-color:transparent;border-radius:6px;background:transparent;opacity:.8}
.insp-panel .path-field button:hover{background:var(--fill);border-color:var(--line);opacity:1}
.insp-panel .primary{background:#2463d4;color:white;border-color:transparent}
.insp-panel .stop{color:#d44747}
.insp-panel .command-log{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;max-height:240px;overflow:auto;background:var(--fill);padding:12px;border-radius:8px;font:13px/1.55 monospace}
.insp-panel .tick{display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.insp-panel .tick input{appearance:auto;accent-color:#2463d4;width:16px;height:16px}
.insp-panel footer{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:14px 0;overflow-wrap:anywhere}
.insp-panel button:disabled{opacity:.45;cursor:default}
.insp-panel .flag{border-radius:50px;background:var(--fill);font-size:13px;padding:4px 12px}
.insp-panel .live{background:#167553;color:white}
.insp-panel summary{cursor:pointer}
.insp-panel .model-list{display:grid;gap:8px}
.insp-panel .model-row{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--fill);min-width:0}
.insp-panel .model-row .name{flex:1;min-width:0;overflow-wrap:anywhere;font-weight:500}
.insp-panel .session-list{display:grid;gap:8px}
.insp-panel .session-list.expanded{max-height:320px;overflow:auto}
.insp-panel .session-row{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--fill);min-width:0}
.insp-panel .session-row .meta{flex:1;min-width:0;display:grid;gap:1px}
.insp-panel .session-row .title{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.insp-panel .session-row small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.insp-panel .badge{border-radius:50px;background:var(--line);font-size:12px;padding:2px 9px;white-space:nowrap}
.insp-panel .icon-btn{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border-color:transparent;border-radius:7px;background:transparent;opacity:.75}
.insp-panel .icon-btn:hover{border-color:var(--line);background:var(--fill);opacity:1}
.insp-panel .icon-btn.danger{color:#d44747}
.insp-panel .modal{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(0,0,0,.48)}
.insp-panel .modal-card{display:grid;gap:12px;width:min(520px,100%);max-height:min(80vh,640px);padding:18px;border:1px solid var(--line);border-radius:14px;background:Canvas;color:CanvasText;box-shadow:0 18px 60px rgba(0,0,0,.35)}
.insp-panel .modal-card header{padding:0}
.insp-panel .modal-card footer{padding:0}
.insp-panel .modal-list{display:grid;gap:8px;max-height:45vh;overflow:auto}
.insp-panel .choice{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;border-radius:10px}
.insp-panel .choice:disabled{opacity:.55}
.insp-panel .choice .choice-main{display:grid;gap:1px;min-width:0;text-align:left}
.insp-panel .choice .choice-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;
var errors = {
  local_web_required: "请用本机 localhost 或 127.0.0.1 打开 DSH Web。",
  command_not_found: "这条命令已结束或授权已更换。",
  stale_grant: "授权已更换，请刷新面板。",
  bad_models: "模型请填写 供应商标识/模型标识。",
  check_chromium_path: "请核对 WSL 中 Chromium 的路径。",
  choose_project_directory: "请填写存在的 WSL 项目绝对路径。",
  provider_unavailable: "没有找到对应的供应商，请先在 DSH「模型」中配置，或修改供应商标识。",
  session_unavailable: "会话不可用。确认它已在本机加载、权限和模型都在允许范围内。",
  agent_disabled: "请先开启 Agent 委派授权。"
};
async function api(action, data = {}) {
  const r = await fetch("/insp-remote-tools/control", {
    method: "POST",
    credentials: "same-origin",
    redirect: "error",
    headers: { "X-Insp-Panel": "1", "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...data })
  });
  const j = await r.json();
  if (!r.ok) throw Error(errors[j.error] ?? j.error ?? "操作失败");
  return j;
}
var defaultModel = "opencode-go/deepseek-v4.1-flash";
var sessionIdsOf = (agent) => Array.from(
  /* @__PURE__ */ new Set([...agent?.sessions ?? [], ...agent?.existing ? [agent.existing] : []])
);
function RunningCommand({ job, onStop, busy }) {
  const [expanded, expand] = React2.useState(false);
  const [log, show] = React2.useState("");
  const seconds = Math.max(0, Math.floor((Date.now() - job.startedAt) / 1e3));
  const elapsed = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  const stopping = job.status === "stopping";
  React2.useEffect(() => {
    if (!expanded) return;
    let live = true;
    let cursor = 0;
    let text = "";
    let cropped = false;
    let timer;
    async function refresh() {
      try {
        const page = await api("command-log", { id: job.id, cursor });
        if (!live) return;
        cursor = page.next;
        text += page.log;
        cropped ||= page.truncated || text.length > 16384;
        text = text.slice(-16384);
        show((cropped ? "… 仅显示最近输出\n" : "") + (text || "等待命令输出…"));
        if (page.finishedAt) return;
      } catch {
        if (live) show("暂时无法读取日志。");
      }
      if (live) timer = setTimeout(refresh, 1500);
    }
    void refresh();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [expanded, job.id]);
  return /* @__PURE__ */ React2.createElement("section", { "aria-label": "运行中任务" }, /* @__PURE__ */ React2.createElement("header", null, /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement("h3", null, stopping ? "正在停止" : "命令运行中", " · ", elapsed), /* @__PURE__ */ React2.createElement("small", null, "任务 ", job.id.slice(0, 8))), /* @__PURE__ */ React2.createElement("div", { className: "row" }, /* @__PURE__ */ React2.createElement("button", { "aria-expanded": expanded, onClick: () => expand(!expanded) }, expanded ? "收起日志" : "查看日志"), /* @__PURE__ */ React2.createElement("button", { className: "stop", disabled: busy || stopping, onClick: onStop }, "停止命令"))), expanded && /* @__PURE__ */ React2.createElement("pre", { className: "command-log", tabIndex: 0 }, log));
}
function RemotePanel({ renderFactorySlot, picking, setPicking }) {
  const [state, set] = React2.useState(null), [busy, lock] = React2.useState(false);
  const [adding, setAdding] = React2.useState(false);
  const [addingSession, setAddingSession] = React2.useState(false);
  const [modelLoading, setModelLoading] = React2.useState(false);
  const [sessionQuery, setSessionQuery] = React2.useState("");
  const [showAllSessions, setShowAllSessions] = React2.useState(false);
  const sessionEdits = React2.useRef(0);
  const [f, change] = React2.useState({
    root: "",
    minutes: 120,
    permission: "read-only",
    chromium: "/usr/bin/chromium",
    site: "",
    agent: false,
    preset: "",
    routes: [defaultModel],
    sessions: []
  });
  const labels = { "read-only": "只读", "workspace-write": "工作区修改", "danger-full-access": "完全访问" };
  const a = state?.active;
  const [message, say] = React2.useState(""), [opts, options] = React2.useState({}), [models, modelList] = React2.useState([]);
  const [provider, choose] = React2.useState("opencode-go");
  const patch = (v) => change((old) => ({ ...old, ...v }));
  async function act(work) {
    lock(true);
    say("");
    try {
      await work();
    } catch (e) {
      say("未完成 · " + e.message);
    } finally {
      lock(false);
    }
  }
  async function catalog(root, permission) {
    const next = await api("options", { root, permission });
    options(next);
    return next;
  }
  React2.useEffect(() => {
    let live = true;
    void act(async () => {
      const s = await api("state");
      if (!live) return;
      set(s);
      const a2 = s.active ?? s.saved ?? {}, d = a2.agent ?? a2.defaults ?? {};
      patch({
        root: a2.root ?? "",
        minutes: s.saved?.minutes ?? 120,
        permission: a2.permission === "workspace-write" ? a2.permission : "read-only",
        site: a2.site ?? "",
        chromium: a2.chromium ?? "/usr/bin/chromium",
        agent: !!a2.agent,
        preset: d.preset ?? "",
        routes: d.routes?.length ? d.routes : [defaultModel],
        sessions: sessionIdsOf(a2.agent)
      });
      const next = await catalog(a2.root ?? "", a2.permission ?? "read-only");
      if (!s.active?.agent) patch({ sessions: next.savedSessions ?? [] });
    });
    const t = setInterval(() => {
      if (!document.hidden)
        api("state").then((s) => {
          if (!live) return;
          set(s);
          if (s.active?.agent)
            change(
              (old) => old.root === s.active.root ? { ...old, sessions: sessionIdsOf(s.active.agent) } : old
            );
        }).catch(() => {
          if (live) say("本机连接中断，请刷新。");
        });
    }, 4e3);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, []);
  React2.useEffect(() => {
    if (!adding) return;
    if (!provider) {
      modelList([]);
      setModelLoading(false);
      return;
    }
    let live = true;
    setModelLoading(true);
    modelList([]);
    api("models", { provider }).then((list) => {
      if (live) modelList(list);
    }).catch((e) => {
      if (live) say("未完成 · " + e.message);
    }).finally(() => {
      if (live) setModelLoading(false);
    });
    return () => {
      live = false;
    };
  }, [adding, provider]);
  React2.useEffect(() => {
    if (!adding && !addingSession) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setAdding(false);
        setAddingSession(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [adding, addingSession]);
  const activeRoot = a?.agent ? a.root : "";
  React2.useEffect(() => {
    if (!f.root) return;
    if (activeRoot && activeRoot === f.root) {
      patch({ sessions: sessionIdsOf(a?.agent) });
      return;
    }
    let live = true;
    const edits = sessionEdits.current;
    const timer = setTimeout(() => {
      api("options", { root: f.root, permission: f.permission }).then((next) => {
        if (!live || edits !== sessionEdits.current) return;
        options(next);
        patch({ sessions: next.savedSessions ?? [] });
      }).catch(() => {
      });
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [f.root, activeRoot]);
  const tick = (key, label, extra = {}) => /* @__PURE__ */ React2.createElement("label", { className: "tick" }, /* @__PURE__ */ React2.createElement(
    "input",
    {
      type: "checkbox",
      checked: !!f[key],
      onChange: (e) => patch({ [key]: e.target.checked, ...extra })
    }
  ), label);
  const enable = () => act(async () => {
    if (f.permission === "danger-full-access" && !window.confirm("允许所有持有插件密钥的客户端以当前系统用户的完整权限执行命令？这可能影响项目外的文件及 SSH 服务器。")) return;
    const agent = f.agent ? {
      routes: Array.from(
        new Set(
          f.routes.map((s) => s.trim()).filter(Boolean)
        )
      ),
      preset: f.preset,
      sessions: f.sessions
    } : void 0;
    set(
      await api("on", {
        root: f.root,
        permission: f.permission,
        minutes: Number(f.minutes),
        site: f.site,
        chromium: f.chromium,
        agent
      })
    );
    say("已保存，监听状态稍后自动刷新。");
  });
  const openAddModel = () => act(async () => {
    const next = await api("options", { root: f.root, permission: f.permission });
    options(next);
    if (!next.providers?.length) {
      say("本机尚未配置模型供应商。");
      return;
    }
    if (!next.providers.includes(provider)) choose(next.providers[0]);
    setAdding(true);
  });
  const openAddSession = () => act(async () => {
    const live = a?.agent && f.root === a.root;
    const next = await api("options", {
      root: live ? a.root : f.root,
      permission: live ? a.permission ?? "read-only" : f.permission
    });
    options(next);
    if (!live) patch({ sessions: next.savedSessions ?? [] });
    setSessionQuery("");
    setAddingSession(true);
  });
  const editSessions = (action, id) => act(async () => {
    sessionEdits.current++;
    const s = await api(action, { session: id, root: f.root, permission: f.permission });
    if (a?.agent && f.root === a.root) {
      set(s);
      patch({ sessions: sessionIdsOf(s.active?.agent) });
    } else if (action === "session-add") {
      patch({ sessions: Array.from(/* @__PURE__ */ new Set([...f.sessions, id])) });
    } else {
      patch({ sessions: f.sessions.filter((x) => x !== id) });
    }
  });
  const addSession = (id) => editSessions("session-add", id);
  const removeSession = (id) => editSessions("session-remove", id);
  const knownSessions = /* @__PURE__ */ new Map();
  for (const s of opts.sessions ?? []) knownSessions.set(s.id, s);
  for (const s of state?.conversations ?? []) knownSessions.set(s.id, s);
  const liveAgent = a?.agent && f.root === a.root ? a.agent : void 0;
  const routeFilter = liveAgent?.routes ?? f.routes ?? [];
  const query = sessionQuery.trim().toLowerCase();
  const candidates = (opts.sessions ?? []).filter((s) => {
    if (f.sessions?.includes(s.id)) return false;
    if (routeFilter.length && !routeFilter.includes(s.model)) return false;
    if (!query) return true;
    return (s.title + " " + s.model + " " + s.id).toLowerCase().includes(query);
  });
  return /* @__PURE__ */ React2.createElement("div", { className: "insp-panel" }, /* @__PURE__ */ React2.createElement("style", null, css), /* @__PURE__ */ React2.createElement("header", null, /* @__PURE__ */ React2.createElement("h2", null, "项目连接"), /* @__PURE__ */ React2.createElement("span", { className: "flag " + (state?.listening ? "live" : "") }, state?.listening ? "本机已监听" : a ? "等待监听" : "未授权")), /* @__PURE__ */ React2.createElement("small", null, "DSH Codex Relay · ", "0.7.0", "　仅限已认证的私有连接"), /* @__PURE__ */ React2.createElement(Guide, null), a && /* @__PURE__ */ React2.createElement("section", null, /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement("b", { style: { overflowWrap: "anywhere" } }, a.root), /* @__PURE__ */ React2.createElement("small", null, a.permission ? labels[a.permission] : "旧授权（命令关闭）", " · ", new Date(a.until).toLocaleString(), " 到期 · Agent", " ", a.agent ? "已启用" : "关闭")), a.agent && /* @__PURE__ */ React2.createElement("small", null, "默认模型　", a.agent.routes[0]), /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement(
    "button",
    {
      className: "stop",
      disabled: busy,
      onClick: () => act(async () => {
        set(await api("off"));
        patch({ agent: false, sessions: [], permission: "read-only" });
        say("已撤销授权。");
      })
    },
    "立即断开"
  ))), state?.command && /* @__PURE__ */ React2.createElement(
    RunningCommand,
    {
      key: state.command.id,
      job: state.command,
      busy,
      onStop: () => act(async () => {
        set(await api("command-stop", { id: state.command.id }));
      })
    }
  ), /* @__PURE__ */ React2.createElement("section", null, /* @__PURE__ */ React2.createElement("h3", null, "项目授权"), /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement("label", { htmlFor: "insp-remote-root" }, "WSL 项目绝对路径"), /* @__PURE__ */ React2.createElement("div", { className: "path-field" }, /* @__PURE__ */ React2.createElement(
    "input",
    {
      id: "insp-remote-root",
      value: f.root,
      placeholder: "/home/user/projects/demo",
      onChange: (e) => {
        patch({ root: e.target.value, sessions: [], permission: "read-only" });
        options({ ...opts, sessions: [] });
      }
    }
  ), /* @__PURE__ */ React2.createElement(
    "button",
    {
      type: "button",
      title: "选择文件夹",
      "aria-label": "选择文件夹",
      disabled: busy,
      onClick: () => setPicking(true)
    },
    /* @__PURE__ */ React2.createElement(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "18",
        height: "18",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.8",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true"
      },
      /* @__PURE__ */ React2.createElement("path", { d: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" })
    )
  ))), renderFactorySlot?.("directory.browser", {
    open: picking,
    busy: false,
    onPicked: (path) => {
      setPicking(false);
      patch({ root: path, sessions: [], permission: "read-only" });
      options({ ...opts, sessions: [] });
    },
    onCancel: () => setPicking(false),
    onError: (message2) => {
      setPicking(false);
      say("未完成 · 无法选择文件夹：" + message2);
    }
  }), /* @__PURE__ */ React2.createElement("div", { className: "row" }, /* @__PURE__ */ React2.createElement("label", null, "有效期（分钟）", /* @__PURE__ */ React2.createElement(
    "input",
    {
      type: "number",
      min: 1,
      max: 480,
      value: f.minutes,
      onChange: (e) => patch({ minutes: e.target.value })
    }
  )), /* @__PURE__ */ React2.createElement("label", null, "远程会话权限", /* @__PURE__ */ React2.createElement("select", { "aria-label": "远程会话权限", value: f.permission, onChange: (e) => patch({ permission: e.target.value }) }, Object.entries(labels).map(([id, label]) => /* @__PURE__ */ React2.createElement("option", { key: id, value: id }, label))))), /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement("small", null, "所有持有密钥的客户端均可执行 Bash。只读和工作区修改限制本机写入，仍可能读取项目外文件、联网或通过 SSH 修改服务器。"), f.permission === "danger-full-access" && /* @__PURE__ */ React2.createElement("strong", null, "完全访问允许以当前系统用户的权限操作整台主机。")), /* @__PURE__ */ React2.createElement("details", null, /* @__PURE__ */ React2.createElement("summary", null, "本地网页预览（可选）"), /* @__PURE__ */ React2.createElement("label", null, "开发站点端口 · 留空关闭", /* @__PURE__ */ React2.createElement("input", { type: "number", value: f.site, onChange: (e) => patch({ site: e.target.value }) })), /* @__PURE__ */ React2.createElement("label", null, "Chromium 路径", /* @__PURE__ */ React2.createElement("input", { value: f.chromium, onChange: (e) => patch({ chromium: e.target.value }) })))), /* @__PURE__ */ React2.createElement("section", null, /* @__PURE__ */ React2.createElement("h3", null, "本机 Agent 与会话"), tick("agent", "允许委派给本机 Agent"), /* @__PURE__ */ React2.createElement("small", null, "会消耗本机供应商额度。一次委派可能有多次模型请求。新会话使用所选权限，续接沿用原模型和权限。"), /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement("b", null, "允许的模型"), /* @__PURE__ */ React2.createElement("small", null, "首行为默认，最多 12 个。只保留愿意授权的型号。")), /* @__PURE__ */ React2.createElement("div", { className: "model-list" }, f.routes.map((r, i) => /* @__PURE__ */ React2.createElement("div", { className: "model-row", key: r }, /* @__PURE__ */ React2.createElement("span", { className: "name" }, r), i === 0 && /* @__PURE__ */ React2.createElement("span", { className: "badge" }, "默认"), i > 0 && /* @__PURE__ */ React2.createElement(
    "button",
    {
      type: "button",
      className: "icon-btn",
      title: "设为默认",
      "aria-label": "设为默认：" + r,
      onClick: () => patch({ routes: [r, ...f.routes.filter((x) => x !== r)] })
    },
    /* @__PURE__ */ React2.createElement(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "17",
        height: "17",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.7",
        strokeLinejoin: "round",
        "aria-hidden": "true"
      },
      /* @__PURE__ */ React2.createElement("path", { d: "M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.9z" })
    )
  ), /* @__PURE__ */ React2.createElement(
    "button",
    {
      type: "button",
      className: "icon-btn danger",
      title: "移除",
      "aria-label": "移除：" + r,
      disabled: busy || f.routes.length <= 1,
      onClick: () => patch({ routes: f.routes.filter((x) => x !== r) })
    },
    /* @__PURE__ */ React2.createElement(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "17",
        height: "17",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.7",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true"
      },
      /* @__PURE__ */ React2.createElement("path", { d: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6" })
    )
  )))), /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement(
    "button",
    {
      type: "button",
      disabled: busy || f.routes.length >= 12,
      onClick: openAddModel
    },
    "+ 添加模型"
  )), /* @__PURE__ */ React2.createElement("label", null, "新会话预设", /* @__PURE__ */ React2.createElement("select", { value: f.preset, onChange: (e) => patch({ preset: e.target.value }) }, /* @__PURE__ */ React2.createElement("option", { value: "" }, "DSH 默认"), opts.presets?.map((p) => /* @__PURE__ */ React2.createElement("option", { key: p }, p)))), /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement("b", null, "授权对话", f.sessions?.length ? `（${f.sessions.length}）` : ""), /* @__PURE__ */ React2.createElement("small", null, "Codex 新建的对话会自动加入；也可手动添加其他已打开的同项目对话。")), knownSessions && f.sessions?.length ? /* @__PURE__ */ React2.createElement("div", { className: "session-list" + (showAllSessions ? " expanded" : "") }, (showAllSessions ? f.sessions : f.sessions.slice(0, 3)).map((id) => {
    const s = knownSessions.get(id) ?? { id, title: id, model: "", status: "unavailable" };
    return /* @__PURE__ */ React2.createElement("div", { className: "session-row", key: id }, /* @__PURE__ */ React2.createElement("div", { className: "meta" }, /* @__PURE__ */ React2.createElement("span", { className: "title", title: s.title }, s.title), /* @__PURE__ */ React2.createElement("small", { title: id }, [s.model, s.status].filter(Boolean).join(" · ") || id)), /* @__PURE__ */ React2.createElement(
      "button",
      {
        type: "button",
        className: "icon-btn danger",
        title: "移除授权",
        "aria-label": "移除授权：" + s.title,
        disabled: busy,
        onClick: () => removeSession(id)
      },
      /* @__PURE__ */ React2.createElement(
        "svg",
        {
          viewBox: "0 0 24 24",
          width: "17",
          height: "17",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.7",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": "true"
        },
        /* @__PURE__ */ React2.createElement("path", { d: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6" })
      )
    ));
  })) : /* @__PURE__ */ React2.createElement("small", null, "尚未授权任何已打开对话。Codex 新建的对话会自动出现在这里。"), /* @__PURE__ */ React2.createElement("div", { className: "row" }, f.sessions?.length > 3 && /* @__PURE__ */ React2.createElement("button", { type: "button", onClick: () => setShowAllSessions((v) => !v) }, showAllSessions ? "收起对话" : `展开全部 ${f.sessions.length} 个对话`), /* @__PURE__ */ React2.createElement("button", { type: "button", disabled: busy, onClick: openAddSession }, "+ 添加对话")), /* @__PURE__ */ React2.createElement("small", null, "只添加可信对话。共享后远端可查询会话 ID 并继续对话，历史上下文可能影响模型回复。")), /* @__PURE__ */ React2.createElement("footer", null, /* @__PURE__ */ React2.createElement("button", { disabled: busy || !state?.ready || !f.root, className: "primary", onClick: enable }, a ? "应用并重新计时" : "开启授权"), /* @__PURE__ */ React2.createElement("small", null, "重新授权会停止运行中的命令并清空结果。授权最长 8 小时。")), /* @__PURE__ */ React2.createElement("div", { role: "status" }, message), state?.history?.length > 0 && /* @__PURE__ */ React2.createElement("section", null, /* @__PURE__ */ React2.createElement("h3", null, "最近的访问"), state.history.map((r, i) => /* @__PURE__ */ React2.createElement("small", { key: i }, new Date(r.at).toLocaleString(), "　", r.op, "　HTTP ", r.status))), adding && /* @__PURE__ */ React2.createElement(
    "div",
    {
      className: "modal",
      onMouseDown: (e) => {
        if (e.target === e.currentTarget) setAdding(false);
      }
    },
    /* @__PURE__ */ React2.createElement(
      "div",
      {
        className: "modal-card",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "insp-add-model-title"
      },
      /* @__PURE__ */ React2.createElement("header", null, /* @__PURE__ */ React2.createElement("h3", { id: "insp-add-model-title" }, "添加模型"), /* @__PURE__ */ React2.createElement(
        "button",
        {
          type: "button",
          className: "icon-btn",
          title: "关闭",
          "aria-label": "关闭",
          onClick: () => setAdding(false)
        },
        /* @__PURE__ */ React2.createElement(
          "svg",
          {
            viewBox: "0 0 24 24",
            width: "18",
            height: "18",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "1.8",
            strokeLinecap: "round",
            "aria-hidden": "true"
          },
          /* @__PURE__ */ React2.createElement("path", { d: "M6 6l12 12M18 6L6 18" })
        )
      )),
      /* @__PURE__ */ React2.createElement("label", null, "本机供应商", /* @__PURE__ */ React2.createElement("select", { value: provider, onChange: (e) => choose(e.target.value) }, (opts.providers ?? []).map((p) => /* @__PURE__ */ React2.createElement("option", { key: p }, p)))),
      /* @__PURE__ */ React2.createElement("div", { className: "modal-list" }, modelLoading ? /* @__PURE__ */ React2.createElement("small", null, "正在读取模型…") : models.length ? models.map((m) => {
        const full = provider + "/" + m;
        const added = f.routes.includes(full);
        return /* @__PURE__ */ React2.createElement(
          "button",
          {
            key: m,
            type: "button",
            className: "choice",
            disabled: added || f.routes.length >= 12,
            onClick: () => patch({
              routes: f.routes.includes(full) ? f.routes : [...f.routes, full]
            })
          },
          /* @__PURE__ */ React2.createElement("span", null, m),
          /* @__PURE__ */ React2.createElement("span", null, added ? "已添加" : f.routes.length >= 12 ? "已满" : "添加")
        );
      }) : /* @__PURE__ */ React2.createElement("small", null, "该供应商没有可用模型。")),
      /* @__PURE__ */ React2.createElement("footer", null, /* @__PURE__ */ React2.createElement("button", { type: "button", onClick: () => setAdding(false) }, "完成"), /* @__PURE__ */ React2.createElement("small", null, "只保留愿意授权的型号，最多 12 个。"))
    )
  ), addingSession && /* @__PURE__ */ React2.createElement(
    "div",
    {
      className: "modal",
      onMouseDown: (e) => {
        if (e.target === e.currentTarget) setAddingSession(false);
      }
    },
    /* @__PURE__ */ React2.createElement(
      "div",
      {
        className: "modal-card",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "insp-add-session-title"
      },
      /* @__PURE__ */ React2.createElement("header", null, /* @__PURE__ */ React2.createElement("h3", { id: "insp-add-session-title" }, "添加对话"), /* @__PURE__ */ React2.createElement(
        "button",
        {
          type: "button",
          className: "icon-btn",
          title: "关闭",
          "aria-label": "关闭",
          onClick: () => setAddingSession(false)
        },
        /* @__PURE__ */ React2.createElement(
          "svg",
          {
            viewBox: "0 0 24 24",
            width: "18",
            height: "18",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "1.8",
            strokeLinecap: "round",
            "aria-hidden": "true"
          },
          /* @__PURE__ */ React2.createElement("path", { d: "M6 6l12 12M18 6L6 18" })
        )
      )),
      /* @__PURE__ */ React2.createElement("label", null, "搜索对话", /* @__PURE__ */ React2.createElement(
        "input",
        {
          value: sessionQuery,
          placeholder: "标题、模型或会话 ID",
          onChange: (e) => setSessionQuery(e.target.value)
        }
      )),
      /* @__PURE__ */ React2.createElement("div", { className: "modal-list" }, candidates.length ? candidates.map((s) => /* @__PURE__ */ React2.createElement(
        "button",
        {
          key: s.id,
          type: "button",
          className: "choice",
          disabled: busy,
          onClick: () => addSession(s.id)
        },
        /* @__PURE__ */ React2.createElement("span", { className: "choice-main" }, /* @__PURE__ */ React2.createElement("span", { className: "choice-title" }, s.title), /* @__PURE__ */ React2.createElement("small", null, [s.model, s.status].filter(Boolean).join(" · "))),
        /* @__PURE__ */ React2.createElement("span", null, "添加")
      )) : /* @__PURE__ */ React2.createElement("small", null, "没有可添加的同项目对话。请先在 DSH Web 中打开目标会话。")),
      /* @__PURE__ */ React2.createElement("footer", null, /* @__PURE__ */ React2.createElement("button", { type: "button", onClick: () => setAddingSession(false) }, "完成"), /* @__PURE__ */ React2.createElement("small", null, "只显示当前项目、权限和模型符合要求的已打开对话。"))
    )
  ));
}

// ui/direct.tsx
var React4 = __toESM(require("react"), 1);

// ui/navigation.tsx
var React3 = __toESM(require("react"), 1);
var icons = {
  compose: /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement("path", { d: "M12 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6" }), /* @__PURE__ */ React3.createElement("path", { d: "m9 15 1-4 8-8a2.1 2.1 0 0 1 3 3l-8 8zM17 4l3 3" })),
  dot: /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement("path", { d: "M6.3 17.5A4.7 4.7 0 0 1 3.7 9a4.7 4.7 0 0 1 6.1-5 5.2 5.2 0 0 1 8.6 2.4 5 5 0 0 1 1 9.2 4.9 4.9 0 0 1-7 4.3 4.3 4.3 0 0 1-6.1-2.4Z" }), /* @__PURE__ */ React3.createElement("path", { d: "M7.4 9.5a2.4 2.4 0 0 1 2.9-1.9M13.5 7.1a2.5 2.5 0 0 1 2.6 2.1" })),
  inbox: /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement("rect", { x: "2.8", y: "4.8", width: "18.4", height: "14.4", rx: "3" }), /* @__PURE__ */ React3.createElement("path", { d: "m4 7 8 6 8-6" })),
  settings: /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement("path", { d: "M9.5 3.7 10 2h4l.5 1.7 2 1.2 1.8-.4 2.1 3.6-1.3 1.5v2.5l1.7 1.5-1.9 3.6-2.2-.3-2.1 1.3L14 21h-4l-.6-2.8-2.1-1.3-2.2.3-1.9-3.6 1.7-1.5V9.6L3.6 8.1l2.1-3.6 1.8.4z" }), /* @__PURE__ */ React3.createElement("circle", { cx: "12", cy: "11.3", r: "3.1" })),
  folder: /* @__PURE__ */ React3.createElement("path", { d: "M2 7V5a1.5 1.5 0 0 1 1.5-1.5h5l2.6 3H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" }),
  openFolder: /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement("path", { d: "M2 18V5a1.5 1.5 0 0 1 1.5-1.5h5l2.5 3h8a2 2 0 0 1 2 2" }), /* @__PURE__ */ React3.createElement("path", { d: "m2 18 3-7h17l-3 8a2 2 0 0 1-2 1H4a2 2 0 0 1-2-2Z" })),
  addFolder: /* @__PURE__ */ React3.createElement("path", { d: "M11 20H4a2 2 0 0 1-2-2V5a1.5 1.5 0 0 1 1.5-1.5h5l2.6 3H20a2 2 0 0 1 2 2v3M18 13v8m-4-4h8" }),
  more: /* @__PURE__ */ React3.createElement("path", { d: "M5 12h.01M12 12h.01M19 12h.01", strokeWidth: "3" }),
  sort: /* @__PURE__ */ React3.createElement("path", { d: "M4 6h12M4 11h8M4 16h5m9-6v10m-3.5-3.5L18 20l3.5-3.5" }),
  arrow: /* @__PURE__ */ React3.createElement("path", { strokeWidth: "2.2", d: "M12 20V4m-7 7 7-7 7 7" }),
  menu: /* @__PURE__ */ React3.createElement("path", { d: "M4 6h16M4 12h16M4 18h12" }),
  close: /* @__PURE__ */ React3.createElement("path", { d: "m6 6 12 12m0-12L6 18" }),
  refresh: /* @__PURE__ */ React3.createElement("path", { d: "M20 10a8 8 0 1 0 0 5m0-11v6h-6" })
};
function Icon({ name, size = 20 }) {
  return /* @__PURE__ */ React3.createElement(
    "svg",
    {
      "aria-hidden": "true",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    icons[name]
  );
}
var alphabet = new Intl.Collator("zh-CN", { numeric: true, sensitivity: "base" });
function Organizer({ action, state, busy, run, close, reveal }) {
  const { folder, chat } = action;
  const [name, setName] = React3.useState(folder?.name || "");
  const [destination, move] = React3.useState(chat?.folder);
  const [deleting, confirmDelete] = React3.useState(false);
  const label = chat ? "移动聊天" : deleting ? "删除文件夹" : folder ? "重命名文件夹" : "新建文件夹";
  async function submit(event) {
    event.preventDefault();
    const op = chat ? "move" : deleting ? "deleteFolder" : folder ? "renameFolder" : "createFolder";
    const result = await run(op, { config: state.config, name, chatId: chat?.id, folderId: chat ? destination : folder?.id });
    if (result) {
      if (chat || deleting) reveal(chat ? destination : "default");
      close();
    }
  }
  return /* @__PURE__ */ React3.createElement("form", { className: "organizer", onSubmit: submit, onKeyDown: (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  } }, /* @__PURE__ */ React3.createElement("b", null, label), chat ? /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement("small", null, chat.title), /* @__PURE__ */ React3.createElement("select", { "aria-label": "目标文件夹", autoFocus: true, value: destination, onChange: (e) => move(e.target.value) }, state.folders.map((f) => /* @__PURE__ */ React3.createElement("option", { key: f.id, value: f.id }, f.name)))) : deleting ? /* @__PURE__ */ React3.createElement("small", null, "删除「", folder.name, "」后，聊天将移回默认文件夹。") : /* @__PURE__ */ React3.createElement(
    "input",
    {
      autoFocus: true,
      maxLength: 40,
      "aria-label": "文件夹名称",
      placeholder: "文件夹名称",
      value: name,
      onChange: (e) => setName(e.target.value)
    }
  ), /* @__PURE__ */ React3.createElement("div", null, folder && !deleting && /* @__PURE__ */ React3.createElement("button", { type: "button", className: "remove", disabled: busy, onClick: () => confirmDelete(true) }, "删除"), /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: busy, onClick: close }, "取消"), /* @__PURE__ */ React3.createElement(
    "button",
    {
      type: "submit",
      className: deleting ? "remove" : "primary",
      disabled: busy || (chat ? destination === chat.folder : !deleting && !name.trim())
    },
    chat ? "移动" : deleting ? "确认删除" : folder ? "保存" : "创建"
  )));
}
function Navigation({ state, selected, choose, busy, run }) {
  const [action, edit] = React3.useState(null);
  const [collapsed, collapse] = React3.useState({});
  function reveal(id) {
    collapse((old) => ({ ...old, [id]: false }));
  }
  const current = state.chats?.find((c) => c.id === selected);
  React3.useEffect(() => {
    if (current) reveal(current.folder);
  }, [selected, current?.folder]);
  const [byName, sort] = React3.useState(false);
  const chats = state.chats || [];
  const ordered = byName ? [...chats].sort((a, b) => alphabet.compare(a.title, b.title)) : chats;
  const groups = new Map((state.folders || []).map((f) => [f.id, []]));
  for (const chat of ordered) groups.get(chat.folder)?.push(chat);
  function more(label, value) {
    return /* @__PURE__ */ React3.createElement("button", { className: "more", title: label, "aria-label": label, disabled: busy, onClick: () => edit(value) }, /* @__PURE__ */ React3.createElement(Icon, { name: "more", size: 17 }));
  }
  function item(id, label, icon = "") {
    return /* @__PURE__ */ React3.createElement(
      "button",
      {
        key: id,
        type: "button",
        disabled: busy,
        title: label,
        "aria-current": selected === id ? "page" : void 0,
        onClick: () => {
          edit(null);
          choose(id);
        }
      },
      icon && /* @__PURE__ */ React3.createElement(Icon, { name: icon }),
      /* @__PURE__ */ React3.createElement("span", null, label)
    );
  }
  return /* @__PURE__ */ React3.createElement("nav", { "aria-label": "聊天导航" }, state.enabled && /* @__PURE__ */ React3.createElement(React3.Fragment, null, item("", "新聊天", "compose"), item("dot", "Dot", "dot"), item("inbox", "Dot 收件箱", "inbox"), /* @__PURE__ */ React3.createElement("div", { className: "sortbar" }, /* @__PURE__ */ React3.createElement("span", null, byName ? "名称 A–Z" : "最近"), /* @__PURE__ */ React3.createElement(
    "button",
    {
      type: "button",
      "aria-label": byName ? "按最近时间排序" : "按名称排序",
      title: byName ? "按最近时间排序" : "按名称排序",
      onClick: () => sort(!byName)
    },
    /* @__PURE__ */ React3.createElement(Icon, { name: "sort", size: 17 })
  ), /* @__PURE__ */ React3.createElement(
    "button",
    {
      type: "button",
      disabled: !state.config || busy,
      "aria-label": "新建文件夹",
      title: "新建文件夹",
      onClick: () => edit({})
    },
    /* @__PURE__ */ React3.createElement(Icon, { name: "addFolder", size: 18 })
  )), action && /* @__PURE__ */ React3.createElement(
    Organizer,
    {
      key: action.chat?.id || action.folder?.id || "new",
      ...{ action, state, run, busy, reveal },
      close: () => edit(null)
    }
  ), /* @__PURE__ */ React3.createElement("div", { className: "recents" }, (state.folders || []).map((folder) => {
    const open = !collapsed[folder.id];
    const members = groups.get(folder.id);
    return /* @__PURE__ */ React3.createElement("div", { key: folder.id, className: "folder" }, /* @__PURE__ */ React3.createElement("div", { className: "nav-row" }, /* @__PURE__ */ React3.createElement(
      "button",
      {
        "aria-expanded": open,
        "aria-label": folder.name,
        title: folder.name,
        onClick: () => collapse({ ...collapsed, [folder.id]: open })
      },
      /* @__PURE__ */ React3.createElement(Icon, { name: open ? "openFolder" : "folder", size: 18 }),
      /* @__PURE__ */ React3.createElement("span", null, folder.name),
      /* @__PURE__ */ React3.createElement("small", null, members.length)
    ), folder.id !== "default" && more("管理文件夹 " + folder.name, { folder })), open && /* @__PURE__ */ React3.createElement("div", { className: "members" }, members.map((chat) => /* @__PURE__ */ React3.createElement("div", { key: chat.id, className: "nav-row" }, item(chat.id, chat.title), more("移动聊天 " + chat.title, { chat })))));
  }))), /* @__PURE__ */ React3.createElement("div", { className: "settings-link" }, item("setup", "连接设置", "settings")));
}

// ui/direct.tsx
function Message({ mail }) {
  const letter = mail.outgoing ? mail : readLetter(mail);
  return /* @__PURE__ */ React4.createElement("article", { className: mail.outgoing ? "user" : "" }, /* @__PURE__ */ React4.createElement("small", null, mail.outgoing ? "我" : "Dot", " · ", new Date(mail.created).toLocaleString(), !!mail.outgoing && !mail.thread && " · 发送未确认，请检查 Gmail"), letter.body, letter.original && /* @__PURE__ */ React4.createElement("details", { className: "original" }, /* @__PURE__ */ React4.createElement("summary", null, "查看完整邮件"), letter.original));
}
function Direct({ state, run, drafts, busy }) {
  const [draft, set] = React4.useState(() => drafts.get("dot") || { text: "" });
  const history = React4.useRef(null);
  const last = state.direct.at(-1);
  React4.useEffect(() => {
    history.current.scrollTop = history.current.scrollHeight;
  }, [last?.id]);
  function edit(text) {
    const next = { id: crypto.randomUUID().replaceAll("-", ""), text };
    drafts.set("dot", next);
    set(next);
  }
  async function submit() {
    const sent = await run("direct", { config: state.config, prompt: draft.text, id: draft.id });
    if (sent) {
      drafts.delete("dot");
      set({ text: "" });
    }
  }
  return /* @__PURE__ */ React4.createElement("main", { className: "chat" }, /* @__PURE__ */ React4.createElement("div", { className: "history", ref: history }, !last && /* @__PURE__ */ React4.createElement("div", { className: "welcome" }, /* @__PURE__ */ React4.createElement(Icon, { name: "dot", size: 42 }), /* @__PURE__ */ React4.createElement("h3", null, "和 Dot 聊聊"), /* @__PURE__ */ React4.createElement("p", null, "直接发送邮件，不附加 Codex 任务指令。回复会在这里显示。")), state.direct.map((m) => /* @__PURE__ */ React4.createElement(Message, { key: (m.outgoing ? "out" : "in") + m.id, mail: m }))), /* @__PURE__ */ React4.createElement("footer", null, /* @__PURE__ */ React4.createElement(
    "textarea",
    {
      "aria-label": "给 Dot 发邮件",
      rows: 2,
      placeholder: "给 Dot 发邮件",
      value: draft.text,
      disabled: busy,
      maxLength: 16e3,
      onChange: (e) => edit(e.target.value)
    }
  ), /* @__PURE__ */ React4.createElement("small", { style: { flex: 1 } }, state.connected ? "邮件 · " + state.config.dot : "请先在连接设置中连接 Gmail"), /* @__PURE__ */ React4.createElement(
    "button",
    {
      className: "submit",
      "aria-label": "发送给 Dot",
      title: "发送给 Dot",
      disabled: !state.connected || busy || !draft.text.trim(),
      onClick: submit
    },
    /* @__PURE__ */ React4.createElement(Icon, { name: "arrow" })
  )));
}

// ui/dot-style.ts
var css2 = `
      .dotbox{color-scheme:light dark;background:light-dark(#fff,#1b1b1b);color:CanvasText;text-align:left;width:min(1080px,96vw);overflow:hidden;--rail:240px;--side:light-dark(#f6f6f6,#101010);
        height:min(760px,92vh);margin:auto;padding:0;border:none;border-radius:16px;font:14px/1.55 system-ui;
        --line:color-mix(in srgb,currentColor 16%,transparent);--fill:color-mix(in srgb,currentColor 6%,transparent)}
      .dotbox::backdrop{background:#10162077}
      .dotbox[open]{display:flex;flex-direction:column}
      .dotbox *{box-sizing:border-box}
      .dotbox>header,.dotbox main>footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 16px}
      .dotbox>header{height:58px;padding:0 14px 0 0;flex-wrap:nowrap;flex:none}
      .dotbox>header button{display:grid;place-items:center;border:none;padding:7px}
      .dotbox .brand{display:flex;align-items:center;height:100%;background:var(--side);flex:0 0 var(--rail);padding-left:22px;font-size:17px;letter-spacing:-.4px}
      .dotbox .page-title{flex:1;padding:0 14px;font-size:15px}
      .dotbox .page-title,.dotbox nav button span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
      .dotbox .mail-status{white-space:nowrap}
      .dotbox>section{display:grid;grid-template-columns:var(--rail) minmax(0,1fr);flex:1;min-height:0;position:relative}
      .dotbox nav{display:flex;flex-direction:column;min-height:0;padding:0 10px 10px;background:var(--side);overflow:auto}
      .dotbox nav button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;min-height:39px;border:none;padding:8px 12px;flex:none}
      .dotbox nav svg{flex:none}
      .dotbox nav [aria-current=page]{background:color-mix(in srgb,currentColor 11%,transparent)}
      .dotbox .sortbar{display:flex;align-items:center;justify-content:space-between;padding-left:12px;margin-top:20px;opacity:.72;font-size:13px}
      .dotbox .sortbar span{flex:1}
      .dotbox .sortbar button,.dotbox nav .more{width:32px;min-height:32px;padding:7px;justify-content:center}
      .dotbox .nav-row{display:flex;align-items:center;min-width:0;border-radius:9px}
      .dotbox .nav-row button:first-child{min-width:0;flex:1;min-height:36px}
      .dotbox .nav-row small{opacity:.6}
      .dotbox .members{margin:1px 0 6px 20px;padding-left:6px;border-left:1px solid var(--line)}
      .dotbox .members button:first-child{padding:7px 8px}
      .dotbox .members .nav-row:has([aria-current]){background:color-mix(in srgb,currentColor 10%,transparent)}
      .dotbox .members [aria-current=page]{background:transparent}
      .dotbox nav .more{opacity:.7}
      @media(hover:hover) and (min-width:681px){.dotbox .nav-row:not(:hover):not(:focus-within):not(:has([aria-current])) .more{opacity:0}}
      .dotbox .organizer{display:grid;gap:8px;padding:10px;margin:4px;background:var(--fill);border-radius:12px;font-size:13px}
      .dotbox .organizer>div{display:flex;gap:4px;justify-content:flex-end}
      .dotbox .organizer button{width:auto;min-height:32px;padding:5px 9px}
      .dotbox .organizer .remove{color:light-dark(#b82722,#ff998d);margin-right:auto}
      .dotbox .organizer option{background:Canvas;color:CanvasText}
      .dotbox .recents{overflow:auto;flex:1;min-height:55px}
      .dotbox .settings-link{margin-top:auto;padding-top:8px;border-top:1px solid var(--line)}
      .dotbox>header .menu,.dotbox .scrim{display:none}
      .dotbox main{min-width:0;min-height:0;display:flex;flex-direction:column}
      .dotbox .history{flex:1;overflow:auto;padding:16px 22px;overflow-wrap:anywhere}
      .dotbox article{margin-bottom:18px;white-space:pre-wrap;line-height:1.7}
      .dotbox article b,.dotbox label,.dotbox small{display:block}
      .dotbox small{font-size:12px;opacity:.8;overflow-wrap:anywhere}
      .dotbox input,.dotbox select,.dotbox textarea,.dotbox button{color:inherit;border:1px solid var(--line);padding:7px 10px;border-radius:9px;font:inherit;background:transparent}
      .dotbox input,.dotbox select,.dotbox textarea{width:100%;background:var(--fill)}
      .dotbox .setup label{margin-bottom:12px}
      .dotbox button{cursor:pointer}
      .dotbox button:hover{background:var(--fill)}
      .dotbox button.primary{color:white;background:#3457cc}
      .dotbox button:disabled{opacity:.48;cursor:default}
      .dotbox main>footer{border-top:1px solid var(--line)}
      .dotbox details{width:100%}
      .dotbox .options{max-height:35vh;overflow:auto}
      .dotbox .preferences{display:grid;grid-template-columns:minmax(0,1fr) minmax(94px,30%);gap:10px}
      .dotbox .options label{margin:6px 0 4px;font-size:13px}
      .dotbox .options input,.dotbox .options select{display:block;height:36px;margin:3px 0}
      .dotbox .options option{background:Canvas;color:CanvasText}
      .dotbox .warning{background:#d977061f;padding:8px 14px}
      .dotbox .chat{padding:0 18px 18px}
      .dotbox .chat .history{padding:22px 10px}
      .dotbox .chat .history:has(.welcome){display:grid;place-items:center}
      .dotbox .welcome{text-align:center;max-width:480px;padding:18px 0}
      .dotbox .welcome h3{font-size:25px;letter-spacing:-.6px;margin:12px 0 8px}
      .dotbox .welcome p{opacity:.7;margin:0 0 22px}
      .dotbox .welcome button{border-radius:24px;padding:8px 18px}
      .dotbox .user{background:var(--fill);border-radius:18px;padding:10px 16px;margin-left:auto;width:fit-content;max-width:86%}
      .dotbox .binding{font-size:13px;padding:8px 10px;margin:0 0 8px;overflow:auto;max-height:30vh}
      .dotbox .binding summary{cursor:pointer}
      .dotbox .binding small{margin:5px 0}
      .dotbox .binding>div{display:flex;gap:6px}
      .dotbox .binding input{min-width:0}
      .dotbox .binding button{flex:none}
      .dotbox .chat>footer{background:light-dark(#fff,#292929);border:1px solid var(--line);border-radius:24px;padding:10px 12px;box-shadow:0 3px 14px #0000000a;gap:6px}
      .dotbox .chat>footer textarea{background:none;border:none;padding:6px;min-height:50px;max-height:25vh;resize:vertical;font-size:15px}
      .dotbox .chat>footer textarea:focus{outline:none}
      .dotbox .chat>footer:focus-within{border-color:color-mix(in srgb,currentColor 32%,transparent)}
      .dotbox .options:not([open]){width:auto;max-width:78%;font-size:13px}
      .dotbox .options summary{padding:5px}
      .dotbox .destination{flex:1;text-align:right;margin-right:4px;min-width:65px}
      .dotbox .chat .submit{width:34px;height:34px;border:none;border-radius:50%;display:grid;place-items:center;padding:0;background:CanvasText;color:Canvas}
      .dotbox .chat .submit:disabled{opacity:.32}
      @media(max-width:680px){
        .dotbox>header{padding:0 10px;height:50px;gap:4px}
        .dotbox>header .menu{display:grid}
        .dotbox .brand,.dotbox .mail-status{display:none}
        .dotbox .page-title{padding-left:4px}
        .dotbox>section{grid-template-columns:100%}
        .dotbox nav{display:none;position:absolute;inset:0 auto 0 0;z-index:3;width:min(80%,268px);padding-top:8px}
        .dotbox .menu-open nav{display:flex}
        .dotbox .menu-open .scrim{display:block;position:absolute;inset:0;z-index:2;background:#0006;border:0;border-radius:0}
        .dotbox .chat{padding:0 10px 10px}
        .dotbox .welcome h3{font-size:21px}
        .dotbox .chat>footer{padding:8px 10px;gap:3px}
        .dotbox .options:not([open]){max-width:100%;overflow:hidden}
        .dotbox .options summary{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      }
      .dotbox .connections .history[hidden]{display:none}
      .dotbox .switcher{display:flex;gap:6px;margin:14px 22px 0;border-bottom:1px solid var(--line)}
      .dotbox .switcher button{border:none;border-radius:0;padding:8px 12px;border-bottom:2px solid transparent;opacity:.75}
      .dotbox .switcher [aria-pressed=true]{opacity:1;font-weight:600;border-bottom-color:#6484ff}
      .dotbox .setup{max-width:640px;margin:auto}
      .dotbox .intro{max-width:440px;margin:auto;padding:28px}
      .dotbox .setup p,.dotbox .intro p{margin:12px 0;opacity:.8}
      .dotbox .inline{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0}
      .dotbox summary{cursor:pointer;white-space:normal;overflow-wrap:anywhere}
      .dotbox .notice{background:#d9770614;border-left:3px solid #d97706;padding:8px 12px}
      .dotbox article .letter{margin-top:10px;padding-left:12px;border-left:2px solid var(--line)}
      .dotbox .letter>summary{display:flex;align-items:center;gap:8px;min-height:28px}
      .dotbox .letter>summary::-webkit-details-marker{display:none}
      .dotbox .letter>summary::before{content:'';flex:none;border:solid currentColor;border-width:0 1.5px 1.5px 0;
        width:7px;height:7px;transform:rotate(-45deg);margin:0 4px 0 2px}
      .dotbox .letter[open]>summary::before{transform:rotate(45deg)}
      .dotbox .letter>summary:hover{background:var(--fill)}
      .dotbox .preview{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .dotbox article .preview::before{content:'·  '}
      .dotbox .inbox .letter:not([open]) .sender,.dotbox .letter[open] .excerpt{display:none}
      .dotbox .inbox .sender{flex:1}
      .dotbox .message{white-space:pre-wrap;line-height:1.7;margin:6px 0 12px 21px}
      .dotbox .original{margin-top:10px;font-size:13px;opacity:.85}
      .dotbox .original summary{margin-bottom:6px}
      .dotbox .inbox>small{margin-bottom:10px}
      .dotbox .inbox .letter{border-bottom:1px solid var(--line)}
      .dotbox .inbox .letter>summary{padding:12px 0}
      .dotbox time{font-size:12px;opacity:.75}
      @media(max-width:680px){
        .dotbox .inbox .letter>summary{display:grid;grid-template-columns:13px minmax(0,1fr);row-gap:3px}
        .dotbox time{grid-column:2}
        .dotbox .history{padding:12px}
        .dotbox .switcher{margin:8px 12px 0}
      }
      .dotbox textarea{min-height:76px;resize:vertical}
      .dotbox input,.dotbox select,.dotbox textarea{min-width:0}
      .dotbox h3{font-size:18px;font-weight:600;margin-bottom:14px}
`;

// ui/dot.tsx
async function api2(op, args = {}) {
  const res = await fetch("/dot-bridge/control", {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json", "X-Dot-Bridge": "1" },
    body: JSON.stringify({ op, ...args })
  });
  const value = await res.json();
  if (!res.ok) throw Error(value.error || "请求失败");
  return value;
}
function MailSettings({ state, run, busy }) {
  const { config, identity, waiting } = state;
  const [dot, setDot] = React5.useState(config?.dot || "");
  const [env, setEnv] = React5.useState(config?.env || "pod");
  const saved = state.connected && config.dot === dot.trim() && config.env === env.trim();
  return /* @__PURE__ */ React5.createElement("div", { className: "setup" }, /* @__PURE__ */ React5.createElement("h3", null, "Dot 邮箱"), /* @__PURE__ */ React5.createElement("b", null, "Google 账号"), /* @__PURE__ */ React5.createElement("p", null, identity || config?.sender || "请使用注册 OpenAI 的 Google 账号登录。"), /* @__PURE__ */ React5.createElement("small", null, "授权范围包括读取整个邮箱和发信。插件只查询指定 Dot 的来信。令牌保留在内存中，重启后需要重新连接。"), /* @__PURE__ */ React5.createElement("div", { className: "inline" }, identity || waiting ? /* @__PURE__ */ React5.createElement("button", { disabled: busy, onClick: () => run("disconnect") }, waiting ? "取消登录" : "断开 Gmail") : /* @__PURE__ */ React5.createElement("button", { className: "primary", disabled: busy, onClick: () => run("login") }, "连接 Gmail"), config && !waiting && /* @__PURE__ */ React5.createElement("button", { disabled: busy, onClick: () => run("login", { switchAccount: true }) }, "切换账号")), !identity && /* @__PURE__ */ React5.createElement("p", null, "首次登录前，请将 Google 桌面应用的凭据文件保存为 ~/.config/dsh-dot-bridge/google.json。"), /* @__PURE__ */ React5.createElement("label", null, "你的 Dot 邮箱", /* @__PURE__ */ React5.createElement("input", { value: dot, placeholder: "…@dotmail.com", onChange: (e) => setDot(e.target.value) })), /* @__PURE__ */ React5.createElement("label", null, "Codex 云环境", /* @__PURE__ */ React5.createElement("input", { value: env, onChange: (e) => setEnv(e.target.value) })), /* @__PURE__ */ React5.createElement("div", { className: "inline" }, /* @__PURE__ */ React5.createElement(
    "button",
    {
      className: "primary",
      disabled: busy || !identity || !dot.trim() || !env.trim() || saved,
      onClick: () => run("save", { config: { sender: identity, dot: dot.trim(), env: env.trim() } })
    },
    saved ? "设置已保存" : "确认账号并保存"
  ), /* @__PURE__ */ React5.createElement("button", { disabled: busy, onClick: () => run("toggle", { enabled: false }) }, "停用 Dot")), /* @__PURE__ */ React5.createElement("small", null, "停用后断开 Gmail 并停止接收回传。本机历史会保留。"));
}
function Connections({ state, run, busy, renderFactorySlot, picking, setPicking }) {
  const [remote, choose] = React5.useState(!state.enabled || state.connected);
  return /* @__PURE__ */ React5.createElement("main", { className: "connections" }, /* @__PURE__ */ React5.createElement("div", { className: "switcher", "aria-label": "连接设置", role: "group" }, /* @__PURE__ */ React5.createElement("button", { "aria-pressed": remote, onClick: () => choose(true) }, "远程工具"), /* @__PURE__ */ React5.createElement("button", { "aria-pressed": !remote, onClick: () => choose(false) }, "Gmail 与 Dot")), /* @__PURE__ */ React5.createElement("div", { className: "history", hidden: !remote }, /* @__PURE__ */ React5.createElement(RemotePanel, { ...{ renderFactorySlot, picking, setPicking } })), /* @__PURE__ */ React5.createElement("div", { className: "history", hidden: remote }, state.enabled ? /* @__PURE__ */ React5.createElement(MailSettings, { ...{ state, run, busy } }) : /* @__PURE__ */ React5.createElement("div", { className: "intro" }, /* @__PURE__ */ React5.createElement("h3", null, "从 DSH 发起 Codex 任务"), /* @__PURE__ */ React5.createElement("p", null, "Dot 通过 Gmail 接收任务，回复和对话记录保存在本机。只用远程连接时无需开启。"), /* @__PURE__ */ React5.createElement("button", { className: "primary", disabled: busy, onClick: () => run("toggle", { enabled: true }) }, "启用 Dot 对话"))));
}
function Letter({ mail, inbox = false }) {
  const date = new Date(mail.created);
  const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  return /* @__PURE__ */ React5.createElement("details", { className: "letter" }, /* @__PURE__ */ React5.createElement("summary", null, (!inbox || !mail.subject) && /* @__PURE__ */ React5.createElement("span", { className: "sender" }, "Dot 来信"), /* @__PURE__ */ React5.createElement("span", { className: mail.subject ? "preview" : "preview excerpt" }, mail.title), inbox && /* @__PURE__ */ React5.createElement("time", { title: date.toLocaleString() }, date.toLocaleDateString(), " ", time)), /* @__PURE__ */ React5.createElement("div", { className: "message" }, !inbox && /* @__PURE__ */ React5.createElement("small", null, date.toLocaleString()), mail.body, mail.original && /* @__PURE__ */ React5.createElement("details", { className: "original" }, /* @__PURE__ */ React5.createElement("summary", null, "查看完整邮件"), mail.original)));
}
function requested({ model, effort }) {
  return [model, effort && "推理强度 " + normalizeEffort(effort)].filter(Boolean).join(" · ");
}
function Options({ chat, draft, edit, busy }) {
  const label = requested(draft);
  function updateModel(model) {
    edit({ model, effort: draft.effort === "Persistent" && !isAstra(model) ? "" : draft.effort });
  }
  return /* @__PURE__ */ React5.createElement("details", { className: "options" }, /* @__PURE__ */ React5.createElement("summary", null, label ? "请求 " + label : "模型与推理", chat?.task ? " · 已绑定" : draft.existingTask ? " · 关联已有任务" : ""), /* @__PURE__ */ React5.createElement("div", { className: "preferences" }, /* @__PURE__ */ React5.createElement("label", null, "模型", /* @__PURE__ */ React5.createElement(
    "input",
    {
      "aria-label": "模型",
      list: "dot-models",
      placeholder: "不指定，可输入模型名称",
      maxLength: 64,
      disabled: busy,
      value: draft.model,
      onChange: (e) => updateModel(e.target.value)
    }
  )), /* @__PURE__ */ React5.createElement("datalist", { id: "dot-models" }, /* @__PURE__ */ React5.createElement("option", { value: "GPT-6.3 Astra" })), /* @__PURE__ */ React5.createElement("label", null, "推理强度", /* @__PURE__ */ React5.createElement("select", { "aria-label": "推理强度", disabled: busy, value: draft.effort, onChange: (e) => edit({ effort: e.target.value }) }, /* @__PURE__ */ React5.createElement("option", { value: "" }, "不指定"), efforts.map((level) => /* @__PURE__ */ React5.createElement("option", { key: level, disabled: level === "Persistent" && !isAstra(draft.model) }, level))))), /* @__PURE__ */ React5.createElement("small", null, "仅通过邮件请 Dot 设置。本对话沿用上次选择，实际设置以 Dot 确认为准。"), !chat && /* @__PURE__ */ React5.createElement("label", null, "关联已有任务（可选）", /* @__PURE__ */ React5.createElement(
    "input",
    {
      disabled: busy,
      value: draft.existingTask,
      placeholder: "填入 Codex 任务 ID 或链接，留空新建",
      onChange: (e) => edit({ existingTask: e.target.value })
    }
  )), chat?.task && /* @__PURE__ */ React5.createElement("small", null, "Codex 任务 ID　", chat.task));
}
function Binding({ chat, state, run, busy }) {
  const [task, change] = React5.useState(chat.task || "");
  const pending = !chat.review && state.turns[0]?.status === "sent" && !state.mails.length;
  return /* @__PURE__ */ React5.createElement("details", { className: "binding" }, /* @__PURE__ */ React5.createElement("summary", null, pending ? "正在建立对话，等待 Dot 返回任务 ID" : chat.task ? "任务 ID 存在冲突" : "缺少明确的任务 ID", " · 手动确认"), /* @__PURE__ */ React5.createElement("small", null, chat.task ? "来信与已绑定的任务不一致。请核对原 ID，确认后继续。" : chat.review ? "请核对历史任务，输入原任务 ID 或链接。绑定后无法更换。" : "可先写追问。收到明确的任务 ID 后即可发送，也可核对来信后手动绑定。绑定后无法更换。"), /* @__PURE__ */ React5.createElement("div", null, /* @__PURE__ */ React5.createElement(
    "input",
    {
      "aria-label": "Codex 任务 ID 或链接",
      placeholder: "Codex 任务 ID 或链接",
      value: task,
      readOnly: !!chat.task,
      onChange: (e) => change(e.target.value)
    }
  ), /* @__PURE__ */ React5.createElement("button", { disabled: !task.trim() || busy, onClick: () => run("bind", { chatId: chat.id, task, config: state.config }) }, chat.task ? "确认原任务" : "确认绑定")));
}
function Turn({ turn, mails }) {
  const latest = mails.at(-1);
  return /* @__PURE__ */ React5.createElement(React5.Fragment, null, /* @__PURE__ */ React5.createElement("article", { className: "user" }, /* @__PURE__ */ React5.createElement("b", null, "我"), /* @__PURE__ */ React5.createElement("small", null, new Date(turn.created).toLocaleString(), requested(turn) && " · 请求 " + requested(turn)), turn.prompt), /* @__PURE__ */ React5.createElement("article", null, !turn.answer && latest?.notice ? /* @__PURE__ */ React5.createElement("div", { className: "notice", role: "status" }, /* @__PURE__ */ React5.createElement("b", null, "Dot · ", latest.notice), latest.hint) : /* @__PURE__ */ React5.createElement(React5.Fragment, null, /* @__PURE__ */ React5.createElement("b", null, "Codex"), turn.answer || (turn.status === "sent" ? "邮件已发出，等待回传…" : "发送未确认，请检查 Gmail 已发送邮件。")), mails.map((m) => /* @__PURE__ */ React5.createElement(Letter, { key: m.id, mail: m }))));
}
function Conversation({ state, selected, run, busy, drafts }) {
  const chat = state.chats.find((c) => c.id === selected);
  const last = state.turns.at(-1);
  const [draft, setDraft] = React5.useState(() => drafts.get(selected) || {
    text: "",
    existingTask: "",
    model: last?.model || "",
    effort: normalizeEffort(last?.effort) || ""
  });
  function edit(update) {
    const next = { ...draft, ...update, id: crypto.randomUUID().replaceAll("-", "") };
    setDraft(next);
    drafts.set(selected, next);
  }
  const history = React5.useRef(null);
  const letters = /* @__PURE__ */ new Map();
  for (const mail of state.mails) {
    if (!letters.has(mail.turn)) letters.set(mail.turn, []);
    letters.get(mail.turn).push(readLetter(mail));
  }
  React5.useEffect(() => {
    history.current.scrollTop = history.current.scrollHeight;
  }, [last?.id, last?.answer]);
  const blocked = !state.connected ? "请在连接设置中确认 Google 账号和 Dot 邮箱" : !state.scope ? "请先在「连接设置 → 远程工具」中授权项目" : chat && chat.project !== state.scope.root ? "请切回原项目 " + chat.project : selected && !chat ? "请重新选择对话" : "";
  const needsTask = chat && (!chat.task || !!chat.review);
  async function submit() {
    const result = await run("send", {
      prompt: draft.text,
      existingTask: draft.existingTask.trim(),
      id: draft.id,
      grant: state.scope.id,
      chatId: selected,
      config: state.config,
      model: draft.model,
      effort: draft.effort
    });
    if (result) {
      drafts.delete(selected);
      setDraft({ text: "", existingTask: "", model: draft.model.trim(), effort: draft.effort });
    }
  }
  return /* @__PURE__ */ React5.createElement("main", { className: "chat" }, /* @__PURE__ */ React5.createElement("div", { className: "history", ref: history }, !chat && /* @__PURE__ */ React5.createElement("div", { className: "welcome" }, /* @__PURE__ */ React5.createElement("h3", null, "今天想让 Codex 做什么？"), /* @__PURE__ */ React5.createElement("p", null, draft.existingTask.trim() ? "发送后将关联并继续指定任务，不会另建对话。" : /* @__PURE__ */ React5.createElement(React5.Fragment, null, "发送第一条消息后，Dot 会在 ", state.config?.env || "云环境", " 新建独立任务。")), /* @__PURE__ */ React5.createElement("button", { disabled: busy || !!draft.text, onClick: () => edit({ text: "只检查远程连接，回复版本和授权有效期，不读写项目文件。" }) }, "填入连接测试")), state.turns.map((t) => /* @__PURE__ */ React5.createElement(Turn, { key: t.id, turn: t, mails: letters.get(t.id) || [] }))), needsTask && /* @__PURE__ */ React5.createElement(Binding, { ...{ chat, state, run, busy } }), /* @__PURE__ */ React5.createElement("footer", null, /* @__PURE__ */ React5.createElement(
    "textarea",
    {
      rows: 2,
      "aria-label": "输入任务",
      value: draft.text,
      maxLength: 16e3,
      disabled: busy,
      placeholder: "给 Codex 发送消息",
      onChange: (e) => edit({ text: e.target.value })
    }
  ), /* @__PURE__ */ React5.createElement(Options, { ...{ chat, draft, edit, busy } }), /* @__PURE__ */ React5.createElement("small", { className: "destination", title: state.scope?.root }, blocked || state.scope.root.split("/").pop() + " · " + state.config.env), /* @__PURE__ */ React5.createElement(
    "button",
    {
      disabled: !!blocked || !!needsTask || busy || !draft.text.trim(),
      className: "submit",
      onClick: submit,
      "aria-label": chat ? "发送追问" : "发送任务",
      title: chat ? "发送追问" : "发送任务"
    },
    /* @__PURE__ */ React5.createElement(Icon, { name: "arrow" })
  )));
}
function Dialog({ close, renderFactorySlot }) {
  const [menu, showMenu] = React5.useState(false);
  const [picking, setPicking] = React5.useState(false);
  const dialog = React5.useRef(null);
  const drafts = React5.useRef(/* @__PURE__ */ new Map());
  const [selected, select] = React5.useState("");
  const [state, update] = React5.useState(null);
  const [busy, setBusy] = React5.useState(false);
  const [warning, warn] = React5.useState("");
  const [mailError, mailWarn] = React5.useState("");
  const [epoch, refresh] = React5.useState(0);
  React5.useLayoutEffect(() => {
    if (picking) return;
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, [picking]);
  React5.useEffect(() => {
    let gone = false, timer;
    async function poll() {
      try {
        const data = await api2("view", { selected });
        if (!gone) {
          if (!data.enabled) select("setup");
          update({ ...data, selected });
        }
      } catch (err) {
        if (!gone) warn(err.message);
      }
      if (!gone) timer = setTimeout(poll, 3e3);
    }
    poll();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [selected, epoch]);
  async function sync() {
    try {
      await api2("sync");
      mailWarn("");
      refresh((n) => n + 1);
    } catch (err) {
      mailWarn(err.message);
    }
  }
  React5.useEffect(() => {
    if (!state?.connected) return;
    sync();
    const timer = setInterval(sync, 6e4);
    return () => clearInterval(timer);
  }, [state?.connected, state?.config?.dot, state?.config?.env]);
  async function run(op, args = {}) {
    if (busy) return;
    setBusy(true);
    warn("");
    const tab = op === "login" && window.open("about:blank", "_blank");
    try {
      if (op === "login" && !tab) throw Error("请允许本机网页打开登录窗口");
      const result = await api2(op, args);
      if (result.url) {
        tab.opener = null;
        tab.location.replace(result.url);
      }
      if (result.warning) warn(result.warning);
      if (result.selected) select(result.selected);
      if (["save", "disconnect", "toggle", "login"].includes(op)) {
        if (op === "toggle" || op === "save" && state.config?.sender !== state.identity) drafts.current.clear();
        mailWarn("");
      }
      if (op === "toggle") select("setup");
      refresh((n) => n + 1);
      return result;
    } catch (err) {
      if (tab) tab.close();
      warn(op === "send" || op === "direct" ? err.message + "。请先检查对话记录再决定是否重试。" : err.message);
    } finally {
      setBusy(false);
    }
  }
  function choose(id) {
    select(id);
    showMenu(false);
    warn("");
  }
  const title = { "": "新聊天", dot: "Dot", inbox: "Dot 收件箱", setup: "连接设置" }[selected] || state?.chats?.find((c) => c.id === selected)?.title;
  const problem = warning || state?.error || mailError;
  return /* @__PURE__ */ React5.createElement("dialog", { ref: dialog, className: "dotbox", onCancel: (event) => {
    if (menu) {
      event.preventDefault();
      showMenu(false);
    } else close();
  }, "aria-label": "Dot 对话" }, /* @__PURE__ */ React5.createElement("style", null, css2), /* @__PURE__ */ React5.createElement("header", null, /* @__PURE__ */ React5.createElement("button", { className: "menu", "aria-label": "聊天菜单", "aria-expanded": menu, onClick: () => showMenu(!menu) }, /* @__PURE__ */ React5.createElement(Icon, { name: "menu" })), /* @__PURE__ */ React5.createElement("strong", { className: "brand" }, "Codex Relay"), /* @__PURE__ */ React5.createElement("strong", { className: "page-title" }, title), /* @__PURE__ */ React5.createElement("small", { className: "mail-status" }, state?.enabled && (state.connected ? "Gmail 已连接" : state.waiting ? "等待 Google 授权" : state.identity ? "请确认账号" : "Gmail 未连接")), state?.connected && /* @__PURE__ */ React5.createElement("button", { onClick: sync, "aria-label": "检查来信", title: "检查来信" }, /* @__PURE__ */ React5.createElement(Icon, { name: "refresh" })), /* @__PURE__ */ React5.createElement("button", { onClick: close, "aria-label": "关闭", title: "关闭" }, /* @__PURE__ */ React5.createElement(Icon, { name: "close" }))), problem && /* @__PURE__ */ React5.createElement("div", { className: "warning", role: "alert" }, problem), !state && warning && /* @__PURE__ */ React5.createElement("div", { className: "history" }, /* @__PURE__ */ React5.createElement(RemotePanel, { ...{ renderFactorySlot, picking, setPicking } })), state && /* @__PURE__ */ React5.createElement("section", { className: menu ? "menu-open" : "" }, /* @__PURE__ */ React5.createElement(Navigation, { key: JSON.stringify(state.config), ...{ state, selected, busy, choose, run } }), menu && /* @__PURE__ */ React5.createElement("button", { className: "scrim", "aria-label": "收起菜单", onClick: () => showMenu(false) }), state.selected !== selected || !state.enabled && selected !== "setup" ? null : selected === "setup" ? /* @__PURE__ */ React5.createElement(Connections, { ...{ state, run, busy, renderFactorySlot, picking, setPicking } }) : selected === "dot" ? /* @__PURE__ */ React5.createElement(Direct, { ...{ state, run, busy }, drafts: drafts.current }) : selected === "inbox" ? /* @__PURE__ */ React5.createElement("div", { className: "history inbox" }, /* @__PURE__ */ React5.createElement("small", null, state.synced ? "上次同步 " + new Date(state.synced).toLocaleString() : "尚未同步"), state.mails.length ? state.mails.map((m) => /* @__PURE__ */ React5.createElement(Letter, { key: m.id, mail: readLetter(m), inbox: true })) : /* @__PURE__ */ React5.createElement("p", null, "暂无 Dot 来信")) : /* @__PURE__ */ React5.createElement(Conversation, { key: selected, ...{ state, selected, run, busy }, drafts: drafts.current })));
}
function Launcher({ wide, renderFactorySlot }) {
  const [open, setOpen] = React5.useState(false);
  return /* @__PURE__ */ React5.createElement("div", null, /* @__PURE__ */ React5.createElement(
    "button",
    {
      "aria-label": "Dot 对话",
      title: "Dot 对话",
      style: { padding: "6px 12px", cursor: "pointer", color: "inherit", border: 0, background: "transparent", font: "inherit" },
      onClick: () => setOpen(true)
    },
    /* @__PURE__ */ React5.createElement("span", { style: { display: "inline-flex", gap: 8, alignItems: "center" } }, /* @__PURE__ */ React5.createElement(Icon, { name: "dot" }), wide ? "Dot 对话" : "Dot")
  ), open && /* @__PURE__ */ React5.createElement(Dialog, { renderFactorySlot, close: () => setOpen(false) }));
}

// ui/index.tsx
var inject = ["slots"];
function apply(ctx) {
  const name = "sidebar.footer.action";
  ctx.slots.inject(name, () => ctx.slots.register({ name, id: "codex-relay", order: 54 }, Launcher));
}
return module.exports}});
