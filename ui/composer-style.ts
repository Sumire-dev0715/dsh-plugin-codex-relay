export const composerCss = `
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
.dotbox .model-popup:has(.fast){overflow:visible}\n.dotbox .model-popup .fast,.dotbox .model-popup .reset-level{position:absolute;top:9px;left:10px;width:32px;height:32px;padding:4px}
.dotbox .model-popup .reset-level{left:auto;right:10px;font-size:19px;opacity:.62}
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
.dotbox .model-popup form{display:flex;gap:4px}
.dotbox .model-popup form button{flex:none}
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
`
