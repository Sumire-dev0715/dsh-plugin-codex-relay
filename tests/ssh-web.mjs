// Local, disposable OpenSSH pair. The test server allows only the browser request handler.
import { spawn, execFile, execFileSync } from 'node:child_process'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { userInfo } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { sshRequest } from '../src/dot/ssh.js'
import { setTimeout as sleep } from 'node:timers/promises'

export async function sshLab(server, key) {
  const home = mkdtempSync(join(process.cwd(), '.relay-ssh-'))
  const dir = join(home, '.config/dsh-browser')
  const entry = resolve('src/window-server.js')
  const command = 'env HOME=' + home + ' ' + process.execPath + ' ' + entry + ' request'
  if (!/^[a-zA-Z0-9/. _=-]+$/.test(command)) throw Error('unexpected test directory')
  let sshd
  const close = () => {
    sshd?.kill()
    server.close()
    rmSync(home, { recursive: true, force: true })
  }
  try {
    mkdirSync(dir, {recursive:true,mode:0o700})
    writeFileSync(join(dir,'browser.key'),key,{mode:0o600})
    server.listen(join(dir,'browser.sock'))
    await once(server,'listening')
    for (const file of ['host','client'])
      execFileSync('ssh-keygen',['-q','-t','ed25519','-N','','-f',join(home,file)])
    const net = createServer()
    net.listen(0,'127.0.0.1')
    await once(net,'listening')
    const port = net.address().port
    net.close()
    writeFileSync(join(home,'authorized'), 'restrict ' + readFileSync(join(home,'client.pub')), {mode:0o600})
    writeFileSync(join(home,'known'), '[127.0.0.1]:' + port + ' ' + readFileSync(join(home,'host.pub')))
    const config = join(home,'client.conf')
    writeFileSync(config, [
      'Host dsh-browser', 'HostName 127.0.0.1','Port '+port, 'User '+userInfo().username,
      'IdentityFile '+home+'/client', 'UserKnownHostsFile '+home+'/known', 'IdentitiesOnly yes',
      'IdentityAgent none', 'GlobalKnownHostsFile none',
    ].join('\n')+'\n')
    const conf = join(home,'sshd.conf')
    writeFileSync(conf, [
      'ListenAddress 127.0.0.1','Port '+port,'PidFile '+home+'/pid',
      'HostKey '+home+'/host', 'AuthorizedKeysFile '+home+'/authorized',
      'PasswordAuthentication no','KbdInteractiveAuthentication no','AuthenticationMethods publickey',
      'PermitRootLogin no','AllowUsers '+userInfo().username,'DisableForwarding yes',
      'PermitTTY no','ForceCommand '+command,
    ].join('\n')+'\n')
    sshd=spawn('/usr/sbin/sshd',['-D','-e','-f',conf],{stdio:['ignore','ignore','pipe']})
    let log=''
    sshd.stderr.on('data',part=>{log+=part})
    await sleep(300)
    if (sshd.exitCode !== null) throw Error(log)
    const execute = promisify(execFile)
    const run = data => sshRequest(data, (file, args, opts) =>
      execute(file, ['-F',config,...args], opts))
    return {run, close, config, diagnostic:()=>log.split('\n').filter(line=>!line.includes('publickey')).slice(-5)}
  } catch (err) {close(); throw err}
}
