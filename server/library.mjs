import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
export const root = fileURLToPath(new URL('../', import.meta.url));

export function parseEntry(text) {
  const fail = msg => { throw Error(msg); };
  const [header, ...chunks] = text.replaceAll('\r\n','\n').trim().split(/^## /m);
  const lines = header.trim().split('\n');
  if (lines.shift() !== '---' || lines.pop() !== '---') fail('需要以 --- 分隔的文件头');
  const row = Object.create(null);
  for (const line of lines) {
    const match = /^([A-Za-z]+): (.+)$/.exec(line);
    if (!match || Object.hasOwn(row,match[1])) fail('文件头字段错误或重复');
    row[match[1]] = match[2].trim();
  }
  const sections = new Map(Object.entries({
    '思路':'idea', '拆解':'steps', '关键句':'focus', '例子':'example', '练习':'exercise', '参考':'answer',
    '常用版':'short', '完整版':'full', '原文':'raw'
  }));
  for(const chunk of chunks){
    const key = sections.get(chunk.split('\n')[0].trim());
    if(!key || Object.hasOwn(row,key)) fail('小节名错误或重复');
    row[key] = chunk.slice(chunk.indexOf('\n')+1).trim();
  }
  const required = ['id','title','category','order','scene','aliases','related','idea','steps','example','exercise','answer','short'];
  for (const field of required) if(!row[field]) fail('空字段 '+field);
  if(!/^\d+$/.test(row.id) || !/^\d+$/.test(row.order)) fail('id 和 order 应为数字');
  row.id = Number(row.id);
  row.order = Number(row.order);
  row.related = row.related.split(/\s+/).map(Number);
  row.aliases = row.aliases.split(/\s+/);
  row.steps = row.steps.split('\n').map(line=>line.split(' ｜ '));
  if(row.steps.length!==3 || row.steps.some(s=>s.length!==2 || s.some(v=>!v.trim()))) fail('需要三行“小标题 ｜ 解读”');
  if(row.pattern || row.revision){
    if(!/^[a-z0-9_]+$/.test(row.pattern||'') || !/^[a-f0-9]{40}$/.test(row.revision||'')) fail('上游来源不完整');
    row.url = 'https://github.com/danielmiessler/Fabric/blob/'+row.revision+'/data/patterns/'+row.pattern+'/system.md';
  }
  for(const v of [row.effect,row.fullEffect,row.rawEffect]){
    if(v && !['read','change','neutral'].includes(v)) fail('未知的操作类型');
  }
  if(row.fullInput && !row.full) fail('缺少完整版');
  const focus = row.focus?.split(' ｜ ');
  if(focus?.length!==2 || !focus[0] || !focus[1] || !row.short.includes(focus[0]))fail('关键句必须摘自常用版，后附解读');
  [row.focus,row.reason]=focus;
  return row;
}

export function loadLibrary(dir = resolve(root,'library')) {
  const rows = [], ids = new Set();
  for(const group of readdirSync(dir,{withFileTypes:true}).filter(x=>x.isDirectory() && !x.name.startsWith('.'))){
    const folder=join(dir,group.name);
    for(const file of readdirSync(folder,{withFileTypes:true}).filter(x=>x.isFile() && x.name.endsWith('.md'))){
      try{
        const row=parseEntry(readFileSync(join(folder,file.name),'utf8'));
        if(ids.has(row.id)) throw Error('重复 ID '+row.id);
        if(row.category!==group.name) throw Error('分类与目录不一致');
        ids.add(row.id);
        rows.push(row);
      } catch(err) {throw Error(file.name+' · '+err.message);}
    }
  }
  if(!rows.length) throw Error('提示词库为空');
  for(const row of rows){
    if(row.related.some(id=>!ids.has(id) || id===row.id) || new Set(row.related).size!==row.related.length)
      throw Error(row.title+' · 关联方法无效');
  }
  return rows.sort((a,b)=>a.order-b.order || a.id-b.id);
}

// 页面和离线文件共用同一份快照。只嵌入库文件，正文永远按纯文本展示。
export function renderPage() {
  const read = name=>readFileSync(resolve(root,name),'utf8');
  const data=JSON.stringify(loadLibrary()).replaceAll('<','\\u003c');
  const js=['logic.js','art.js','app.js'].map(name=>read('web/'+name)).join('\n').replace(/<\/script/gi,'<\\/script');
  return read('web/index.html')
    .replace('/* WEB_STYLE */',()=>read('web/style.css'))
    .replace('/* WEB_APP */',()=>js)
    .replace('<!-- NOTICE -->',()=>read('LICENSE-Fabric.txt').replaceAll('<','&lt;'))
    .replace('/* LIBRARY */',()=>data);
}
