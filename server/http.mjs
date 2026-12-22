import {createServer} from 'node:http';
import {renderPage} from './library.mjs';

export const host='127.0.0.1', port=4371;
export const address='http://'+host+':'+port;
export function createApp() {
  return createServer((req,res)=>{
    const finish=(status,type,body)=>{
      res.writeHead(status,{
        'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
        'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
      });
      res.end(req.method==='HEAD'?'':body);
    };
    const target=host+':'+res.socket.localPort;
    if(req.headers.host!==target || (req.headers.origin&&req.headers.origin!=='http://'+target))
      return finish(403,'text/plain','仅支持本机访问');
    if(!['GET','HEAD'].includes(req.method))return finish(405,'text/plain','只读服务');
    const path=req.url.split('?')[0];
    if(path==='/health')return finish(200,'text/plain','prompt-library:'+process.pid);
    if(path!=='/'&&path!=='/index.html')return finish(404,'text/plain','未找到该页面');
    try{finish(200,'text/html',renderPage());}
    catch(err){console.error(err.message);finish(500,'text/plain','词库加载失败，请让维护者运行 npm test 核对内容。');}
  });
}
