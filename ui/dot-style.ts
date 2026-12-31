import { composerCss } from './composer-style'
export const css = `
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
`
