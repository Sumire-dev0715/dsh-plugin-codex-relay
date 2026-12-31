import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bridge } from '../dist/dot/index.js'
import { pageKey } from '../dist/dot/browser.js'
import { windowServer, vpsRequest } from '../dist/dot/vps.js'
const id = () => randomBytes(16).toString('hex')
const task = '01234567-89ab-cdef-0123-456789abcdef'
const page = pageKey('/local/' + task)
const other = pageKey('/local/' + task.replace('0','1'))
const config = { sender:'me@example.org', dot:'test@dotmail.com', env:'pod' }
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'relay-web-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
function fixture(t) {
  const dir = temp(t)
  const calls = []
  const state = { key:page, home:false, busy:false, blank:true, rows:[{ key:page },{ key:other }] }
  const web = {
    device:'linux', mail:false, scope:undefined,
    async run(device, req) {
      assert.equal(device, web.device)
      calls.push(req)
      if (req.action === 'inspect') return { ...state }
      if (req.action === 'switch') state.key = req.to
      if (req.action === 'submit' && web.timeout) throw Error('connection lost')
      return { key:state.key, clicked:true }
    },
  }
  let sent = 0
  const gmail = {
    disconnect() {}, restore() { assert.ok(web.mail) }, status:() => ({identity:config.sender}),
    api:() => async path => {
      if (path.startsWith('messages?')) return {messages:[{id:'1'}]}
      if (path.startsWith('messages/1?')) return {id:'1',threadId:'m',internalDate:String(Date.now()),payload:{
        headers:[{name:'From', value:config.dot}], mimeType:'text/plain',
        body:{data:Buffer.from('任务 ID：'+task).toString('base64url')},
      }}
      assert.equal(path,'messages/send')
      sent++
      return {threadId:'m'}
    },
  }
  const open = () => bridge(dir, () => web.scope, gmail, web)
  let app = open()
  t.after(() => app.close())
  const control = (op, args={}) => app.control({op,device:web.device,config:web.config,grant:web.scope?.id,...args})
  return { web, state, calls, control, sent:()=>sent, sink:()=>app.sink, restart(){app.close();app=open()} }
}

test('web-only chat, folders, restart and device switch preserve the selected page without Gmail',async t=>{
  const {control, web, state, restart, calls, sink} = fixture(t)
  const bind = { page, title:'会话 A' }
  await assert.rejects(control('webBind',{...bind,page:other}))
  const {selected} = await control('webBind',bind)
  assert.equal((await control('webBind',bind)).selected,selected)
  await control('createFolder',{name:'测试'})
  const folderId = (await control('view')).folders[1].id
  await control('move',{chatId:selected,folderId})
  const args = {page,chatId:selected,id:id(),mode:'send',relay:false,prompt:'原文'}
  await control('webSend',args)
  assert.equal(calls.at(-1).text,'原文')
  assert.equal(sink().deliver('other',args.id,'answer'),'unknown')
  await assert.rejects(control('webSend',args), /已提交/)
  await assert.rejects(control('send',args))
  restart()
  web.device='vps'
  state.key=other
  state.blank=false
  await assert.rejects(control('webShow',args))
  state.blank=true
  await assert.rejects(control('webSend',{...args,id:id()}))
  await control('webShow',args)
  assert.equal(state.key,page)
  state.busy=true
  await assert.rejects(control('webSend',{...args,id:id()}))
  await control('webSend',{...args,id:id(),mode:'steer'})
  const result=await control('view',{selected})
  assert.equal(result.chats[0].folder,folderId)
  assert.deepEqual(result.turns.map(t=>t.device),['linux','vps'])
  assert.equal(result.connected,false)
  web.mail=true
  await control('save',{config})
  web.config=config
  assert.equal((await control('view')).chats[0].id,selected)
  await control('deleteChat',{chatId:selected,confirm:true})
  assert.notEqual((await control('webBind',bind)).selected,selected)
})

test('Dot binding requires exact task, shares history, never resends after ambiguity, allows explicit email',async t=>{
  const {control,web,state,sent}=fixture(t)
  web.scope={root:'/test',id:'g',until:null}
  web.mail=true
  await control('save',{config})
  web.config=config
  const {selected}=await control('send',{id:id(),prompt:'start'})
  const args={chatId:selected,page,relay:true,prompt:'next',id:id(),mode:'send'}
  await assert.rejects(control('webBind',args),/等待 Dot/)
  await control('sync')
  state.key=other
  await assert.rejects(control('webBind',{...args,page:other}),/不一致/)
  state.key=page
  await assert.rejects(control('webBind',{title:'duplicate',page}),/原聊天/)
  await control('webBind',args)
  web.timeout=true
  assert.match((await control('webSend',args)).warning,/未确认/)
  await assert.rejects(control('webSend',args),/已提交/)
  assert.equal(sent(),1)
  await control('send',{chatId:selected,prompt:'email',id:id()})
  assert.equal(sent(),2)
  const {turns}=await control('view',{selected})
  assert.deepEqual(turns.map(t=>t.status),['sent','unknown','sent'])
  await control('webUnlink',args)
  await assert.rejects(control('webShow',args))
  assert.equal((await control('view')).chats[0].task,task)
})

test('web attachment and reply restricted to grant, stale device, grant and project fail closed',async t=>{
  const {control,web,calls,sink}=fixture(t)
  web.scope={root:'/test',id:'g',until:null}
  const {selected}=await control('webBind',{page,title:'A'})
  const args={page,chatId:selected,relay:true,prompt:'read',mode:'send',id:id(),files:[{name:'例子',data:'YQ=='}]}
  await assert.rejects(control('webSend',{...args,relay:false}))
  await assert.rejects(control('webSend',{...args,device:'edge'}))
  await assert.rejects(control('webSend',{...args,grant:'old'}))
  await control('webSend',args)
  const req=calls.at(-1)
  assert.match(req.text,/grantId 等于 g/)
  assert.ok(req.text.includes('attachments --turn '+args.id) && req.text.includes('reply --turn '+args.id))
  assert.equal(sink().attachment('x',args.id,0,0),undefined)
  assert.equal(sink().attachment('g',args.id,0,0).data,'YQ==')
  assert.equal(sink().deliver('x',args.id,'report'),'unknown')
  assert.equal(sink().deliver('g',args.id,'report'),'accepted')
  assert.equal(sink().attachment('g',args.id,0,0),undefined)
  assert.equal((await control('view',{selected})).turns[0].answer,'report')
  web.scope.until=Date.now()+120000
  await control('webSend',{...args,id:id()})
  assert.ok(calls.at(-1).text.includes('until 等于 '+web.scope.until))
  assert.ok(!calls.at(-1).text.includes('grantId'))
  web.scope.root='/other'
  await assert.rejects(control('webSend',{...args,id:id()}),/项目/)
  web.scope.root='/test'
  const run=web.run
  web.run=async (...a)=>{web.scope={...web.scope,id:'rotated'}; return run(...a)}
  await assert.rejects(control('webSend',{...args,id:id()}),/授权/)
})

test('private browser endpoint rejects missing auth, browser origins, URL injection, unknown commands and replay',async t=>{
  const key=randomBytes(32).toString('hex')
  let count=0
  const server=windowServer(key,async()=>{count++;return {clicked:true}})
  server.listen(0,'127.0.0.1')
  t.after(()=>server.close())
  await once(server,'listening')
  const post=async(body,headers={})=>(await fetch('http://127.0.0.1:'+server.address().port+'/v1/window',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key,...headers},body:JSON.stringify(body),
  })).status
  const req={action:'submit',from:page,mode:'send',id:id(),text:'hello'}
  assert.equal(await post(req,{Authorization:'Bearer invalid'}),403)
  assert.equal(await post(req,{Origin:'https://example.org'}),403)
  assert.equal(await post({...req,url:'https://example.org'}),400)
  assert.equal(await post({action:'open'}),400)
  assert.equal(await post(req),200)
  assert.equal(await post(req),409)
  assert.equal(count,1)
  const dir=temp(t)
  for(const url of ['http://127.0.0.1','https://test.example.org','https://a.b.ts.net@evil.example']){
    writeFileSync(join(dir,'vps.json'),JSON.stringify({key,url}),{mode:0o600})
    await assert.rejects(vpsRequest(dir,req),/私网/)
  }
})
