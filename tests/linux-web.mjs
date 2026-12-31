// A real browser with local fixtures. Never connect to an account or use a personal profile.
import { windowServer } from '../src/dot/vps.js'
import { randomBytes } from 'node:crypto'
import { chromium } from 'playwright-core'
import { linuxAction, pageKey } from '../src/dot/browser.js'
import assert from 'node:assert/strict'
const id = n => '/local/00000000-0000-4000-8000-00000000000'+n
const key = n => pageKey(id(n))
const browser = await chromium.launch({ chromiumSandbox:true, executablePath:process.env.CHROMIUM || '/usr/bin/chromium', headless: !process.env.HEADED })
let server, ssh
try {
  const ctx=await browser.newContext({serviceWorkers:'block'})
  await ctx.route('**/*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta charset=utf-8>
   <nav><a href="${id(1)}">A</a><a href="${id(2)}">B</a></nav>
   <main><div class="ProseMirror" role="textbox" id="prompt-textarea" contenteditable="true"></div>
   <button disabled>Send</button></main>
   <script>
     const el=document.querySelector('div'), b=document.querySelector('button')
     el.oninput=()=>b.disabled=!el.innerText.trim()
     window.sent=[]
     b.onclick=()=>{sent.push(el.innerText);el.innerText='';b.disabled=true}
     for(const link of document.links) link.onclick=e=>{e.preventDefault();history.pushState({},'',link.pathname)}
   </script>`}))
  const p=await ctx.newPage()
  p.setDefaultTimeout(4000)
  await p.goto('https://chatgpt.com'+id(1))
  const secret = randomBytes(32).toString('hex')
  server = windowServer(secret, req => linuxAction(p, req))
  if (process.env.RELAY_TEST_SSH) ssh = await (await import('./ssh-web.mjs')).sshLab(server, secret)
  else await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  async function act(action,data) {
    const req = {action,...(action==='submit'?{id:randomBytes(16).toString('hex')}:{}), ...data}
    if (ssh) return ssh.run(req)
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/v1/window', {
      method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer '+secret},
      body:JSON.stringify(req),
    })
    if (!res.ok) throw Error('HTTP '+res.status)
    return res.json()
  }
  const state=await act('inspect')
  assert.equal(state.key,key(1))
  assert.equal(state.rows.length,2)
  const jpg=Buffer.from((await act('composer')).image.jpeg,'base64')
  assert.equal(jpg.readUInt16BE(0),0xffd8)
  console.log('PASS browser',browser.version(),'two conversations, composer screenshot bytes',jpg.length)
  const text='请检查这个例子。\n第二行 🧪'
  const send={from:key(1),text,mode:'send'}
  await act('submit',send)
  assert.deepEqual(await p.evaluate(()=>sent),[text])
  await p.locator('div').fill('draft')
  await assert.rejects(act('submit',send))
  await assert.rejects(act('switch',{from:key(1),to:key(2)}))
  assert.equal(await p.locator('div').innerText(),'draft')
  await p.locator('div').fill('')
  await act('switch',{from:key(1),to:key(2)})
  assert.equal((await act('inspect')).key,key(2))
  await assert.rejects(act('submit',send))
  await act('switch',{from:key(2),to:key(1)})
  await p.evaluate(()=>{const b=document.querySelector('button');b.innerText='引导';const stop=document.createElement('button');stop.innerText='停止';document.body.append(stop)})
  await assert.rejects(act('submit',send))
  await act('submit',{...send,mode:'steer'})
  assert.deepEqual(await p.evaluate(()=>sent),[text,text])
  console.log('PASS local fixture: Chinese/emoji, submit, busy steering, A -> B -> A, stale target, protected drafts')
  const paragraphs='第一段\n\n第二段'
  await act('submit',{...send,mode:'steer',text:paragraphs})
  assert.equal(await p.evaluate(()=>sent.length),3)
  // A real editor may rewrite the draft after input. A one-character change
  // still has to cancel the click even when the line structure is valid.
  await p.evaluate(()=>{document.querySelector('div').oninput=e=>{document.querySelector('button').disabled=false;e.target.lastChild.textContent='错误内容'}})
  await assert.rejects(act('submit',{...send,mode:'steer',text:paragraphs}))
  assert.equal(await p.evaluate(()=>sent.length),3)
  console.log('PASS blank paragraphs and changed text rejection')
  if (ssh) console.log('PASS real OpenSSH via private Unix socket')
} catch (error) {
  if (ssh) console.error(ssh.diagnostic())
  throw error
} finally {
  if (ssh) ssh.close()
  else server?.close()
  await browser.close()
}
