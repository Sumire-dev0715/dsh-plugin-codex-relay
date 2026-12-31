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

// ui/mail-sync.ts
var React = __toESM(require("react"), 1);
function useMailSync(state, api3, refresh) {
  const [status, set] = React.useState({ pending: false, error: "" });
  const check = React.useRef(() => {
  });
  const account = state?.connected ? JSON.stringify(state.config) : "";
  React.useEffect(() => {
    let stopped = false, pending = false, timer, failures = 0;
    async function sync() {
      if (pending || stopped) return;
      clearTimeout(timer);
      pending = true;
      set((last) => ({ ...last, pending: true }));
      try {
        await api3("sync");
        if (stopped) return;
        failures = 0;
        set({ pending: false, error: "" });
        refresh((n) => n + 1);
      } catch (err) {
        if (stopped) return;
        failures++;
        set({ pending: false, error: err.message });
      } finally {
        pending = false;
        if (!stopped) timer = setTimeout(sync, failures === 1 ? 1e4 : failures === 2 ? 3e4 : 6e4);
      }
    }
    set({ pending: false, error: "" });
    if (account) {
      check.current = sync;
      sync();
    }
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [account, api3, refresh]);
  return { ...status, check: () => check.current() };
}

// ui/dot.tsx
var React11 = __toESM(require("react"), 1);

// ui/composer.tsx
var React4 = __toESM(require("react"), 1);

// ui/icon.tsx
var React2 = __toESM(require("react"), 1);
var icons = {
  trash: /* @__PURE__ */ React2.createElement("path", { d: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" }),
  plus: /* @__PURE__ */ React2.createElement("path", { d: "M12 3v18M3 12h18" }),
  bolt: /* @__PURE__ */ React2.createElement("path", { d: "M13.8 2 4 13h6.7L9.5 22 20 10h-7.3z" }),
  check: /* @__PURE__ */ React2.createElement("path", { d: "m4 12 5 5L20 6" }),
  next: /* @__PURE__ */ React2.createElement("path", { d: "m9 5 7 7-7 7" }),
  file: /* @__PURE__ */ React2.createElement("path", { d: "M5 3h9l5 5v13H5zm9 0v6h5M9 13h6m-6 4h4" }),
  compose: /* @__PURE__ */ React2.createElement(React2.Fragment, null, /* @__PURE__ */ React2.createElement("path", { d: "M12 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6" }), /* @__PURE__ */ React2.createElement("path", { d: "m9 15 1-4 8-8a2.1 2.1 0 0 1 3 3l-8 8zM17 4l3 3" })),
  dot: /* @__PURE__ */ React2.createElement(React2.Fragment, null, /* @__PURE__ */ React2.createElement("path", { d: "M6.3 17.5A4.7 4.7 0 0 1 3.7 9a4.7 4.7 0 0 1 6.1-5 5.2 5.2 0 0 1 8.6 2.4 5 5 0 0 1 1 9.2 4.9 4.9 0 0 1-7 4.3 4.3 4.3 0 0 1-6.1-2.4Z" }), /* @__PURE__ */ React2.createElement("path", { d: "M7.4 9.5a2.4 2.4 0 0 1 2.9-1.9M13.5 7.1a2.5 2.5 0 0 1 2.6 2.1" })),
  inbox: /* @__PURE__ */ React2.createElement(React2.Fragment, null, /* @__PURE__ */ React2.createElement("rect", { x: "2.8", y: "4.8", width: "18.4", height: "14.4", rx: "3" }), /* @__PURE__ */ React2.createElement("path", { d: "m4 7 8 6 8-6" })),
  settings: /* @__PURE__ */ React2.createElement(React2.Fragment, null, /* @__PURE__ */ React2.createElement("path", { d: "M9.5 3.7 10 2h4l.5 1.7 2 1.2 1.8-.4 2.1 3.6-1.3 1.5v2.5l1.7 1.5-1.9 3.6-2.2-.3-2.1 1.3L14 21h-4l-.6-2.8-2.1-1.3-2.2.3-1.9-3.6 1.7-1.5V9.6L3.6 8.1l2.1-3.6 1.8.4z" }), /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "11.3", r: "3.1" })),
  folder: /* @__PURE__ */ React2.createElement("path", { d: "M2 7V5a1.5 1.5 0 0 1 1.5-1.5h5l2.6 3H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" }),
  openFolder: /* @__PURE__ */ React2.createElement(React2.Fragment, null, /* @__PURE__ */ React2.createElement("path", { d: "M2 18V5a1.5 1.5 0 0 1 1.5-1.5h5l2.5 3h8a2 2 0 0 1 2 2" }), /* @__PURE__ */ React2.createElement("path", { d: "m2 18 3-7h17l-3 8a2 2 0 0 1-2 1H4a2 2 0 0 1-2-2Z" })),
  addFolder: /* @__PURE__ */ React2.createElement("path", { d: "M11 20H4a2 2 0 0 1-2-2V5a1.5 1.5 0 0 1 1.5-1.5h5l2.6 3H20a2 2 0 0 1 2 2v3M18 13v8m-4-4h8" }),
  more: /* @__PURE__ */ React2.createElement("path", { d: "M5 12h.01M12 12h.01M19 12h.01", strokeWidth: "3" }),
  sort: /* @__PURE__ */ React2.createElement("path", { d: "M4 6h12M4 11h8M4 16h5m9-6v10m-3.5-3.5L18 20l3.5-3.5" }),
  arrow: /* @__PURE__ */ React2.createElement("path", { strokeWidth: "2.2", d: "M12 20V4m-7 7 7-7 7 7" }),
  menu: /* @__PURE__ */ React2.createElement("path", { d: "M4 6h16M4 12h16M4 18h12" }),
  close: /* @__PURE__ */ React2.createElement("path", { d: "m6 6 12 12m0-12L6 18" }),
  refresh: /* @__PURE__ */ React2.createElement("path", { d: "M20 10a8 8 0 1 0 0 5m0-11v6h-6" })
};
function Icon({ name, size: size2 = 20 }) {
  return /* @__PURE__ */ React2.createElement(
    "svg",
    {
      "aria-hidden": "true",
      width: size2,
      height: size2,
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

// ui/model-picker.tsx
var React3 = __toESM(require("react"), 1);

// src/cloud.js
var repository = "Sumire-dev0715/dsh-plugin-codex-relay";
var tag = "v0.9.0";
var digest = "a428a3a76a90bb16c0a48c2c9b9d1f5f8001e7268446ea1c631c7ddd483cfa62";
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
var models = [
  "GPT-6.3 Astra",
  "GPT-6.2 Astra",
  "GPT-6.2 Sol",
  "GPT-6.1 Terra",
  "GPT-6.1 Sol",
  "GPT-6 Astra",
  "GPT-6 Sol",
  "GPT-6 Luna",
  "GPT-5.6 Luna"
];
var efforts = ["Low", "Medium", "High", "XHigh", "Max", "Ultra", "Persistent"];
function normalizeEffort(value) {
  const index = ["低", "中", "高", "超高"].indexOf(value);
  return index < 0 ? value : efforts[index];
}
var isAstra = (model) => model === "GPT-6.3 Astra";
function initialChoices(saved) {
  const model = models.includes(saved?.model) ? saved.model : models[0];
  const level = normalizeEffort(saved?.effort);
  const valid = efforts.includes(level) && (level !== "Persistent" || isAstra(model));
  return { model, effort: valid ? level : "Low", tier: saved?.tier || "" };
}

// ui/model-picker.tsx
var levels = { Low: "低", Medium: "中", High: "高", XHigh: "超高", Max: "最大", Ultra: "极限", Persistent: "持续" };
function requested({ model, effort, tier }) {
  return [model, effort && levels[normalizeEffort(effort)], tier].filter(Boolean).join(" · ");
}
function ModelPicker({ draft, edit, busy }) {
  const root = React3.useRef(null);
  const button = React3.useRef(null);
  const [page, open] = React3.useState("");
  const { model, tier, effort } = draft;
  const fast = tier === "Fast";
  const choices = isAstra(model) ? efforts : efforts.slice(0, -1);
  const index = choices.indexOf(effort);
  const label = levels[effort];
  const toggle = () => open(page ? "" : "level");
  React3.useEffect(() => {
    if (busy) open("");
    const dialog = root.current.closest("dialog");
    function outside(event) {
      if (!root.current?.contains(event.target)) open("");
    }
    function shortcut(event) {
      if (event.ctrlKey && event.shiftKey && event.code === "KeyM" && !busy) {
        event.preventDefault();
        toggle();
      } else if (event.key === "Escape" && page) {
        event.preventDefault();
        open(page === "level" ? "" : "level");
        button.current.focus();
      }
    }
    dialog.addEventListener("pointerdown", outside);
    dialog.addEventListener("keydown", shortcut);
    return () => {
      dialog.removeEventListener("pointerdown", outside);
      dialog.removeEventListener("keydown", shortcut);
    };
  }, [page, busy]);
  function select(next) {
    const memory = { ...draft.memory, [model]: effort };
    const level = memory[next] ?? (effort === "Persistent" && !isAstra(next) ? "Low" : effort);
    edit({ model: next, effort: level, memory });
    open("level");
  }
  const tip = fast ? "Fast 已开 · 点击恢复 Standard" : "开启 Fast · 可能消耗更多额度";
  return /* @__PURE__ */ React3.createElement("div", { className: "model-picker", ref: root }, /* @__PURE__ */ React3.createElement(
    "button",
    {
      ref: button,
      type: "button",
      disabled: busy,
      className: "model-trigger",
      "aria-label": "模型与推理",
      "data-hint": page ? void 0 : "选择推理强度  Ctrl+Shift+M",
      "aria-expanded": !!page,
      onClick: toggle
    },
    fast && /* @__PURE__ */ React3.createElement(Icon, { name: "bolt", size: 16 }),
    /* @__PURE__ */ React3.createElement("strong", null, model),
    /* @__PURE__ */ React3.createElement("span", null, label)
  ), page && !busy && /* @__PURE__ */ React3.createElement("div", { className: "model-popup", role: "group", "aria-label": "选择模型与推理强度" }, page === "level" ? /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement(
    "button",
    {
      type: "button",
      className: "fast",
      "aria-pressed": fast,
      "aria-label": "Fast",
      "data-hint": tip,
      onClick: () => edit({ tier: fast ? "Standard" : "Fast" })
    },
    /* @__PURE__ */ React3.createElement(Icon, { name: "bolt", size: 19 })
  ), /* @__PURE__ */ React3.createElement("strong", { className: "level" }, label), /* @__PURE__ */ React3.createElement("button", { type: "button", className: "choose-model", "aria-label": "选择模型", onClick: () => open("models") }, /* @__PURE__ */ React3.createElement("span", null, model), /* @__PURE__ */ React3.createElement(Icon, { name: "next", size: 13 })), /* @__PURE__ */ React3.createElement("div", { className: "range", style: { "--progress": index / (choices.length - 1) } }, /* @__PURE__ */ React3.createElement("div", { className: "steps" }, choices.map((value) => /* @__PURE__ */ React3.createElement("i", { key: value }))), /* @__PURE__ */ React3.createElement(
    "input",
    {
      type: "range",
      min: "0",
      max: choices.length - 1,
      step: "1",
      value: index,
      "aria-label": "推理强度",
      "aria-valuetext": label,
      onChange: (e) => edit({ effort: choices[Number(e.target.value)] })
    }
  ))) : /* @__PURE__ */ React3.createElement("div", { className: "model-list" }, models.map((value) => /* @__PURE__ */ React3.createElement("button", { type: "button", key: value, "aria-pressed": model === value, onClick: () => select(value) }, /* @__PURE__ */ React3.createElement("span", null, value), value === model && /* @__PURE__ */ React3.createElement(Icon, { name: "check", size: 18 }))))));
}

// ui/composer.tsx
var image = (file2) => ["image/png", "image/jpeg", "image/gif", "image/webp"].includes(file2.type);
var size = (bytes) => bytes < 1024 ? bytes + " B" : bytes < 1048576 ? Math.ceil(bytes / 1024) + " KB" : (bytes / 1048576).toFixed(1) + " MB";
async function packFiles(files) {
  return Promise.all(files.map((file2) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file2.name, type: file2.type, data: reader.result.split(",")[1] });
    reader.onerror = () => reject(Error("读取附件失败，请重新选择"));
    reader.readAsDataURL(file2);
  })));
}
function SentFiles({ files }) {
  return files?.length ? /* @__PURE__ */ React4.createElement("div", { className: "sent-files" }, files.map((file2, i) => /* @__PURE__ */ React4.createElement("small", { key: i }, /* @__PURE__ */ React4.createElement(Icon, { name: "file", size: 15 }), file2.name, " · ", size(file2.size), " · ", file2.mail ? "邮件" : "Tailscale"))) : null;
}
function Thumbnail({ file: file2 }) {
  const [url, set] = React4.useState("");
  React4.useEffect(() => {
    const src = URL.createObjectURL(file2);
    set(src);
    return () => URL.revokeObjectURL(src);
  }, [file2]);
  return url && /* @__PURE__ */ React4.createElement("img", { src: url, alt: file2.name });
}
function Composer({ draft, edit, busy, blocked, waiting, submit, action, direct = false, web = false, destination }) {
  const area = React4.useRef(null);
  const upload = React4.useRef(null);
  const [error, warn] = React4.useState("");
  const [dragging, drag] = React4.useState(false);
  const { files = [], emailImages = false } = draft;
  const disabled = !!blocked || !!waiting || busy || !draft.text.trim() && !files.length;
  function keyDown(event) {
    if (event.key !== "Enter") return;
    event.stopPropagation();
    if (event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!disabled && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) submit();
  }
  const mailTip = "使用邮件发送图片：" + (emailImages ? "开" : "关");
  React4.useLayoutEffect(() => {
    const el = area.current;
    let width = 0;
    function fit() {
      width = el.clientWidth;
      el.style.height = "auto";
      el.style.height = el.scrollHeight + 1 + "px";
    }
    fit();
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== width) fit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [draft.text]);
  function add(incoming) {
    if (busy || !incoming.length) return;
    const next = [...files, ...incoming];
    if (next.some((f) => !f.size)) return warn("无法添加空文件或文件夹");
    if (next.length > 10 || next.reduce((n, f) => n + f.size, 0) > 10 * 1024 * 1024)
      return warn("每条消息最多 10 个附件，合计不超过 10 MiB");
    warn("");
    edit({ files: next });
    area.current.focus();
  }
  return /* @__PURE__ */ React4.createElement(React4.Fragment, null, (error || blocked) && /* @__PURE__ */ React4.createElement("small", { className: "composer-alert" }, error || blocked), /* @__PURE__ */ React4.createElement(
    "footer",
    {
      className: dragging ? "dragging" : "",
      onDragOver: (e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          drag(true);
        }
      },
      onDragLeave: (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) drag(false);
      },
      onDrop: (e) => {
        e.preventDefault();
        drag(false);
        add(e.dataTransfer.files);
      }
    },
    !!files.length && /* @__PURE__ */ React4.createElement("div", { className: "attachments" }, files.map((file2, i) => {
      const route = direct || !web && image(file2) && emailImages ? "邮件" : "Tailscale";
      return /* @__PURE__ */ React4.createElement("div", { key: i, className: "attachment", title: file2.name + " · " + size(file2.size) + " · " + route }, image(file2) ? /* @__PURE__ */ React4.createElement(Thumbnail, { file: file2 }) : /* @__PURE__ */ React4.createElement(React4.Fragment, null, /* @__PURE__ */ React4.createElement(Icon, { name: "file", size: 24 }), /* @__PURE__ */ React4.createElement("div", null, /* @__PURE__ */ React4.createElement("span", null, file2.name), /* @__PURE__ */ React4.createElement("small", null, size(file2.size)))), /* @__PURE__ */ React4.createElement("span", { className: "route" }, route), /* @__PURE__ */ React4.createElement(
        "button",
        {
          type: "button",
          disabled: busy,
          "aria-label": "移除 " + file2.name,
          onClick: () => {
            warn("");
            edit({ files: files.filter((_, j) => j !== i) });
          }
        },
        /* @__PURE__ */ React4.createElement(Icon, { name: "close", size: 13 })
      ));
    })),
    /* @__PURE__ */ React4.createElement(
      "textarea",
      {
        rows: 1,
        onKeyDown: keyDown,
        title: "Enter 发送，Shift+Enter 换行",
        ref: area,
        "aria-label": direct ? "给 Dot 发邮件" : "输入任务",
        value: draft.text,
        placeholder: direct ? "给 Dot 发邮件" : "给 Codex 发送消息",
        disabled: busy,
        maxLength: 16e3,
        onPaste: (e) => {
          if (e.clipboardData.files.length) {
            e.preventDefault();
            add(e.clipboardData.files);
          }
        },
        onChange: (e) => edit({ text: e.target.value })
      }
    ),
    /* @__PURE__ */ React4.createElement("div", { className: "toolbar" }, /* @__PURE__ */ React4.createElement("input", { type: "file", hidden: true, multiple: true, ref: upload, onChange: (e) => {
      add(e.target.files);
      e.target.value = "";
    } }), /* @__PURE__ */ React4.createElement(
      "button",
      {
        className: "tool",
        "aria-label": "添加附件",
        title: "添加图片或文件",
        disabled: busy,
        onClick: () => upload.current.click()
      },
      /* @__PURE__ */ React4.createElement(Icon, { name: "plus", size: 22 })
    ), web ? /* @__PURE__ */ React4.createElement("small", { className: "direct-to" }, "使用网页模型") : direct ? /* @__PURE__ */ React4.createElement("small", { className: "direct-to" }, destination) : /* @__PURE__ */ React4.createElement(React4.Fragment, null, /* @__PURE__ */ React4.createElement(
      "button",
      {
        type: "button",
        className: "tool email-images",
        "data-hint": mailTip,
        "aria-label": mailTip,
        "aria-pressed": emailImages,
        disabled: busy,
        onClick: () => edit({ emailImages: !emailImages })
      },
      /* @__PURE__ */ React4.createElement(Icon, { name: "inbox" })
    ), /* @__PURE__ */ React4.createElement(ModelPicker, { ...{ draft, edit, busy } })), /* @__PURE__ */ React4.createElement(
      "button",
      {
        disabled,
        className: "submit",
        onClick: submit,
        "aria-label": action,
        title: action
      },
      /* @__PURE__ */ React4.createElement(Icon, { name: "arrow" })
    ))
  ));
}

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
var React5 = __toESM(require("react"), 1);
var copyKey = 'clip.exe < "$HOME/.config/dsh-remote-tools/access.key"';
var urlPattern = /^https:\/\/[a-z\d-]+\.[a-z\d-]+\.ts\.net$/i;
function Copy({ text, children }) {
  const [result, set] = React5.useState("");
  React5.useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => set(""), 2500);
    return () => clearTimeout(timer);
  }, [result]);
  return /* @__PURE__ */ React5.createElement("button", { type: "button", disabled: !text, onClick: async () => {
    try {
      await navigator.clipboard.writeText(text);
      set("已复制");
    } catch {
      set("请手动复制");
    }
  } }, result || children);
}
function Guide() {
  const [input, edit] = React5.useState("");
  const url = input.trim().replace(/\/$/, "");
  const valid = urlPattern.test(url);
  return /* @__PURE__ */ React5.createElement("details", { className: "relay-guide" }, /* @__PURE__ */ React5.createElement("summary", null, "首次连接 · 配置 Codex 云环境"), /* @__PURE__ */ React5.createElement("section", null, /* @__PURE__ */ React5.createElement("style", null, `
        .relay-guide{padding:12px 0}
        .relay-guide summary{cursor:pointer;font-weight:600}
        .relay-guide summary:hover{color:#5681eb}
        .relay-guide code{overflow-wrap:anywhere}
      `), /* @__PURE__ */ React5.createElement("b", null, "1　工具仓库"), /* @__PURE__ */ React5.createElement("small", null, "新聊天会请 Dot 指定 ", repository, "。Codex 从 ", tag, " 获取客户端并校验，无需编辑云环境脚本。"), /* @__PURE__ */ React5.createElement("b", null, "2　连接 Tailscale"), /* @__PURE__ */ React5.createElement("small", null, "本机和云环境加入同一私有网络。用 Serve 将 HTTPS 443 转到 127.0.0.1:18765。保留已有路由，不要转发 DSH Web 或使用 Funnel。"), /* @__PURE__ */ React5.createElement("div", { className: "row" }, /* @__PURE__ */ React5.createElement("code", null, "DSH_REMOTE_URL"), /* @__PURE__ */ React5.createElement(Copy, { text: "DSH_REMOTE_URL" }, "复制变量名")), /* @__PURE__ */ React5.createElement("div", { className: "row" }, /* @__PURE__ */ React5.createElement("label", null, "环境变量值", /* @__PURE__ */ React5.createElement(
    "input",
    {
      "aria-label": "Tailscale HTTPS 地址",
      value: input,
      onChange: (e) => edit(e.target.value),
      placeholder: "https://机器名.网络名.ts.net"
    }
  )), /* @__PURE__ */ React5.createElement(Copy, { text: valid ? url : "" }, "复制地址")), input && !valid && /* @__PURE__ */ React5.createElement("small", null, "请粘贴 Serve 的完整 HTTPS 地址，不含端口和路径。"), /* @__PURE__ */ React5.createElement("b", null, "3　设置 HTTP 密钥"), /* @__PURE__ */ React5.createElement("div", { className: "row" }, /* @__PURE__ */ React5.createElement("code", null, "DSH_REMOTE_KEY"), /* @__PURE__ */ React5.createElement(Copy, { text: "DSH_REMOTE_KEY" }, "复制密钥名")), /* @__PURE__ */ React5.createElement("small", null, "限制为 ", valid ? url : "你的 Serve 主机", "，可选时再限定 POST /v1/。在本机 WSL 运行下方命令，将剪贴板内容直接粘贴到 HTTP 密钥框。不要粘贴给 Dot。"), /* @__PURE__ */ React5.createElement("div", { className: "row" }, /* @__PURE__ */ React5.createElement("code", null, copyKey), /* @__PURE__ */ React5.createElement(Copy, { text: copyKey }, "复制 WSL 命令")), /* @__PURE__ */ React5.createElement("b", null, "4　验证连接"), /* @__PURE__ */ React5.createElement("small", null, "授权临时项目后，复制检查要求，在 Codex 云任务中发送。"), /* @__PURE__ */ React5.createElement("div", null, /* @__PURE__ */ React5.createElement(Copy, { text: prepare + "\n只检查连接，回复版本和授权有效期，不读写本机项目文件。" }, "复制检查要求"))));
}

// ui/panel.tsx
var React6 = __toESM(require("react"), 1);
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
  const [expanded, expand] = React6.useState(false);
  const [log, show] = React6.useState("");
  const seconds = Math.max(0, Math.floor((Date.now() - job.startedAt) / 1e3));
  const elapsed = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  const stopping = job.status === "stopping";
  React6.useEffect(() => {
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
  return /* @__PURE__ */ React6.createElement("section", { "aria-label": "运行中任务" }, /* @__PURE__ */ React6.createElement("header", null, /* @__PURE__ */ React6.createElement("div", null, /* @__PURE__ */ React6.createElement("h3", null, stopping ? "正在停止" : "命令运行中", " · ", elapsed), /* @__PURE__ */ React6.createElement("small", null, "任务 ", job.id.slice(0, 8))), /* @__PURE__ */ React6.createElement("div", { className: "row" }, /* @__PURE__ */ React6.createElement("button", { "aria-expanded": expanded, onClick: () => expand(!expanded) }, expanded ? "收起日志" : "查看日志"), /* @__PURE__ */ React6.createElement("button", { className: "stop", disabled: busy || stopping, onClick: onStop }, "停止命令"))), expanded && /* @__PURE__ */ React6.createElement("pre", { className: "command-log", tabIndex: 0 }, log));
}
function RemotePanel({ renderFactorySlot, picking, setPicking }) {
  const [state, set] = React6.useState(null), [busy, lock] = React6.useState(false);
  const [adding, setAdding] = React6.useState(false);
  const [addingSession, setAddingSession] = React6.useState(false);
  const [modelLoading, setModelLoading] = React6.useState(false);
  const [sessionQuery, setSessionQuery] = React6.useState("");
  const [showAllSessions, setShowAllSessions] = React6.useState(false);
  const sessionEdits = React6.useRef(0);
  const [f, change] = React6.useState({
    root: "",
    minutes: 120,
    continuous: false,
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
  const [message, say] = React6.useState(""), [opts, options] = React6.useState({}), [models2, modelList] = React6.useState([]);
  const [provider, choose] = React6.useState("opencode-go");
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
  React6.useEffect(() => {
    let live = true;
    void act(async () => {
      const s = await api("state");
      if (!live) return;
      set(s);
      const a2 = s.active ?? s.saved ?? {}, d = a2.agent ?? a2.defaults ?? {};
      patch({
        root: a2.root ?? "",
        minutes: s.saved?.minutes ?? 120,
        continuous: s.active?.until === null,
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
  React6.useEffect(() => {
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
  React6.useEffect(() => {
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
  React6.useEffect(() => {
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
  const tick = (key, label, extra = {}) => /* @__PURE__ */ React6.createElement("label", { className: "tick" }, /* @__PURE__ */ React6.createElement(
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
        ...f.continuous ? { continuous: true } : { minutes: Number(f.minutes) },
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
  return /* @__PURE__ */ React6.createElement("div", { className: "insp-panel" }, /* @__PURE__ */ React6.createElement("style", null, css), /* @__PURE__ */ React6.createElement("header", null, /* @__PURE__ */ React6.createElement("h2", null, "项目连接"), /* @__PURE__ */ React6.createElement("span", { className: "flag " + (state?.listening ? "live" : "") }, state?.listening ? "本机已监听" : a ? "等待监听" : "未授权")), /* @__PURE__ */ React6.createElement("small", null, "DSH Codex Relay · ", "0.9.0", "　仅限已认证的私有连接"), /* @__PURE__ */ React6.createElement(Guide, null), a && /* @__PURE__ */ React6.createElement("section", null, /* @__PURE__ */ React6.createElement("div", null, /* @__PURE__ */ React6.createElement("b", { style: { overflowWrap: "anywhere" } }, a.root), /* @__PURE__ */ React6.createElement("small", null, a.permission ? labels[a.permission] : "旧授权（命令关闭）", " · ", a.until === null ? "持续授权 · 重启后失效" : new Date(a.until).toLocaleString() + " 到期", " · Agent", " ", a.agent ? "已启用" : "关闭")), a.agent && /* @__PURE__ */ React6.createElement("small", null, "默认模型　", a.agent.routes[0]), /* @__PURE__ */ React6.createElement("div", null, /* @__PURE__ */ React6.createElement(
    "button",
    {
      className: "stop",
      disabled: busy,
      onClick: () => act(async () => {
        set(await api("off"));
        patch({ agent: false, sessions: [], continuous: false, permission: "read-only" });
        say("已撤销授权。");
      })
    },
    "立即断开"
  ))), state?.command && /* @__PURE__ */ React6.createElement(
    RunningCommand,
    {
      key: state.command.id,
      job: state.command,
      busy,
      onStop: () => act(async () => {
        set(await api("command-stop", { id: state.command.id }));
      })
    }
  ), /* @__PURE__ */ React6.createElement("section", null, /* @__PURE__ */ React6.createElement("h3", null, "项目授权"), /* @__PURE__ */ React6.createElement("div", null, /* @__PURE__ */ React6.createElement("label", { htmlFor: "insp-remote-root" }, "WSL 项目绝对路径"), /* @__PURE__ */ React6.createElement("div", { className: "path-field" }, /* @__PURE__ */ React6.createElement(
    "input",
    {
      id: "insp-remote-root",
      value: f.root,
      placeholder: "/home/user/projects/demo",
      onChange: (e) => {
        patch({ root: e.target.value, sessions: [], continuous: false, permission: "read-only" });
        options({ ...opts, sessions: [] });
      }
    }
  ), /* @__PURE__ */ React6.createElement(
    "button",
    {
      type: "button",
      title: "选择文件夹",
      "aria-label": "选择文件夹",
      disabled: busy,
      onClick: () => setPicking(true)
    },
    /* @__PURE__ */ React6.createElement(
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
      /* @__PURE__ */ React6.createElement("path", { d: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" })
    )
  ))), renderFactorySlot?.("directory.browser", {
    open: picking,
    busy: false,
    onPicked: (path) => {
      setPicking(false);
      patch({ root: path, sessions: [], continuous: false, permission: "read-only" });
      options({ ...opts, sessions: [] });
    },
    onCancel: () => setPicking(false),
    onError: (message2) => {
      setPicking(false);
      say("未完成 · 无法选择文件夹：" + message2);
    }
  }), /* @__PURE__ */ React6.createElement("div", null, tick("continuous", "持续授权"), /* @__PURE__ */ React6.createElement("small", null, f.continuous ? "不按时间到期。重启 DSH、重载插件或立即断开后失效。关闭面板不影响授权。" : "限时授权可设为 1–480 分钟。")), /* @__PURE__ */ React6.createElement("div", { className: "row" }, !f.continuous && /* @__PURE__ */ React6.createElement("label", null, "有效期（分钟）", /* @__PURE__ */ React6.createElement(
    "input",
    {
      type: "number",
      min: 1,
      max: 480,
      value: f.minutes,
      onChange: (e) => patch({ minutes: e.target.value })
    }
  )), /* @__PURE__ */ React6.createElement("label", null, "远程会话权限", /* @__PURE__ */ React6.createElement("select", { "aria-label": "远程会话权限", value: f.permission, onChange: (e) => patch({ permission: e.target.value }) }, Object.entries(labels).map(([id, label]) => /* @__PURE__ */ React6.createElement("option", { key: id, value: id }, label))))), /* @__PURE__ */ React6.createElement("div", null, /* @__PURE__ */ React6.createElement("small", null, "所有持有密钥的客户端均可执行 Bash。只读和工作区修改限制本机写入，仍可能读取项目外文件、联网或通过 SSH 修改服务器。"), f.permission === "danger-full-access" && /* @__PURE__ */ React6.createElement("strong", null, "完全访问允许以当前系统用户的权限操作整台主机。")), /* @__PURE__ */ React6.createElement("details", null, /* @__PURE__ */ React6.createElement("summary", null, "本地网页预览（可选）"), /* @__PURE__ */ React6.createElement("label", null, "开发站点端口 · 留空关闭", /* @__PURE__ */ React6.createElement("input", { type: "number", value: f.site, onChange: (e) => patch({ site: e.target.value }) })), /* @__PURE__ */ React6.createElement("label", null, "Chromium 路径", /* @__PURE__ */ React6.createElement("input", { value: f.chromium, onChange: (e) => patch({ chromium: e.target.value }) })))), /* @__PURE__ */ React6.createElement("section", null, /* @__PURE__ */ React6.createElement("h3", null, "本机 Agent 与会话"), tick("agent", "允许委派给本机 Agent"), /* @__PURE__ */ React6.createElement("small", null, "会消耗本机供应商额度。一次委派可能有多次模型请求。新会话使用所选权限，续接沿用原模型和权限。"), /* @__PURE__ */ React6.createElement("div", null, /* @__PURE__ */ React6.createElement("b", null, "允许的模型"), /* @__PURE__ */ React6.createElement("small", null, "首行为默认，最多 12 个。只保留愿意授权的型号。")), /* @__PURE__ */ React6.createElement("div", { className: "model-list" }, f.routes.map((r, i) => /* @__PURE__ */ React6.createElement("div", { className: "model-row", key: r }, /* @__PURE__ */ React6.createElement("span", { className: "name" }, r), i === 0 && /* @__PURE__ */ React6.createElement("span", { className: "badge" }, "默认"), i > 0 && /* @__PURE__ */ React6.createElement(
    "button",
    {
      type: "button",
      className: "icon-btn",
      title: "设为默认",
      "aria-label": "设为默认：" + r,
      onClick: () => patch({ routes: [r, ...f.routes.filter((x) => x !== r)] })
    },
    /* @__PURE__ */ React6.createElement(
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
      /* @__PURE__ */ React6.createElement("path", { d: "M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.9z" })
    )
  ), /* @__PURE__ */ React6.createElement(
    "button",
    {
      type: "button",
      className: "icon-btn danger",
      title: "移除",
      "aria-label": "移除：" + r,
      disabled: busy || f.routes.length <= 1,
      onClick: () => patch({ routes: f.routes.filter((x) => x !== r) })
    },
    /* @__PURE__ */ React6.createElement(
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
      /* @__PURE__ */ React6.createElement("path", { d: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6" })
    )
  )))), /* @__PURE__ */ React6.createElement("div", null, /* @__PURE__ */ React6.createElement(
    "button",
    {
      type: "button",
      disabled: busy || f.routes.length >= 12,
      onClick: openAddModel
    },
    "+ 添加模型"
  )), /* @__PURE__ */ React6.createElement("label", null, "新会话预设", /* @__PURE__ */ React6.createElement("select", { value: f.preset, onChange: (e) => patch({ preset: e.target.value }) }, /* @__PURE__ */ React6.createElement("option", { value: "" }, "DSH 默认"), opts.presets?.map((p) => /* @__PURE__ */ React6.createElement("option", { key: p }, p)))), /* @__PURE__ */ React6.createElement("div", null, /* @__PURE__ */ React6.createElement("b", null, "授权对话", f.sessions?.length ? `（${f.sessions.length}）` : ""), /* @__PURE__ */ React6.createElement("small", null, "Codex 新建的对话会自动加入；也可手动添加其他已打开的同项目对话。")), knownSessions && f.sessions?.length ? /* @__PURE__ */ React6.createElement("div", { className: "session-list" + (showAllSessions ? " expanded" : "") }, (showAllSessions ? f.sessions : f.sessions.slice(0, 3)).map((id) => {
    const s = knownSessions.get(id) ?? { id, title: id, model: "", status: "unavailable" };
    return /* @__PURE__ */ React6.createElement("div", { className: "session-row", key: id }, /* @__PURE__ */ React6.createElement("div", { className: "meta" }, /* @__PURE__ */ React6.createElement("span", { className: "title", title: s.title }, s.title), /* @__PURE__ */ React6.createElement("small", { title: id }, [s.model, s.status].filter(Boolean).join(" · ") || id)), /* @__PURE__ */ React6.createElement(
      "button",
      {
        type: "button",
        className: "icon-btn danger",
        title: "移除授权",
        "aria-label": "移除授权：" + s.title,
        disabled: busy,
        onClick: () => removeSession(id)
      },
      /* @__PURE__ */ React6.createElement(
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
        /* @__PURE__ */ React6.createElement("path", { d: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6" })
      )
    ));
  })) : /* @__PURE__ */ React6.createElement("small", null, "尚未授权任何已打开对话。Codex 新建的对话会自动出现在这里。"), /* @__PURE__ */ React6.createElement("div", { className: "row" }, f.sessions?.length > 3 && /* @__PURE__ */ React6.createElement("button", { type: "button", onClick: () => setShowAllSessions((v) => !v) }, showAllSessions ? "收起对话" : `展开全部 ${f.sessions.length} 个对话`), /* @__PURE__ */ React6.createElement("button", { type: "button", disabled: busy, onClick: openAddSession }, "+ 添加对话")), /* @__PURE__ */ React6.createElement("small", null, "只添加可信对话。共享后远端可查询会话 ID 并继续对话，历史上下文可能影响模型回复。")), /* @__PURE__ */ React6.createElement("footer", null, /* @__PURE__ */ React6.createElement("button", { disabled: busy || !state?.ready || !f.root, className: "primary", onClick: enable }, f.continuous ? a ? "应用持续授权" : "开启持续授权" : a ? "应用并重新计时" : "开启授权"), /* @__PURE__ */ React6.createElement("small", null, "重新授权会停止运行中的命令并清空结果。")), /* @__PURE__ */ React6.createElement("div", { role: "status" }, message), state?.history?.length > 0 && /* @__PURE__ */ React6.createElement("section", null, /* @__PURE__ */ React6.createElement("h3", null, "最近的访问"), state.history.map((r, i) => /* @__PURE__ */ React6.createElement("small", { key: i }, new Date(r.at).toLocaleString(), "　", r.op, "　HTTP ", r.status))), adding && /* @__PURE__ */ React6.createElement(
    "div",
    {
      className: "modal",
      onMouseDown: (e) => {
        if (e.target === e.currentTarget) setAdding(false);
      }
    },
    /* @__PURE__ */ React6.createElement(
      "div",
      {
        className: "modal-card",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "insp-add-model-title"
      },
      /* @__PURE__ */ React6.createElement("header", null, /* @__PURE__ */ React6.createElement("h3", { id: "insp-add-model-title" }, "添加模型"), /* @__PURE__ */ React6.createElement(
        "button",
        {
          type: "button",
          className: "icon-btn",
          title: "关闭",
          "aria-label": "关闭",
          onClick: () => setAdding(false)
        },
        /* @__PURE__ */ React6.createElement(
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
          /* @__PURE__ */ React6.createElement("path", { d: "M6 6l12 12M18 6L6 18" })
        )
      )),
      /* @__PURE__ */ React6.createElement("label", null, "本机供应商", /* @__PURE__ */ React6.createElement("select", { value: provider, onChange: (e) => choose(e.target.value) }, (opts.providers ?? []).map((p) => /* @__PURE__ */ React6.createElement("option", { key: p }, p)))),
      /* @__PURE__ */ React6.createElement("div", { className: "modal-list" }, modelLoading ? /* @__PURE__ */ React6.createElement("small", null, "正在读取模型…") : models2.length ? models2.map((m) => {
        const full = provider + "/" + m;
        const added = f.routes.includes(full);
        return /* @__PURE__ */ React6.createElement(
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
          /* @__PURE__ */ React6.createElement("span", null, m),
          /* @__PURE__ */ React6.createElement("span", null, added ? "已添加" : f.routes.length >= 12 ? "已满" : "添加")
        );
      }) : /* @__PURE__ */ React6.createElement("small", null, "该供应商没有可用模型。")),
      /* @__PURE__ */ React6.createElement("footer", null, /* @__PURE__ */ React6.createElement("button", { type: "button", onClick: () => setAdding(false) }, "完成"), /* @__PURE__ */ React6.createElement("small", null, "只保留愿意授权的型号，最多 12 个。"))
    )
  ), addingSession && /* @__PURE__ */ React6.createElement(
    "div",
    {
      className: "modal",
      onMouseDown: (e) => {
        if (e.target === e.currentTarget) setAddingSession(false);
      }
    },
    /* @__PURE__ */ React6.createElement(
      "div",
      {
        className: "modal-card",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "insp-add-session-title"
      },
      /* @__PURE__ */ React6.createElement("header", null, /* @__PURE__ */ React6.createElement("h3", { id: "insp-add-session-title" }, "添加对话"), /* @__PURE__ */ React6.createElement(
        "button",
        {
          type: "button",
          className: "icon-btn",
          title: "关闭",
          "aria-label": "关闭",
          onClick: () => setAddingSession(false)
        },
        /* @__PURE__ */ React6.createElement(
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
          /* @__PURE__ */ React6.createElement("path", { d: "M6 6l12 12M18 6L6 18" })
        )
      )),
      /* @__PURE__ */ React6.createElement("label", null, "搜索对话", /* @__PURE__ */ React6.createElement(
        "input",
        {
          value: sessionQuery,
          placeholder: "标题、模型或会话 ID",
          onChange: (e) => setSessionQuery(e.target.value)
        }
      )),
      /* @__PURE__ */ React6.createElement("div", { className: "modal-list" }, candidates.length ? candidates.map((s) => /* @__PURE__ */ React6.createElement(
        "button",
        {
          key: s.id,
          type: "button",
          className: "choice",
          disabled: busy,
          onClick: () => addSession(s.id)
        },
        /* @__PURE__ */ React6.createElement("span", { className: "choice-main" }, /* @__PURE__ */ React6.createElement("span", { className: "choice-title" }, s.title), /* @__PURE__ */ React6.createElement("small", null, [s.model, s.status].filter(Boolean).join(" · "))),
        /* @__PURE__ */ React6.createElement("span", null, "添加")
      )) : /* @__PURE__ */ React6.createElement("small", null, "没有可添加的同项目对话。请先在 DSH Web 中打开目标会话。")),
      /* @__PURE__ */ React6.createElement("footer", null, /* @__PURE__ */ React6.createElement("button", { type: "button", onClick: () => setAddingSession(false) }, "完成"), /* @__PURE__ */ React6.createElement("small", null, "只显示当前项目、权限和模型符合要求的已打开对话。"))
    )
  ));
}

// ui/direct.tsx
var React7 = __toESM(require("react"), 1);
function Message({ mail }) {
  const letter = mail.outgoing ? mail : readLetter(mail);
  return /* @__PURE__ */ React7.createElement("article", { className: mail.outgoing ? "user" : "" }, /* @__PURE__ */ React7.createElement("small", null, mail.outgoing ? "我" : "Dot", " · ", new Date(mail.created).toLocaleString(), !!mail.outgoing && !mail.thread && " · 发送未确认，请检查 Gmail"), /* @__PURE__ */ React7.createElement(SentFiles, { files: mail.files }), letter.body, letter.original && /* @__PURE__ */ React7.createElement("details", { className: "original" }, /* @__PURE__ */ React7.createElement("summary", null, "查看完整邮件"), letter.original));
}
function Direct({ state, run, drafts, busy }) {
  const [draft, set] = React7.useState(() => drafts.get("dot") || { text: "" });
  const history = React7.useRef(null);
  const last = state.direct.at(-1);
  React7.useEffect(() => {
    history.current.scrollTop = history.current.scrollHeight;
  }, [last?.id]);
  function edit(update) {
    const next = { ...draft, ...update, id: crypto.randomUUID().replaceAll("-", "") };
    drafts.set("dot", next);
    set(next);
  }
  async function submit() {
    const sent = await run("direct", { config: state.config, prompt: draft.text.trim() ? draft.text : "请查看附件。", files: draft.files, id: draft.id });
    if (sent) {
      drafts.delete("dot");
      set({ text: "" });
    }
  }
  return /* @__PURE__ */ React7.createElement("main", { className: "chat" }, /* @__PURE__ */ React7.createElement("div", { className: "history", ref: history }, !last && /* @__PURE__ */ React7.createElement("div", { className: "welcome" }, /* @__PURE__ */ React7.createElement(Icon, { name: "dot", size: 42 }), /* @__PURE__ */ React7.createElement("h3", null, "和 Dot 聊聊"), /* @__PURE__ */ React7.createElement("p", null, "直接发送邮件，不附加 Codex 任务指令。回复会在这里显示。")), state.direct.map((m) => /* @__PURE__ */ React7.createElement(Message, { key: (m.outgoing ? "out" : "in") + m.id, mail: m }))), /* @__PURE__ */ React7.createElement(
    Composer,
    {
      ...{ draft, edit, busy, submit },
      direct: true,
      action: "发送给 Dot",
      blocked: state.connected ? "" : "请先在连接设置中连接 Gmail",
      destination: state.connected ? "邮件 · " + state.config.dot : ""
    }
  ));
}

// ui/navigation.tsx
var React9 = __toESM(require("react"), 1);

// ui/chat-menu.tsx
var React8 = __toESM(require("react"), 1);
function place(panel, anchor, secondary = false) {
  const box = panel.closest("dialog").getBoundingClientRect();
  const rect = anchor.getBoundingClientRect();
  const clamp = (value, min, max) => Math.max(min + 8, Math.min(value, max - 8));
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const left = secondary ? rect.right + 11 : rect.left;
  const top = secondary ? rect.top - 6 : rect.bottom + 3;
  panel.style.left = clamp(left, box.left, box.right - width) + "px";
  panel.style.top = clamp(top, box.top, box.bottom - height) + "px";
}
function ChatMenu({ action, state, close, run, busy, reveal }) {
  const { anchor, chat } = action;
  const [page, show] = React8.useState("main");
  const [name, rename] = React8.useState(chat.title);
  const root = React8.useRef(null);
  const main = React8.useRef(null);
  const move = React8.useRef(null);
  const folders = React8.useRef(null);
  const compact = anchor.closest("dialog").clientWidth < 520;
  const moving = page === "move";
  const deleting = page === "delete";
  const editing = deleting || page === "rename";
  React8.useLayoutEffect(() => {
    const panel = main.current || folders.current;
    place(panel, anchor);
    if (moving && !compact) place(folders.current, move.current, true);
    if (!editing && !moving) main.current.querySelector("button")?.focus({ preventScroll: true });
    if (moving && compact) folders.current.querySelector("button")?.focus({ preventScroll: true });
  }, [page, compact, state.folders.length]);
  React8.useEffect(() => {
    function outside(event) {
      if (!root.current?.contains(event.target) && !anchor.contains(event.target)) close();
    }
    function escape(event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      if (page !== "main") show("main");
      else {
        close();
        anchor.focus({ preventScroll: true });
      }
    }
    const rail = anchor.closest(".recents");
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape, true);
    window.addEventListener("resize", close);
    rail?.addEventListener("scroll", close);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape, true);
      window.removeEventListener("resize", close);
      rail?.removeEventListener("scroll", close);
    };
  }, [anchor, page, close]);
  async function change(op, args) {
    const result = await run(op, { ...args, chatId: chat.id, config: state.config });
    if (!result) return;
    if (op === "move") reveal(args.folderId);
    close();
  }
  function keys(e) {
    if (editing) return;
    if (e.key === "ArrowRight" && e.target === move.current) {
      e.preventDefault();
      show("move");
      requestAnimationFrame(() => folders.current?.querySelector("button:not(:disabled)")?.focus());
    }
    if (e.key === "ArrowLeft" && moving) {
      e.preventDefault();
      show("main");
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const buttons = [...e.target.closest(".chat-popup").querySelectorAll("button:not(:disabled)")];
    const step = e.key === "ArrowDown" ? 1 : -1;
    buttons[(buttons.indexOf(e.target) + step + buttons.length) % buttons.length]?.focus();
  }
  return /* @__PURE__ */ React8.createElement("div", { className: "chat-actions", ref: root, onKeyDown: keys }, editing ? /* @__PURE__ */ React8.createElement("form", { ref: main, className: "chat-popup chat-confirm", onSubmit: (event) => {
    event.preventDefault();
    if (busy) return;
    if (deleting) change("deleteChat", { confirm: true });
    else if (name.trim()) change("renameChat", { name });
  } }, /* @__PURE__ */ React8.createElement("b", null, deleting ? "删除本机聊天？" : "重命名聊天"), deleting ? /* @__PURE__ */ React8.createElement("p", null, "「", chat.title, "」的本机聊天记录和待取附件将删除。Dot 收件箱、Gmail 和云端对话会保留，运行中的任务不会停止。") : /* @__PURE__ */ React8.createElement(
    "input",
    {
      "aria-label": "聊天名称",
      maxLength: 80,
      autoFocus: true,
      onFocus: (e) => e.target.select(),
      value: name,
      onChange: (e) => rename(e.target.value)
    }
  ), /* @__PURE__ */ React8.createElement("div", null, /* @__PURE__ */ React8.createElement("button", { type: "button", autoFocus: deleting, disabled: busy, onClick: close }, "取消"), /* @__PURE__ */ React8.createElement("button", { className: deleting ? "danger" : "primary", type: "submit", disabled: busy || !deleting && !name.trim() }, deleting ? "确认删除" : "保存"))) : /* @__PURE__ */ React8.createElement(React8.Fragment, null, (!compact || !moving) && /* @__PURE__ */ React8.createElement("div", { className: "chat-popup", ref: main, role: "group", "aria-label": "聊天操作" }, /* @__PURE__ */ React8.createElement("button", { type: "button", onMouseEnter: () => show("main"), onClick: () => show("rename") }, /* @__PURE__ */ React8.createElement(Icon, { name: "compose", size: 17 }), "重命名"), /* @__PURE__ */ React8.createElement(
    "button",
    {
      type: "button",
      ref: move,
      "aria-expanded": moving,
      onPointerEnter: (e) => {
        if (!compact && e.pointerType === "mouse") show("move");
      },
      onClick: () => show("move")
    },
    /* @__PURE__ */ React8.createElement(Icon, { name: "folder", size: 17 }),
    "移动到",
    /* @__PURE__ */ React8.createElement("span", { className: "aside" }, /* @__PURE__ */ React8.createElement(Icon, { name: "next", size: 15 }))
  ), /* @__PURE__ */ React8.createElement("hr", null), /* @__PURE__ */ React8.createElement("button", { type: "button", className: "danger", onMouseEnter: () => show("main"), onClick: () => show("delete") }, /* @__PURE__ */ React8.createElement(Icon, { name: "trash", size: 17 }), "删除")), moving && /* @__PURE__ */ React8.createElement("div", { className: "chat-popup folder-targets", ref: folders, role: "group", "aria-label": "目标文件夹" }, compact && /* @__PURE__ */ React8.createElement("button", { type: "button", onClick: () => show("main") }, "‹　返回"), state.folders.map((folder) => /* @__PURE__ */ React8.createElement(
    "button",
    {
      type: "button",
      key: folder.id,
      title: folder.name,
      disabled: busy || chat.folder === folder.id,
      onClick: () => change("move", { folderId: folder.id })
    },
    /* @__PURE__ */ React8.createElement(Icon, { name: "folder", size: 17 }),
    /* @__PURE__ */ React8.createElement("span", null, folder.name),
    chat.folder === folder.id && /* @__PURE__ */ React8.createElement("span", { className: "aside" }, /* @__PURE__ */ React8.createElement(Icon, { name: "check", size: 17 }))
  )))));
}

// ui/navigation.tsx
var alphabet = new Intl.Collator("zh-CN", { numeric: true, sensitivity: "base" });
function Organizer({ action, state, busy, run, close, reveal }) {
  const { folder } = action;
  const [name, setName] = React9.useState(folder?.name || "");
  const [deleting, confirmDelete] = React9.useState(false);
  const label = deleting ? "删除文件夹" : folder ? "重命名文件夹" : "新建文件夹";
  async function submit(event) {
    event.preventDefault();
    const op = deleting ? "deleteFolder" : folder ? "renameFolder" : "createFolder";
    const result = await run(op, { config: state.config, name, folderId: folder?.id });
    if (result) {
      if (deleting) reveal("default");
      close();
    }
  }
  return /* @__PURE__ */ React9.createElement("form", { className: "organizer", onSubmit: submit, onKeyDown: (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  } }, /* @__PURE__ */ React9.createElement("b", null, label), deleting ? /* @__PURE__ */ React9.createElement("small", null, "删除「", folder.name, "」后，聊天将移回默认文件夹。") : /* @__PURE__ */ React9.createElement(
    "input",
    {
      autoFocus: true,
      maxLength: 40,
      "aria-label": "文件夹名称",
      placeholder: "文件夹名称",
      value: name,
      onChange: (e) => setName(e.target.value)
    }
  ), /* @__PURE__ */ React9.createElement("div", null, folder && !deleting && /* @__PURE__ */ React9.createElement("button", { type: "button", className: "remove", disabled: busy, onClick: () => confirmDelete(true) }, "删除"), /* @__PURE__ */ React9.createElement("button", { type: "button", disabled: busy, onClick: close }, "取消"), /* @__PURE__ */ React9.createElement(
    "button",
    {
      type: "submit",
      className: deleting ? "remove" : "primary",
      disabled: busy || !deleting && !name.trim()
    },
    deleting ? "确认删除" : folder ? "保存" : "创建"
  )));
}
function Navigation({ state, selected, choose, busy, run }) {
  const [action, edit] = React9.useState(null);
  const close = React9.useCallback(() => edit(null), []);
  const [collapsed, collapse] = React9.useState({});
  function reveal(id) {
    collapse((old) => ({ ...old, [id]: false }));
  }
  const current = state.chats?.find((c) => c.id === selected);
  React9.useEffect(() => {
    if (current) reveal(current.folder);
  }, [selected, current?.folder]);
  const [byName, sort] = React9.useState(false);
  const chats = state.chats || [];
  const ordered = byName ? [...chats].sort((a, b) => alphabet.compare(a.title, b.title)) : chats;
  const groups = new Map((state.folders || []).map((f) => [f.id, []]));
  for (const chat of ordered) groups.get(chat.folder)?.push(chat);
  function more(label, value) {
    return /* @__PURE__ */ React9.createElement(
      "button",
      {
        className: "more",
        title: label,
        "aria-label": label,
        disabled: busy,
        "aria-expanded": value.chat ? action?.chat?.id === value.chat.id : void 0,
        onClick: (event) => edit(action?.anchor === event.currentTarget ? null : { ...value, anchor: event.currentTarget })
      },
      /* @__PURE__ */ React9.createElement(Icon, { name: "more", size: 17 })
    );
  }
  function item(id, label, icon = "") {
    return /* @__PURE__ */ React9.createElement(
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
      icon && /* @__PURE__ */ React9.createElement(Icon, { name: icon }),
      /* @__PURE__ */ React9.createElement("span", null, label)
    );
  }
  return /* @__PURE__ */ React9.createElement(React9.Fragment, null, /* @__PURE__ */ React9.createElement("nav", { "aria-label": "聊天导航" }, state.enabled && /* @__PURE__ */ React9.createElement(React9.Fragment, null, item("", "新聊天", "compose"), state.dotEnabled && item("dot", "Dot", "dot"), state.dotEnabled && item("inbox", "Dot 收件箱", "inbox"), /* @__PURE__ */ React9.createElement("div", { className: "sortbar" }, /* @__PURE__ */ React9.createElement("span", null, byName ? "名称" : "最近"), /* @__PURE__ */ React9.createElement(
    "button",
    {
      type: "button",
      "aria-label": byName ? "按最近时间排序" : "按名称排序",
      title: byName ? "按最近时间排序" : "按名称排序",
      onClick: () => sort(!byName)
    },
    /* @__PURE__ */ React9.createElement(Icon, { name: "sort", size: 17 })
  ), /* @__PURE__ */ React9.createElement(
    "button",
    {
      type: "button",
      disabled: !state.config && !state.device || busy,
      "aria-label": "新建文件夹",
      title: "新建文件夹",
      onClick: () => edit({})
    },
    /* @__PURE__ */ React9.createElement(Icon, { name: "addFolder", size: 18 })
  )), action && !action.chat && /* @__PURE__ */ React9.createElement(
    Organizer,
    {
      key: action.folder?.id || "new",
      ...{ action, state, run, busy, reveal },
      close: () => edit(null)
    }
  ), /* @__PURE__ */ React9.createElement("div", { className: "recents" }, (state.folders || []).map((folder) => {
    const open = !collapsed[folder.id];
    const members = groups.get(folder.id);
    return /* @__PURE__ */ React9.createElement("div", { key: folder.id, className: "folder" }, /* @__PURE__ */ React9.createElement("div", { className: "nav-row" }, /* @__PURE__ */ React9.createElement(
      "button",
      {
        "aria-expanded": open,
        "aria-label": folder.name,
        title: folder.name,
        onClick: () => collapse({ ...collapsed, [folder.id]: open })
      },
      /* @__PURE__ */ React9.createElement(Icon, { name: open ? "openFolder" : "folder", size: 18 }),
      /* @__PURE__ */ React9.createElement("span", null, folder.name),
      /* @__PURE__ */ React9.createElement("small", null, members.length)
    ), folder.id !== "default" && more("管理文件夹 " + folder.name, { folder })), open && /* @__PURE__ */ React9.createElement("div", { className: "members" }, members.map((chat) => /* @__PURE__ */ React9.createElement("div", { key: chat.id, className: "nav-row" }, item(chat.id, chat.title), more("聊天操作 " + chat.title, { chat })))));
  }))), /* @__PURE__ */ React9.createElement("div", { className: "settings-link" }, item("setup", "连接设置", "settings"))), action?.chat && chats.some((c) => c.id === action.chat.id) && /* @__PURE__ */ React9.createElement(ChatMenu, { key: action.chat.id, ...{ action, state, close, run, busy, reveal } }));
}

// ui/web.tsx
var React10 = __toESM(require("react"), 1);
var devices = { edge: "本机 Edge", linux: "本机 Linux Chrome", ssh: "VPS · SSH", vps: "VPS · Tailscale" };
function WebSettings({ state, run, busy }) {
  const [check, set] = React10.useState(null);
  const { device, config } = state;
  async function inspect(op) {
    set(null);
    set(await run(op, { device, config }));
  }
  return /* @__PURE__ */ React10.createElement("div", { className: "setup web-settings" }, /* @__PURE__ */ React10.createElement("h3", null, "ChatGPT 网页（预览）"), /* @__PURE__ */ React10.createElement("p", null, "选择浏览器后，从「新聊天」绑定已打开的会话。切换设备保留本机记录和绑定。"), /* @__PURE__ */ React10.createElement("div", { className: "inline" }, Object.entries({ ...devices, "": "停用网页" }).map(([id, label]) => /* @__PURE__ */ React10.createElement(
    "button",
    {
      key: id,
      disabled: busy || id === device,
      "aria-pressed": id === device,
      onClick: () => run("setBrowser", { device: id })
    },
    label
  ))), device === "edge" && /* @__PURE__ */ React10.createElement("p", null, "需要 WSL 和 ChatGPT 窗口插件。请将 ChatGPT 放在单独的 Edge 窗口，保持可见。"), device === "linux" && /* @__PURE__ */ React10.createElement(React10.Fragment, null, /* @__PURE__ */ React10.createElement("p", null, "在本机图形桌面打开专用 Chrome，登录后只留一个 ChatGPT 标签。切换设备会关闭此窗口。"), /* @__PURE__ */ React10.createElement("button", { disabled: busy, onClick: () => inspect("webOpen") }, "启动 Linux Chrome")), device === "ssh" && /* @__PURE__ */ React10.createElement("p", null, "复用本机 SSH 别名 dsh-browser，首次需核验主机指纹。请在 VPS 图形桌面启动浏览器服务并登录 ChatGPT。无需让 VPS 加入 Tailscale。"), device === "vps" && /* @__PURE__ */ React10.createElement("p", null, "请在 VPS 的专用 Chrome 中登录，并在本机配置 ~/.config/dsh-dot-bridge/vps.json。连接使用 Tailscale 私网 HTTPS。"), device && /* @__PURE__ */ React10.createElement(React10.Fragment, null, /* @__PURE__ */ React10.createElement("div", { className: "inline" }, /* @__PURE__ */ React10.createElement("button", { disabled: busy, onClick: () => inspect("webInspect") }, "检查连接"), /* @__PURE__ */ React10.createElement("button", { disabled: busy, onClick: () => inspect("webComposer") }, "查看输入栏")), check?.page && /* @__PURE__ */ React10.createElement("p", { role: "status" }, check.home ? "首页" : "会话 " + check.page, " · ", check.blank ? "输入栏为空" : "已有草稿", " · ", check.busy ? "正在运行" : "空闲"), check?.jpeg && /* @__PURE__ */ React10.createElement("img", { alt: "网页输入栏", src: "data:image/jpeg;base64," + check.jpeg }), /* @__PURE__ */ React10.createElement("small", null, "只在你操作时检查网页。模型和推理设置沿用网页选择。启用 Tailscale 回传后，Codex 需能访问已授权的本机项目。")));
}
function WebBinding({ chat, state, busy, run }) {
  const [name, rename] = React10.useState("");
  const [check, set] = React10.useState(null);
  const { device, config, scope } = state;
  const args = { device, config, grant: scope?.id, chatId: chat?.id };
  async function inspect() {
    set(null);
    set(await run("webInspect", args));
  }
  return /* @__PURE__ */ React10.createElement("div", { className: "web-bind" }, !chat && /* @__PURE__ */ React10.createElement("label", null, "聊天名称", /* @__PURE__ */ React10.createElement("input", { maxLength: 80, placeholder: "例如，项目开发", value: name, onChange: (e) => rename(e.target.value) })), /* @__PURE__ */ React10.createElement("div", { className: "inline" }, /* @__PURE__ */ React10.createElement("button", { disabled: busy, onClick: inspect }, "识别当前网页"), check && !check.home && /* @__PURE__ */ React10.createElement(
    "button",
    {
      className: "primary",
      disabled: busy || !chat && !name.trim(),
      onClick: () => run("webBind", { ...args, page: check.page, title: name.trim() })
    },
    "绑定当前网页"
  )), /* @__PURE__ */ React10.createElement("small", null, check?.home ? "请先在网页中打开一个已有会话" : check?.page ? "会话 " + check.page : chat ? "仅可绑定 Dot 已确认的同一任务" : "先在 " + devices[device] + " 打开要继续的 ChatGPT 会话"));
}

// ui/composer-style.ts
var composerCss = `
.dotbox .chat>footer{display:block;flex:none;position:relative}
.dotbox .chat>footer.dragging{border-color:#4685ff;box-shadow:0 0 0 2px #4685ff55}
.dotbox .chat>footer textarea{display:block;resize:none;background:none;border:0;border-radius:0;padding:7px 8px;
  line-height:1.55;font-size:16px;min-height:42px;max-height:min(26vh,240px);overflow-y:auto}
.dotbox .composer-alert,.dotbox .task-info{padding:5px 12px 9px}
.dotbox .task-info{display:flex;align-items:baseline;gap:10px;font-size:12px;opacity:.66}
.dotbox .task-info>span,.dotbox .direct-to{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dotbox .toolbar{display:flex;gap:5px;align-items:center;min-width:0;margin-top:4px}
.dotbox .toolbar button{border:0;display:flex;align-items:center;justify-content:center}
.dotbox .toolbar .tool,.dotbox .chat .submit{width:36px;height:36px;flex:none;padding:0;border-radius:50%}
.dotbox .toolbar .submit{color:white;background:#3f63ce}
.dotbox .toolbar .submit:disabled{background:color-mix(in srgb,currentColor 20%,transparent);color:inherit;opacity:.55}
.dotbox .email-images,.dotbox .fast{color:color-mix(in srgb,currentColor 62%,transparent)}
.dotbox .email-images[aria-pressed=true],.dotbox .fast[aria-pressed=true]{color:light-dark(#1752c9,#91bcff);background:#478aff30}
.dotbox .fast[aria-pressed=true] svg,.dotbox .model-trigger svg{fill:currentColor}
.dotbox .direct-to{flex:1;padding-left:5px}
.dotbox .model-picker{min-width:0;margin-left:auto}
.dotbox .model-trigger{gap:5px;max-width:100%;border-radius:22px;font-size:15px;padding:6px 12px}
.dotbox .model-trigger[aria-expanded=true]{background:var(--fill)}
.dotbox .model-trigger strong,.dotbox .choose-model span,.dotbox .model-list span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:500}
.dotbox .model-trigger span{opacity:.7;white-space:nowrap}
.dotbox .model-trigger svg{color:light-dark(#275dcf,#92baff);flex:none}
.dotbox .toolbar [data-hint]:not(.fast){position:relative}
@media(hover:hover){
  .dotbox .toolbar [data-hint]:hover::after{
    content:attr(data-hint);position:absolute;bottom:calc(100% + 8px);left:-18px;z-index:3;pointer-events:none;
    font:500 13px/1.5 system-ui;white-space:pre;color:CanvasText;background:light-dark(#fff,#363636);border:1px solid var(--line);
    box-shadow:0 4px 18px #0002;border-radius:12px;padding:6px 10px}
  .dotbox .toolbar .model-trigger:hover::after{left:auto;right:0}
  .dotbox .toolbar .fast:hover::after{left:-6px}
}
.dotbox .model-popup{position:absolute;right:46px;bottom:55px;z-index:2;width:min(302px,100%);max-height:min(50vh,410px);overflow:auto;
  background:light-dark(#fff,#303030);border:1px solid var(--line);border-radius:22px;box-shadow:0 10px 36px #0003;padding:12px}
.dotbox .model-popup:has(.fast){overflow:visible}
.dotbox .model-popup .fast{position:absolute;top:9px;left:10px;width:32px;height:32px;padding:4px}
.dotbox .level{display:block;text-align:center;font-size:19px;color:light-dark(#185abc,#a2caff);line-height:1.45}
.dotbox .choose-model{font-size:15px;gap:3px;opacity:.85;max-width:100%;margin:0 auto 12px;padding:1px 8px}
.dotbox .range{position:relative;background:var(--fill);height:32px;border-radius:24px;box-shadow:inset 0 0 0 1px var(--line)}
.dotbox .range input[type=range]{position:absolute;inset:0;appearance:none;border:0;padding:0;margin:0;border-radius:20px;height:32px;cursor:pointer;
  background:linear-gradient(to right,#4785ff calc(16px + (100% - 32px)*var(--progress)),transparent 0)}
.dotbox .steps{display:flex;justify-content:space-between;position:absolute;inset:0 14px;align-items:center;pointer-events:none;z-index:1}
.dotbox .steps i{width:4px;height:4px;border-radius:50%;background:currentColor;opacity:.27}
.dotbox .range input::-webkit-slider-thumb{appearance:none;height:32px;width:32px;border-radius:50%;background:white;box-shadow:0 1px 5px #0003;position:relative;z-index:2}
.dotbox .range input::-moz-range-thumb{height:32px;width:32px;border-radius:50%;background:white;box-shadow:0 1px 5px #0003;border:none}
.dotbox .model-list{display:grid;margin:-6px;gap:1px;grid-template-columns:minmax(0,1fr)}
.dotbox .model-list button{justify-content:space-between;font-size:15px;border-radius:14px;min-height:39px;padding:7px 12px}
.dotbox .attachments{display:flex;gap:9px;overflow-x:auto;padding:4px 4px 8px}
.dotbox .attachment{position:relative;display:flex;align-items:center;gap:6px;flex:none;height:90px;border-radius:13px;overflow:hidden;background:var(--fill);border:1px solid var(--line)}
.dotbox .attachment img{width:92px;height:100%;object-fit:cover}
.dotbox .attachment>svg{margin:0 0 10px 10px}
.dotbox .attachment>div{margin:0 28px 10px 0}
.dotbox .attachment>div span{display:block;max-width:112px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dotbox .attachment button,.dotbox .attachment .route{position:absolute;background:#101010bd;color:white;border:none;border-radius:15px}
.dotbox .attachment button{display:grid;place-items:center;right:4px;top:4px;padding:4px}
.dotbox .attachment .route{font-size:10px;bottom:4px;left:5px;padding:1px 6px}
.dotbox .sent-files small{margin:4px 0}
.dotbox .sent-files svg{vertical-align:middle;margin-right:4px}
@media(max-width:680px){
  .dotbox .model-popup{right:0;bottom:50px}
  .dotbox .toolbar{gap:1px}
  .dotbox .model-trigger{font-size:13px;padding:7px 6px}
  .dotbox .attachment{height:74px}
  .dotbox .attachment img{width:76px}
}
`;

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
      .dotbox .chat-actions{display:contents}
      .dotbox .chat-popup{position:fixed;z-index:6;width:min(198px,86vw);max-height:70vh;overflow-y:auto;
        background:light-dark(#fff,#303030);border:1px solid var(--line);border-radius:17px;padding:6px;
        box-shadow:0 5px 26px #0002,0 2px 6px #0001}
      .dotbox .chat-popup button{display:flex;align-items:center;gap:10px;width:100%;padding:9px 11px;
        border:0;border-radius:11px;text-align:left;min-height:38px}
      .dotbox .chat-popup button:focus-visible{outline:2px solid #5988ed;outline-offset:-2px}
      .dotbox .chat-popup button:hover,.dotbox .chat-popup button[aria-expanded=true]{background:var(--fill)}
      .dotbox .chat-popup button.danger{color:light-dark(#ba2424,#ff8989)}
      .dotbox .chat-popup button.danger:hover{background:#e449491a}
      .dotbox .chat-popup hr{border:none;border-top:1px solid var(--line);margin:5px 9px}
      .dotbox .chat-popup .aside{margin-left:auto;display:flex}
      .dotbox .chat-popup svg{flex:none}
      .dotbox .folder-targets{max-height:min(340px,70vh);width:min(210px,86vw)}
      .dotbox .folder-targets button span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .dotbox .chat-confirm{width:min(290px,86vw);padding:16px}
      .dotbox .chat-confirm p{font-size:13px;opacity:.8;margin:10px 0;overflow-wrap:anywhere}
      .dotbox .chat-confirm input{margin-top:10px}
      .dotbox .chat-confirm>div{display:flex;justify-content:flex-end;gap:5px;margin-top:12px}
      .dotbox .chat-confirm button{width:auto}
      .dotbox .chat-confirm button.danger{background:#df46461a}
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
      .dotbox .warning{display:flex;align-items:center;justify-content:space-between;background:#d977061f;padding:8px 14px}
      .dotbox .warning button{border:none;padding:4px;display:flex}
      .dotbox [data-issue=true]{color:light-dark(#995100,#ffc372);opacity:1}
      .dotbox .check-mail[aria-busy=true] svg{animation:relay-refresh 1.4s linear infinite}
      @keyframes relay-refresh{to{transform:rotate(360deg)}}
      @media(prefers-reduced-motion:reduce){.dotbox .check-mail[aria-busy=true] svg{animation:none}}
      .dotbox .chat{padding:0 18px 18px}
      .dotbox .web-settings img{display:block;max-width:100%;max-height:220px;margin:8px auto}
      .dotbox .web-settings,.dotbox .web-bind,.dotbox .web-info{overflow-wrap:anywhere}
      .dotbox .web-settings [aria-pressed=true],.dotbox .web-bar [aria-pressed=true]{background:var(--fill);border-color:#6484ff;opacity:1}
      .dotbox .web-bar{font-size:13px}
      .dotbox .web-bar .inline,.dotbox .web-bind .inline,.dotbox .web-settings .inline{margin:10px 0;display:flex;gap:6px;flex-wrap:wrap}
      .dotbox .web-bind .inline{justify-content:center}
      .dotbox .web-bind label{text-align:left}
      .dotbox .web-info{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;font-size:12px;padding:8px}
      .dotbox .web-info label{display:flex;align-items:center;gap:6px}
      .dotbox .web-info input{width:auto}
      .dotbox .switcher{flex-wrap:wrap}
      .dotbox .chat .history{padding:22px 10px}
      .dotbox .chat .history:has(.welcome){display:grid;place-items:center}
      .dotbox .welcome{text-align:center;max-width:480px;padding:18px 0}
      .dotbox .welcome h3{font-size:25px;letter-spacing:-.6px;margin:12px 0 8px}
      .dotbox .welcome p{opacity:.7;margin:0 0 22px}
      .dotbox .user{background:var(--fill);border-radius:18px;padding:10px 16px;margin-left:auto;width:fit-content;max-width:86%}
      .dotbox .chat>footer{background:light-dark(#fff,#292929);border:1px solid var(--line);border-radius:24px;padding:10px 12px;box-shadow:0 3px 14px #0000000a;gap:6px}
      .dotbox .chat>footer textarea:focus{outline:none}
      .dotbox .chat>footer:focus-within{border-color:color-mix(in srgb,currentColor 32%,transparent)}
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
      }
      ${composerCss}
      .dotbox .connections .history[hidden]{display:none}
      .dotbox .switcher{display:flex;gap:6px;margin:14px 22px 0;border-bottom:1px solid var(--line)}
      .dotbox .switcher button{border:none;border-radius:0;padding:8px 12px;border-bottom:2px solid transparent;opacity:.75}
      .dotbox .switcher [aria-pressed=true]{opacity:1;font-weight:600;border-bottom-color:#6484ff}
      .dotbox .setup .remember-gmail{display:flex;align-items:center;gap:8px;margin:18px 0 4px;cursor:pointer;width:fit-content}
      .dotbox .remember-gmail input{width:16px;height:16px;margin:0;accent-color:#4975ee;cursor:pointer}
      .dotbox .setup .oauth-note{margin-top:8px}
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
      .dotbox input,.dotbox select,.dotbox textarea{min-width:0}
      .dotbox h3{font-size:18px;font-weight:600;margin-bottom:14px}
`;

// ui/dot.tsx
async function api2(op, args = {}) {
  const upload = args.files?.length;
  if (upload) args = { ...args, files: await packFiles(args.files) };
  const res = await fetch("/dot-bridge/control", {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json", "X-Dot-Bridge": "1", ...upload ? { "X-Dot-Files": "1" } : {} },
    body: JSON.stringify({ op, ...args })
  });
  const value = await res.json();
  if (!res.ok) throw Error(value.error || "请求失败");
  return value;
}
function MailSettings({ state, run, busy }) {
  const { config, identity, waiting, restoring, savedGmail } = state;
  const [switching, switchAccount] = React11.useState(false);
  const [checked, setChecked] = React11.useState(false);
  const login = !waiting && !restoring && (!identity || switching);
  function startLogin(other) {
    run("login", { switchAccount: other, rememberGmail: checked });
    switchAccount(false);
    setChecked(false);
  }
  const [dot, setDot] = React11.useState(config?.dot || "");
  const [env, setEnv] = React11.useState(config?.env || "pod");
  const saved = state.connected && !(state.rememberGmail && !savedGmail) && config.dot === dot.trim() && config.env === env.trim();
  return /* @__PURE__ */ React11.createElement("div", { className: "setup" }, /* @__PURE__ */ React11.createElement("h3", null, "Dot 邮箱"), /* @__PURE__ */ React11.createElement("b", null, "Google 账号"), /* @__PURE__ */ React11.createElement("p", null, identity || config?.sender || "请使用注册 OpenAI 的 Google 账号登录。"), /* @__PURE__ */ React11.createElement("small", null, "Google 授权包括读取整个邮箱和发信。插件只查询指定 Dot 的来信。"), login && /* @__PURE__ */ React11.createElement("label", { className: "remember-gmail" }, /* @__PURE__ */ React11.createElement("input", { type: "checkbox", checked, disabled: busy, onChange: (e) => setChecked(e.target.checked) }), "记住我"), /* @__PURE__ */ React11.createElement("small", { className: "oauth-note" }, "如果 Google OAuth 应用仍处于外部测试状态，刷新令牌通常只有 7 天有效期，届时仍需重新登录。"), /* @__PURE__ */ React11.createElement("div", { className: "inline" }, login ? /* @__PURE__ */ React11.createElement(React11.Fragment, null, /* @__PURE__ */ React11.createElement("button", { className: "primary", disabled: busy, onClick: () => startLogin(switching) }, switching ? "登录其他账号" : "连接 Gmail"), switching ? /* @__PURE__ */ React11.createElement("button", { disabled: busy, onClick: () => {
    switchAccount(false);
    setChecked(false);
  } }, "取消") : config && /* @__PURE__ */ React11.createElement("button", { disabled: busy, onClick: () => startLogin(true) }, "切换账号")) : waiting ? /* @__PURE__ */ React11.createElement("button", { disabled: busy, onClick: () => run("disconnect") }, "取消登录") : restoring ? /* @__PURE__ */ React11.createElement("span", null, "正在恢复 Gmail 连接…") : /* @__PURE__ */ React11.createElement(React11.Fragment, null, /* @__PURE__ */ React11.createElement("button", { disabled: busy, onClick: () => run("disconnect") }, "退出登录"), /* @__PURE__ */ React11.createElement("button", { disabled: busy, onClick: () => switchAccount(true) }, "切换账号")), savedGmail && !switching && /* @__PURE__ */ React11.createElement(
    "button",
    {
      disabled: busy,
      onClick: () => run("forgetGmail"),
      title: "清除本机保存的授权，保留本次登录"
    },
    "清除保存的授权"
  )), !identity && !savedGmail && /* @__PURE__ */ React11.createElement("p", null, "首次登录前，请将 Google 桌面应用的凭据文件保存为 ~/.config/dsh-dot-bridge/google.json。"), /* @__PURE__ */ React11.createElement("label", null, "你的 Dot 邮箱", /* @__PURE__ */ React11.createElement("input", { value: dot, placeholder: "…@dotmail.com", onChange: (e) => setDot(e.target.value) })), /* @__PURE__ */ React11.createElement("label", null, "Codex 云环境", /* @__PURE__ */ React11.createElement("input", { value: env, onChange: (e) => setEnv(e.target.value) })), /* @__PURE__ */ React11.createElement("div", { className: "inline" }, /* @__PURE__ */ React11.createElement(
    "button",
    {
      className: "primary",
      disabled: busy || !identity || !dot.trim() || !env.trim() || saved,
      onClick: () => run("save", { config: { sender: identity, dot: dot.trim(), env: env.trim() } })
    },
    saved ? "设置已保存" : "确认账号并保存"
  ), /* @__PURE__ */ React11.createElement("button", { disabled: busy, onClick: () => run("toggle", { enabled: false }) }, "停用 Dot")), /* @__PURE__ */ React11.createElement("small", null, "停用 Dot 会退出 Gmail 并停止邮件任务回传，保留本机历史。"));
}
function Connections({ state, run, busy, renderFactorySlot, picking, setPicking }) {
  const [remote, choose] = React11.useState(state.device ? "web" : !state.dotEnabled || state.connected);
  return /* @__PURE__ */ React11.createElement("main", { className: "connections" }, /* @__PURE__ */ React11.createElement("div", { className: "switcher", "aria-label": "连接设置", role: "group" }, /* @__PURE__ */ React11.createElement("button", { "aria-pressed": remote === true, onClick: () => choose(true) }, "远程工具"), /* @__PURE__ */ React11.createElement("button", { "aria-pressed": remote === "web", onClick: () => choose("web") }, "网页连接"), /* @__PURE__ */ React11.createElement("button", { "aria-pressed": remote === false, onClick: () => choose(false) }, "Gmail 与 Dot")), /* @__PURE__ */ React11.createElement("div", { className: "history", hidden: remote !== true }, /* @__PURE__ */ React11.createElement(RemotePanel, { ...{ renderFactorySlot, picking, setPicking } })), /* @__PURE__ */ React11.createElement("div", { className: "history", hidden: remote !== "web" }, remote === "web" && /* @__PURE__ */ React11.createElement(WebSettings, { key: state.device, ...{ state, run, busy } })), /* @__PURE__ */ React11.createElement("div", { className: "history", hidden: remote !== false }, state.dotEnabled ? /* @__PURE__ */ React11.createElement(MailSettings, { ...{ state, run, busy } }) : /* @__PURE__ */ React11.createElement("div", { className: "intro" }, /* @__PURE__ */ React11.createElement("h3", null, "从 DSH 发起 Codex 任务"), /* @__PURE__ */ React11.createElement("p", null, "Dot 通过 Gmail 接收任务，回复和对话记录保存在本机。只用远程连接时无需开启。"), /* @__PURE__ */ React11.createElement("button", { className: "primary", disabled: busy, onClick: () => run("toggle", { enabled: true }) }, "启用 Dot 对话"))));
}
function Letter({ mail, inbox = false }) {
  const date = new Date(mail.created);
  const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  return /* @__PURE__ */ React11.createElement("details", { className: "letter" }, /* @__PURE__ */ React11.createElement("summary", null, (!inbox || !mail.subject) && /* @__PURE__ */ React11.createElement("span", { className: "sender" }, "Dot 来信"), /* @__PURE__ */ React11.createElement("span", { className: mail.subject ? "preview" : "preview excerpt" }, mail.title), inbox && /* @__PURE__ */ React11.createElement("time", { title: date.toLocaleString() }, date.toLocaleDateString(), " ", time)), /* @__PURE__ */ React11.createElement("div", { className: "message" }, !inbox && /* @__PURE__ */ React11.createElement("small", null, date.toLocaleString()), mail.body, mail.original && /* @__PURE__ */ React11.createElement("details", { className: "original" }, /* @__PURE__ */ React11.createElement("summary", null, "查看完整邮件"), mail.original)));
}
function Turn({ turn, mails }) {
  const latest = mails.at(-1);
  return /* @__PURE__ */ React11.createElement(React11.Fragment, null, /* @__PURE__ */ React11.createElement("article", { className: "user" }, /* @__PURE__ */ React11.createElement("b", null, "我"), /* @__PURE__ */ React11.createElement("small", null, new Date(turn.created).toLocaleString(), requested(turn) && " · 请求 " + requested(turn)), /* @__PURE__ */ React11.createElement(SentFiles, { files: turn.files }), turn.prompt), /* @__PURE__ */ React11.createElement("article", null, turn.device ? /* @__PURE__ */ React11.createElement(React11.Fragment, null, /* @__PURE__ */ React11.createElement("b", null, devices[turn.device]), turn.answer || (turn.status !== "sent" ? "未确认发送结果，请先检查原网页。" : turn.relay ? "已点击提交，等待 Tailscale 回传…" : "已点击提交，请在原网页查看回复。")) : !turn.answer && latest?.notice ? /* @__PURE__ */ React11.createElement("div", { className: "notice", role: "status" }, /* @__PURE__ */ React11.createElement("b", null, "Dot · ", latest.notice), latest.hint) : /* @__PURE__ */ React11.createElement(React11.Fragment, null, /* @__PURE__ */ React11.createElement("b", null, "Codex"), turn.answer || (turn.status === "sent" ? "邮件已发出，等待回传…" : "发送未确认，请检查 Gmail 已发送邮件。")), mails.map((m) => /* @__PURE__ */ React11.createElement(Letter, { key: m.id, mail: m }))));
}
function Conversation({ state, selected, run, busy, drafts, remember }) {
  const chat = state.chats.find((c) => c.id === selected);
  const { device, scope, config } = state;
  const [mail, setMail] = React11.useState(!device || chat && !chat.page && state.dotEnabled);
  const web = !!chat?.standalone || !!device && !(mail && state.dotEnabled);
  const [reply, setReply] = React11.useState(true);
  const relay = !!scope && reply;
  const args = { device, config, grant: scope?.id, chatId: selected, page: chat?.page };
  const last = state.turns.at(-1);
  const saved = state.choices || last;
  const [draft, setDraft] = React11.useState(() => drafts.get(selected) || {
    text: "",
    ...initialChoices(saved)
  });
  function edit(update) {
    const next = { ...draft, ...update, id: crypto.randomUUID().replaceAll("-", "") };
    setDraft(next);
    drafts.set(selected, next);
    if (chat && ("model" in update || "effort" in update || "tier" in update)) remember(chat.id, next);
  }
  const history = React11.useRef(null);
  const letters = /* @__PURE__ */ new Map();
  for (const mail2 of state.mails) {
    if (!letters.has(mail2.turn)) letters.set(mail2.turn, []);
    letters.get(mail2.turn).push(readLetter(mail2));
  }
  React11.useEffect(() => {
    history.current.scrollTop = history.current.scrollHeight;
  }, [last?.id, last?.answer]);
  const blocked = web ? !device ? "请在连接设置中选择浏览器" : !chat?.page ? "请先绑定网页会话" : chat.project && scope && chat.project !== scope.root ? "请切回原项目 " + chat.project : draft.files?.length && !relay ? "附件需要开启 Tailscale 回传" : "" : state.restoring ? "正在恢复 Gmail 连接…" : !state.connected ? "请在连接设置中确认 Google 账号和 Dot 邮箱" : !state.scope ? "请先在「连接设置 → 远程工具」中授权项目" : chat && chat.project !== state.scope.root ? "请切回原项目 " + chat.project : selected && !chat ? "请重新选择对话" : "";
  const needsTask = !web && chat && (!chat.task || !!chat.review);
  async function submit() {
    let result;
    if (web) {
      const preview = await run("webShow", args);
      if (!preview) return;
      if (!preview.blank) return window.alert("网页已有草稿，请先处理原网页输入栏。");
      if (preview.busy && !window.confirm("「" + chat.title + "」正在运行。将本条消息作为引导发送？")) return;
      result = await run("webSend", {
        ...args,
        id: draft.id,
        prompt: draft.text.trim() ? draft.text : "请查看附件。",
        files: draft.files,
        relay,
        mode: preview.busy ? "steer" : "send"
      });
    } else result = await run("send", {
      prompt: draft.text.trim() ? draft.text : "请查看附件。",
      files: draft.files,
      emailImages: draft.emailImages,
      tier: draft.tier,
      id: draft.id,
      grant: state.scope.id,
      chatId: selected,
      config: state.config,
      model: draft.model,
      effort: draft.effort
    });
    if (result) {
      drafts.delete(selected);
      setDraft({ text: "", tier: draft.tier, memory: draft.memory, model: draft.model.trim(), effort: draft.effort });
    }
  }
  return /* @__PURE__ */ React11.createElement("main", { className: "chat" }, !!device && /* @__PURE__ */ React11.createElement("div", { className: "web-bar" }, /* @__PURE__ */ React11.createElement("div", { className: "inline" }, /* @__PURE__ */ React11.createElement("button", { "aria-pressed": web, disabled: busy, onClick: () => setMail(false) }, devices[device]), state.dotEnabled && !chat?.standalone && /* @__PURE__ */ React11.createElement("button", { disabled: busy, "aria-pressed": !web, onClick: () => setMail(true) }, "Gmail 与 Dot"), web && chat?.page && /* @__PURE__ */ React11.createElement(React11.Fragment, null, /* @__PURE__ */ React11.createElement("button", { disabled: busy, onClick: () => run("webShow", args), title: chat.page }, "切到此会话"), !chat.standalone && /* @__PURE__ */ React11.createElement("button", { disabled: busy, onClick: () => {
    if (window.confirm("解除网页绑定并保留原 Dot 记录？")) run("webUnlink", args);
  } }, "解除网页绑定"))), web && chat && !chat.page && !chat.review && /* @__PURE__ */ React11.createElement(WebBinding, { ...{ chat, state, busy, run } })), /* @__PURE__ */ React11.createElement("div", { className: "history", ref: history }, !chat && web && /* @__PURE__ */ React11.createElement("div", { className: "welcome" }, /* @__PURE__ */ React11.createElement("h3", null, "继续网页会话"), /* @__PURE__ */ React11.createElement(WebBinding, { ...{ chat, state, busy, run } })), !chat && !web && /* @__PURE__ */ React11.createElement("div", { className: "welcome" }, /* @__PURE__ */ React11.createElement("h3", null, "今天想让 Codex 做什么？"), /* @__PURE__ */ React11.createElement("p", null, "首条消息会让 Dot 在 ", state.config?.env || "云环境", " 新建 Codex 对话，追问自动续接。")), state.turns.map((t) => /* @__PURE__ */ React11.createElement(Turn, { key: t.id, turn: t, mails: letters.get(t.id) || [] }))), !!chat?.review && /* @__PURE__ */ React11.createElement("div", { className: "notice" }, "无法确认原对话可由 Dot 继续。记录已保留，请从「新聊天」开始。"), needsTask && !chat.review && /* @__PURE__ */ React11.createElement("small", { className: "composer-alert" }, state.turns[0]?.status === "sent" || state.mails.length ? "正在建立对话，等待 Dot 确认。可以先写追问，或点「检查来信」。" : "发送未确认，请先检查 Gmail 已发送邮件。"), web && !!chat?.page && !!device && /* @__PURE__ */ React11.createElement("div", { className: "web-info" }, scope ? /* @__PURE__ */ React11.createElement("label", null, /* @__PURE__ */ React11.createElement("input", { type: "checkbox", checked: relay, disabled: busy, onChange: (e) => setReply(e.target.checked) }), "Tailscale 回传及附件 · ", scope.root.split("/").pop()) : /* @__PURE__ */ React11.createElement("small", null, "当前无项目授权，回复请在原网页查看。"), /* @__PURE__ */ React11.createElement("small", null, relay ? "本轮会附带回传说明" : "只发送原文", " · 会话 ", chat.page.slice(-8))), !web && !needsTask && state.scope && state.config && /* @__PURE__ */ React11.createElement("div", { className: "task-info" }, /* @__PURE__ */ React11.createElement("span", { title: state.scope.root }, state.scope.root.split("/").pop(), " · ", state.config.env)), !chat?.review && (!web || chat?.page) && /* @__PURE__ */ React11.createElement(
    Composer,
    {
      ...{ draft, edit, busy, submit, web },
      blocked,
      waiting: needsTask,
      action: web ? "发送到网页" : chat ? "发送追问" : "发送任务"
    }
  ));
}
function Dialog({ close, renderFactorySlot }) {
  const [menu, showMenu] = React11.useState(false);
  const [picking, setPicking] = React11.useState(false);
  const dialog = React11.useRef(null);
  const drafts = React11.useRef(/* @__PURE__ */ new Map());
  const [selected, select] = React11.useState("");
  const [state, update] = React11.useState(null);
  const [busy, setBusy] = React11.useState(false);
  const [warning, warn] = React11.useState("");
  const [viewError, showViewError] = React11.useState("");
  const preferences = React11.useRef(Promise.resolve());
  const [epoch, refresh] = React11.useState(0);
  const mail = useMailSync(state, api2, refresh);
  function remember(chatId, { model, effort, tier }) {
    const config = state.config;
    preferences.current = preferences.current.then(() => api2("remember", { config, chatId, model, effort, tier })).catch((err) => warn("聊天设置未保存。" + err.message));
  }
  React11.useLayoutEffect(() => {
    if (picking) return;
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, [picking]);
  React11.useEffect(() => {
    let gone = false, timer;
    async function poll() {
      try {
        const data = await api2("view", { selected });
        if (!gone) {
          showViewError("");
          if (!data.enabled) select("setup");
          else if (selected && !["setup", "dot", "inbox"].includes(selected) && !data.chats.some((c) => c.id === selected)) select("");
          update({ ...data, selected });
        }
      } catch (err) {
        if (!gone) showViewError("本机状态刷新失败，正在重试。" + err.message);
      }
      if (!gone) timer = setTimeout(poll, 3e3);
    }
    poll();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [selected, epoch]);
  async function run(op, args = {}) {
    if (busy) return;
    setBusy(true);
    warn("");
    const tab = op === "login" && window.open("about:blank", "_blank");
    try {
      if (op === "login" && !tab) throw Error("请允许本机网页打开登录窗口");
      if (op === "send" || op === "deleteChat" || op === "save" || op === "toggle") await preferences.current;
      const result = await api2(op, args);
      if (op === "login" && result.url) {
        tab.opener = null;
        tab.location.replace(result.url);
      }
      if (result.warning) warn(result.warning);
      if (result.selected) select(result.selected);
      if (op === "toggle" || op === "save") drafts.current.clear();
      if (op === "deleteChat") {
        drafts.current.delete(args.chatId);
        if (selected === args.chatId) choose("");
      }
      if (op === "toggle") select("setup");
      refresh((n) => n + 1);
      return result;
    } catch (err) {
      if (tab) tab.close();
      warn(op === "send" || op === "webSend" || op === "direct" ? err.message + "。请先检查对话记录再决定是否重试。" : err.message);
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
  const problem = warning || state?.error || viewError;
  const mailIssue = state?.connected && mail.error;
  const mailHint = mailIssue ? mail.error + "。将自动重试，点击可立即检查来信。" : "检查来信";
  const connection = state?.device && !state.dotEnabled ? devices[state.device] : mailIssue ? /重新连接|授权已失效/.test(mail.error) ? "请重连 Gmail" : "收信延迟" : state?.restoring ? "正在恢复 Gmail…" : state?.connected ? "Gmail 已连接" : state?.waiting ? "等待 Google 授权" : state?.identity ? "请确认账号" : "Gmail 未连接";
  return /* @__PURE__ */ React11.createElement("dialog", { ref: dialog, className: "dotbox", onCancel: (event) => {
    if (menu) {
      event.preventDefault();
      showMenu(false);
    } else close();
  }, "aria-label": "Dot 对话" }, /* @__PURE__ */ React11.createElement("style", null, css2), /* @__PURE__ */ React11.createElement("header", null, /* @__PURE__ */ React11.createElement("button", { className: "menu", "aria-label": "聊天菜单", "aria-expanded": menu, onClick: () => showMenu(!menu) }, /* @__PURE__ */ React11.createElement(Icon, { name: "menu" })), /* @__PURE__ */ React11.createElement("strong", { className: "brand" }, "Codex Relay"), /* @__PURE__ */ React11.createElement("strong", { className: "page-title" }, title), state?.enabled && /* @__PURE__ */ React11.createElement("small", { className: "mail-status", "data-issue": !!mailIssue, title: mailIssue ? mailHint : void 0 }, connection), state?.connected && /* @__PURE__ */ React11.createElement(
    "button",
    {
      onClick: mail.check,
      className: "check-mail",
      "aria-busy": mail.pending,
      "data-issue": !!mailIssue,
      "aria-label": "检查来信",
      title: mailHint
    },
    /* @__PURE__ */ React11.createElement(Icon, { name: "refresh" })
  ), /* @__PURE__ */ React11.createElement("button", { onClick: close, "aria-label": "关闭", title: "关闭" }, /* @__PURE__ */ React11.createElement(Icon, { name: "close" }))), problem && /* @__PURE__ */ React11.createElement("div", { className: "warning", role: "alert" }, problem, warning && /* @__PURE__ */ React11.createElement("button", { "aria-label": "关闭提示", onClick: () => warn("") }, /* @__PURE__ */ React11.createElement(Icon, { name: "close", size: 15 }))), !state && viewError && /* @__PURE__ */ React11.createElement("div", { className: "history" }, /* @__PURE__ */ React11.createElement(RemotePanel, { ...{ renderFactorySlot, picking, setPicking } })), state && /* @__PURE__ */ React11.createElement("section", { className: menu ? "menu-open" : "" }, /* @__PURE__ */ React11.createElement(Navigation, { key: JSON.stringify(state.config), ...{ state, selected, busy, choose, run } }), menu && /* @__PURE__ */ React11.createElement("button", { className: "scrim", "aria-label": "收起菜单", onClick: () => showMenu(false) }), state.selected !== selected || !state.enabled && selected !== "setup" ? null : selected === "setup" ? /* @__PURE__ */ React11.createElement(Connections, { ...{ state, run, busy, renderFactorySlot, picking, setPicking } }) : selected === "dot" ? /* @__PURE__ */ React11.createElement(Direct, { ...{ state, run, busy }, drafts: drafts.current }) : selected === "inbox" ? /* @__PURE__ */ React11.createElement("div", { className: "history inbox" }, mailIssue && /* @__PURE__ */ React11.createElement("p", { className: "notice", role: "status" }, "来信同步失败。", mail.error, "。将自动重试。"), /* @__PURE__ */ React11.createElement("small", null, state.synced ? "上次同步 " + new Date(state.synced).toLocaleString() : "尚未同步"), state.mails.length ? state.mails.map((m) => /* @__PURE__ */ React11.createElement(Letter, { key: m.id, mail: readLetter(m), inbox: true })) : /* @__PURE__ */ React11.createElement("p", null, "暂无 Dot 来信")) : /* @__PURE__ */ React11.createElement(Conversation, { key: selected + state.device + !!state.dotEnabled, ...{ state, selected, run, busy, remember }, drafts: drafts.current })));
}
function Launcher({ wide, renderFactorySlot }) {
  const [open, setOpen] = React11.useState(false);
  return /* @__PURE__ */ React11.createElement("div", null, /* @__PURE__ */ React11.createElement(
    "button",
    {
      "aria-label": "Dot 对话",
      title: "Dot 对话",
      style: { padding: "6px 12px", cursor: "pointer", color: "inherit", border: 0, background: "transparent", font: "inherit" },
      onClick: () => setOpen(true)
    },
    /* @__PURE__ */ React11.createElement("span", { style: { display: "inline-flex", gap: 8, alignItems: "center" } }, /* @__PURE__ */ React11.createElement(Icon, { name: "dot" }), wide ? "Dot 对话" : "Dot")
  ), open && /* @__PURE__ */ React11.createElement(Dialog, { renderFactorySlot, close: () => setOpen(false) }));
}

// ui/index.tsx
var inject = ["slots"];
function apply(ctx) {
  const name = "sidebar.footer.action";
  ctx.slots.inject(name, () => ctx.slots.register({ name, id: "codex-relay", order: 54 }, Launcher));
}
return module.exports}});
