export const css = `
      .dotbox{color-scheme:light dark;background:Canvas;color:CanvasText;text-align:left;width:min(960px,96vw);
        height:min(760px,92vh);margin:auto;padding:0;border:none;border-radius:16px;font:14px/1.55 system-ui;
        --line:color-mix(in srgb,currentColor 16%,transparent);--fill:color-mix(in srgb,currentColor 6%,transparent)}
      .dotbox::backdrop{background:#10162077}
      .dotbox[open]{display:flex;flex-direction:column}
      .dotbox *{box-sizing:border-box}
      .dotbox>header,.dotbox main>footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 16px}
      .dotbox>header{border-bottom:1px solid var(--line)}
      .dotbox>section{display:grid;grid-template-columns:210px 1fr;flex:1;min-height:0}
      .dotbox nav{background:var(--fill);padding:12px;overflow:auto}
      .dotbox nav button{display:block;width:100%;text-align:left;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;margin-bottom:6px}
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
      @media(max-width:680px){
        .dotbox>section{grid-template-columns:100%;grid-template-rows:auto 1fr}
        .dotbox nav{display:flex;gap:6px;padding:6px}
        .dotbox nav button{flex:none;width:auto;max-width:180px;margin:0}
      }
      .dotbox .user{background:var(--fill);border-radius:12px;padding:10px 14px}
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
      .dotbox nav button:not(.primary){border-color:transparent}
      .dotbox h3{font-size:18px;font-weight:600;margin-bottom:14px}
`
