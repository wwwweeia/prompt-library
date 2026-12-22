// 使用本机已有 Playwright，独立浏览器只访问本地服务与测试下载的快照。
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {address} from '../server/http.mjs';
import {loadLibrary} from '../server/library.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const b=await chromium.launch({channel:'chrome'});
const work=mkdtempSync(join(tmpdir(),'book-ui-'));
try {
  const p=await b.newPage({viewport:{width:1280,height:810}});
  const err=[], external=[];
  p.on('pageerror',e=>err.push(e.message));
  p.on('request',r=>{if(!r.url().startsWith(address+'/') && /^https?:/.test(r.url()))external.push(r.url())});
  p.setDefaultTimeout(3500);
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>{window.testCopy=v}}}));
  const q=s=>p.locator(s), click=s=>q(s).click(), text=s=>q(s).innerText(), entry=id=>'#results [data-id="'+id+'"]';
  const search=async term=>q('#query').fill(term);
  const copied=async selector=>{await click(selector);return p.evaluate(()=>window.testCopy)};
  const rows=loadLibrary();
  const category=name=>'[data-category="'+name+'"]';
  const selected=async name=>{
    assert.equal(await q('#categories [aria-pressed=true]').getAttribute('data-category'),name);
    assert.equal(await q('#results button').count(),Number(await text(category(name)+' small')));
  };
  await p.goto(address+'/');
  assert.equal(await q('#results button').count(),rows.length);
  assert.equal(await q('#sidebar select').count(),0);
  const groups=[...new Set(rows.map(r=>r.category))];
  assert.equal(await q('#categories button').count(),groups.length+1);
  for(const name of groups){
    await click(category(name));await selected(name);
    const expected=rows.filter(r=>r.category===name).map(r=>r.id);
    assert.deepEqual(await q('#results button').evaluateAll(els=>els.map(el=>Number(el.dataset.id))),expected);
  }
  await click(category(''));
  await click(entry(32));await click('#contrast summary');
  await click(category('开发与测试'));
  assert.equal(await text('#title'),'最小改动实现');
  assert.ok(await q('#excerpt').isVisible());
  await click('[data-source="fabric"]');
  await selected('开发与测试');
  assert.equal(await q('#results button').count(),rows.filter(r=>r.pattern&&r.category==='开发与测试').length);
  await search('代码审查');
  assert.equal(await q('#results button').count(),1);
  assert.ok(await q(category('研究与学习')).isDisabled());
  await click(category('开发与测试'));await selected('');
  assert.equal(await q('#query').inputValue(),'代码审查');
  await search('');await click('[data-source=""]');
  console.log('分类直达、阅读位置、搜索数量和来源联动通过');
  await p.goto(address+'/#fabric/39');
  await q('#title').filter({hasText:'从阅读中提炼洞察'}).waitFor();
  assert.equal(await q('#results button').count(),rows.filter(r=>r.pattern).length);
  await click('[data-source="fabric"]');
  assert.equal(await q('#results button').count(),rows.filter(r=>r.pattern).length);
  await click('[data-source="personal"]');
  assert.equal(await q('#results button').count(),rows.filter(r=>!r.pattern).length);
  await click('[data-source=""]');
  for(const r of rows){
    await click(entry(r.id));
    assert.equal(await text('#title'),r.title);
    assert.equal(await q('#steps li').count(),3);
    await click('#contrast summary');
    assert.equal(await text('#excerpt mark'),r.focus);
    assert.equal(await q('#excerpt').textContent(),r.short);
    await click('#solution summary');assert.equal(await text('#answer'),r.answer);
    if(r.pattern)assert.equal(await q('#credit a').getAttribute('href'),r.url);
  }
  console.log('学习页、原句高亮、练习、出处',rows.length);
  for(const [term,id] of [['先别改',34],['项目体检',34],['查脚本',38],['反驳我',18],['少改点',32],['先问我',35]]){
    await search(term);assert.equal(await q('#results button').first().getAttribute('data-id'),String(id));
  }
  await search('不存在的搜索字符串xx');assert.ok(await q('#empty').isVisible());await click('#reset');
  await search('项目体检');await click('#useTab');
  await q('#fields input').fill('3');
  await p.locator('#suggest button').filter({hasText:'认知成本'}).click();
  await q('#mode').selectOption({label:'分阶段执行'});
  await click('[aria-label="上移认知成本"]');
  const combined=await q('#output').inputValue();
  assert.ok(combined.includes('阶段 1 · 认知成本')&&combined.includes('3 个问题'));
  assert.equal(await copied('#copy'),combined);
  await click('#pick');await q('#pickQuery').fill('第一性原理');await click('#options [data-id="13"]');
  assert.ok(await q('#copy').isDisabled());assert.ok(await q('#conflict').isVisible());
  await click('#conflict button');assert.ok(await q('#copy').isEnabled());
  assert.ok(!(await copied('#copy')).includes('修复一下'));
  await click('[aria-label="移除认知成本"]');
  await q('#output').fill('手动的临时预览');p.once('dialog',d=>d.dismiss());await click('#resetText');
  assert.equal(await copied('#copy'),'手动的临时预览');
  p.once('dialog',d=>d.accept());await click('#resetText');
  await search('钢人');assert.ok(await q('#copy').isDisabled());
  assert.match(await copied('#template'),/\{\{问题\}\}/);
  const secret='测试临时输入-不是原文<&>';
  await q('#fields textarea').fill(secret);
  assert.ok((await copied('#copy')).includes(secret));
  await q('#versions button').filter({hasText:'完整版'}).click();
  assert.ok((await copied('#copy')).includes(secret));
  const download=p.waitForEvent('download');await click('#offline');
  const file=join(work,'book.html');await (await download).saveAs(file);
  const data=readFileSync(file,'utf8');
  assert.ok(!data.includes(secret)&&!data.includes('手动的临时预览'));
  await p.context().setOffline(true);
  await p.goto(pathToFileURL(file).href);
  assert.equal(await q('#results button').count(),rows.length);
  assert.ok(await q('#offline').isHidden());
  await search('查脚本');await click('#useTab');await q('#versions button').filter({hasText:'原文'}).click();
  assert.equal(await copied('#copy'), rows.find(r=>r.id===38).raw);
  await click('#studyTab');await search('extract_wisdom');assert.ok((await text('#title')).includes('洞察'));
  await search('');await click(category('需求与协作'));await selected('需求与协作');
  await click(category(''));await selected('');
  console.log('组合、冲突边界、变量、临时编辑、离线回读及复制内容通过');
  for(const width of [320,390,768,820,1024,1440]){
    await p.setViewportSize({width,height:840});
    if(width<=780 && !await q('#sidebar').isVisible())await click('#back');
    const visible=await q('#categories button').evaluateAll(buttons=>buttons.every(b=>{
      const box=b.getBoundingClientRect();
      return box.width>0&&box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight&&b.scrollWidth<=b.clientWidth;
    }));
    assert.ok(visible,'分类应全部可见 '+width);
    await click(category('工程治理'));await selected('工程治理');
    await click(category('工程治理'));await selected('');
    await search('先别改');await click(entry(34));
    assert.ok(await q('#reader').isVisible());
    await click('#useTab');await q('#suggest button').first().click();
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('#reader').scrollWidth<=document.querySelector('#reader').clientWidth),'布局宽度 '+width);
    await click('#studyTab');
    if(width<=780)await click('#back');
    await search('');await click(entry(17));
  }
  assert.deepEqual(err,[]);assert.deepEqual(external,[]);
  console.log('320–1440px 布局通过，无页面错误、无外部请求');
}finally{await b.close();rmSync(work,{recursive:true,force:true});}
