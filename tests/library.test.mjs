import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {once} from 'node:events';
import {createApp,host} from '../server/http.mjs';
import {loadLibrary,renderPage,parseEntry} from '../server/library.mjs';
import '../web/logic.js';

const rows=loadLibrary(), get=id=>rows.find(r=>r.id===id), idx=Book.index(rows);
const plan=(...ids)=>ids.map(id=>({r:get(id),v:'short'}));

test('个人条目保留原文，学习内容和来源可以回查',()=>{
  for(let i=0;i<39;i++)assert.ok(get(i).raw && !get(i).pattern);
  for(const r of rows){
    assert.ok(r.short.includes(r.focus));
    assert.ok(r.reason && r.exercise && r.answer && r.example);
    assert.ok(!r.pattern||r.url.endsWith('/'+r.pattern+'/system.md'));
    assert.equal(Book.search(idx,r.title)[0].id,r.id);
    assert.equal(r.steps.length,3);
  }
  assert.equal(new Set(rows.map(r=>r.title)).size,rows.length);
  assert.ok(rows.filter(r=>r.pattern).length>=12);
  assert.equal(Book.search(idx,'','personal').length+Book.search(idx,'','fabric').length,rows.length);
  assert.throws(()=>parseEntry('unstructured'));
});

test('迁移时逐字段与旧 HTML 对照',{skip:!process.env.ORIGINAL_BOOK},()=>{
  const old=JSON.parse(readFileSync(process.env.ORIGINAL_BOOK,'utf8').split('id="data">')[1].split('</script>')[0]);
  assert.equal(old.length,39);
  for(const p of old){
    const r=get(p.id);
    for(const [key,name] of Object.entries({n:'title',t:'short',c:'category',k:'keywords',full:'full',raw:'raw'}))
      assert.equal(p[key],r[name],r.title+' · '+name);
  }
});

test('口语、关键词、英文名称与交叉筛选',()=>{
  const cases={'先别改':34,'项目体检':34,'少改点':32,'先问我':35,'反驳我':18,'查脚本':38,'代码审查':47,'学提问':43,extract_wisdom:39,'钢人 选哪个':17,'双钢人':17};
  for(const [q,id] of Object.entries(cases))assert.equal(Book.search(idx,q)[0].id,id,q);
  assert.equal(Book.search(idx,'先别改','','工程治理')[1].id,38);
  assert.equal(Book.search(idx,'不存在的词库测试qxf').length,0);
  assert.ok(Book.search(idx,'','fabric','研究与学习').every(r=>r.pattern&&r.category==='研究与学习'));
});

test('同名同义合并，异义或默认值不同则分开，临时输入不会递归替换',()=>{
  let parts=plan(34,38);
  let base=Book.compose(parts,false,new Map());
  assert.equal(base.fields.length,2);
  const filled=Book.compose(parts,true,new Map([[base.fields[0].id,'2']]));
  assert.equal(filled.text.split('2 个问题').length,3);
  assert.ok(filled.text.includes('阶段 2 · 脚本与引用关系审查'));
  assert.ok(base.template.includes('{{优先问题数|3–5}}'));
  parts.push({r:{short:'{{优先问题数|3}}',title:'样例'},v:'short'});
  parts.push({r:{short:'{{优先问题数|3}}',scope:'其他范围',title:'样例二'},v:'short'});
  assert.equal(Book.compose(parts,false,new Map()).fields.length,4);
  const t=Book.compose(plan(37),false,new Map());
  assert.deepEqual(t.missing,['主性能指标','性能目标']);
  assert.equal(t.fields.length,3);
  assert.equal(t.text.match(/5 个问题/g).length,3);
  const steel=plan(17),question=Book.compose(steel,false,new Map()).fields[0];
  steel[0].v='full';
  const expanded=Book.compose(steel,false,new Map([[question.id,'A </script> $& {{原文}}']]));
  assert.ok(expanded.text.endsWith('「A </script> $& {{原文}}」'));
});
test('明确的读写冲突在不同组合顺序和版本下都能识别',()=>{
  for(const staged of [true,false]){
    const parts=plan(13,34);
    assert.equal(Book.compose(parts,staged,new Map()).conflict.change.r.id,13);
    parts[0].v='full';assert.equal(Book.compose(parts,staged,new Map()).conflict,null);
    parts[0].v='raw';assert.ok(Book.compose(parts.reverse(),staged,new Map()).conflict);
    assert.ok(Book.compose(plan(47,33),staged,new Map()).conflict);
    assert.equal(Book.compose(plan(34,28),staged,new Map()).conflict,null);
  }
});
test('离线数据可回读，内联脚本可以解析',()=>{
  const html=renderPage();
  const snapshot=JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
  assert.deepEqual(snapshot,JSON.parse(JSON.stringify(rows)));
  assert.ok(!html.includes('/* WEB_')&&!html.includes('<script src='));
  new Function(html.split('<script>')[1].split('</script>')[0]);
});
test('服务仅在回环地址提供只读页面，拒绝外部来源及未知路径',async t=>{
  const server=createApp().listen(0,host);
  await once(server,'listening');
  t.after(()=>server.close());
  const url='http://'+host+':'+server.address().port;
  assert.equal(server.address().address,host);
  const page=await fetch(url);
  assert.equal(page.status,200);assert.equal(await page.text(),renderPage());
  assert.equal((await fetch(url,{method:'POST'})).status,405);
  assert.equal((await fetch(url,{headers:{Origin:'https://example.org'}})).status,403);
  assert.equal((await fetch(url+'/.git/config')).status,404);
  assert.equal((await fetch(url+'/library')).status,404);
});
