import {spawn,execFileSync} from 'node:child_process';
import {mkdirSync,openSync,closeSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';
import {address} from './http.mjs';
import {root,renderPage} from './library.mjs';

const entry=join(root,'server/start.mjs');
const action=process.argv[2];
async function active(){
  let response;
  try{response=await fetch(address+'/health',{signal:AbortSignal.timeout(1200),redirect:'error'});}
  catch(e){if(e.cause?.code==='ECONNREFUSED')return null;throw e;}
  const pid=Number((await response.text()).match(/^prompt-library:(\d+)$/)?.[1]);
  if(!pid||pid<=1)throw Error(address+' 正由其他程序使用。');
  const cmd=execFileSync('ps',['-p',String(pid),'-o','command='],{encoding:'utf8'}).trim();
  if(!cmd.endsWith(' '+entry))throw Error('该进程不属于这个项目，已保留。');
  return pid;
}
let pid=await active();
if(action==='stop'){
  if(pid){
    process.kill(pid,'SIGTERM');
    for(let i=0;i<40 && await active()===pid;i++)await pause(75);
    if(await active())throw Error('服务仍在运行。');
  }
  console.log('服务已停止。');
} else if(action==='open'||action==='start'){
  renderPage();
  if(!pid){
    mkdirSync(join(root,'.local'),{recursive:true});
    const fd=openSync(join(root,'.local/service.log'),'a',0o600);
    const child=spawn(process.execPath,[entry],{cwd:root,detached:true,stdio:['ignore',fd,fd]});
    child.unref(); closeSync(fd);
    for(let i=0;i<45 && !pid;i++){await pause(90);pid=await active();}
    if(!pid)throw Error('启动失败，请检查 .local/service.log');
  }
  console.log('我的提示词库  '+address);
  if(action==='open')execFileSync('/usr/bin/open',[address]);
} else throw Error('请选择 start、open 或 stop。');
