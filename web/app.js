(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const rows=JSON.parse($('data').textContent);
  const lookup=new Map(rows.map(r=>[r.id,r]));
  const index=Book.index(rows);
  const snapshot='<!doctype html>\n'+document.documentElement.outerHTML;
  const mobile=matchMedia('(max-width:780px)');
  const versionLabel={short:'常用版',full:'完整版',raw:'原文'};
  const versions=r=>Object.keys(versionLabel).filter(v=>r[v]);
  const part=r=>({r,v:'short'});
  const create=(tag,text,cls)=>{
    const n=document.createElement(tag);
    if(text!=null)n.textContent=text;
    if(cls)n.className=cls;
    return n;
  };
  function button(text,handler,cls,symbol){
    const b=create('button',text,cls);
    b.type='button';b.onclick=handler;
    if(symbol)b.prepend(icon(symbol));
    return b;
  }
  function link(href,text){
    const a=create('a',text);
    a.href=href;a.target='_blank';a.rel='noreferrer noopener';a.append(icon('expand'));return a;
  }
  function press(el,on){el.setAttribute('aria-pressed',String(on))}
  document.querySelectorAll('[data-icon]').forEach(n=>n.append(icon(n.dataset.icon)));
  let source='', category='', lastQuery='', matches=rows, current, using=false, parts=[], values=new Map(), output, dirty=false, timer;
  const sources=document.querySelectorAll('[data-source]');
  function route(){
    const [,group,id]=/^#(?:(fabric|personal)\/?)?(\d*)$/.exec(location.hash)||[];
    return {group:group||'',id:id?Number(id):null};
  }
  function syncAddress(){
    if(location.protocol==='file:'||!current)return;
    const hash='#'+(source?source+'/':'')+current.id;
    if(location.hash!==hash)history.replaceState(null,'',hash);
  }
  function showStatus(text){
    clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=text;
    timer=setTimeout(()=>$('toast').hidden=true,1900);
  }
  async function copy(text){
    if(!text.trim())return;
    try{
      await navigator.clipboard.writeText(text);
    }catch{
      $('manual').value=text;$('fallback').showModal();$('manual').select();
      try{if(!document.execCommand('copy'))return;}catch{return;}
      $('fallback').close();
    }
    showStatus('已复制到剪贴板');
  }
  $('done').onclick=()=>$('fallback').close();
  $('offline').hidden=location.protocol==='file:';
  $('offline').onclick=()=>{
    const a=create('a');
    a.download='我的提示词库-离线版.html';
    a.href=URL.createObjectURL(new Blob([snapshot],{type:'text/html;charset=utf-8'}));
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  function entry(r,choose,added=false){
    const b=button('',choose,'entry');
    b.dataset.id=r.id;
    const [fallback,tint,tile]=categories[r.category]||categories['研究与学习'];
    const symbol=create('span',null,'tile');symbol.style.setProperty('--tint',tint);symbol.style.setProperty('--tile',tile);
    symbol.append(icon(symbols[r.id]||fallback));
    const desc=create('span',null,'desc');
    desc.append(create('strong',r.title),create('small',r.scene));
    b.append(symbol,desc);
    if(added)b.append(icon('check'));
    else if(r.pattern&&source!=='fabric'){
      const f=create('span','F','fab');f.title='Fabric 精选';f.setAttribute('aria-label','Fabric 精选');b.append(f);
    }
    b.title=r.title+' · '+r.scene;
    return b;
  }
  function resetFilters(){
    source='';category='';lastQuery='';$('query').value='';
  }
  function syncList(ensure=false){
    $('results').querySelectorAll('.entry').forEach(el=>{
      const active=Number(el.dataset.id)===current?.id;
      el.setAttribute('aria-current',String(active));
      if(active&&ensure&&!mobile.matches)el.scrollIntoView({block:'nearest'});
    });
    const i=matches.indexOf(current);
    $('prev').disabled=i<=0;$('next').disabled=i<0||i===matches.length-1;
    $('position').textContent=(i+1)+' / '+matches.length;
  }
  function list(){
    const found=Book.search(index,$('query').value,source);
    matches=category?found.filter(r=>r.category===category):found;
    for(const b of sources)press(b,b.dataset.source===source);
    for(const b of $('categories').children){
      const name=b.dataset.category;
      const total=name?found.filter(r=>r.category===name).length:found.length;
      press(b,name===category);
      b.disabled=total===0&&name!==category&&name!=='';
      b.querySelector('small').textContent=total;
      b.setAttribute('aria-label',(name||'全部分类')+'，'+total+' 条');
    }
    $('count').textContent=(category||'全部分类')+'，'+matches.length+' 条';
    $('results').replaceChildren(...matches.map(r=>entry(r,()=>openEntry(r))));
    $('results').scrollTop=0;
    $('empty').hidden=!!matches.length;
    $('reader').hidden=!matches.length;
  }
  function confirmEdit(){
    return !dirty||confirm('这会替换你临时改过的预览，继续吗？');
  }
  function filter(keepCurrent=false){
    list();
    if(mobile.matches){
      document.body.classList.add('browse');
      window.scrollTo(0,0);
    }
    if(!matches.length)return;
    if(matches[0]!==current&&!(keepCurrent&&matches.includes(current)))show(matches[0]);
    else {syncList(keepCurrent);syncAddress();}
  }
  function reset(){
    if(!confirmEdit())return;
    resetFilters();list();using=false;show(matches[0]);
    if(mobile.matches)document.body.classList.add('browse');
  }
  $('reset').onclick=reset;
  document.querySelector('.brand').onclick=e=>{e.preventDefault();reset();};
  const topics=new Set(['',...Object.keys(categories),...rows.map(r=>r.category)]);
  for(const name of topics){
    const [symbol,tint]=categories[name]||['grid','var(--green)'];
    const b=button(name||'全部分类',()=>{
      const next=name===category?'':name;
      if(next===category || (next&&current?.category!==next&&!confirmEdit()))return;
      category=next;
      filter(true);
    },'topic-filter',symbol);
    b.dataset.category=name;
    b.style.setProperty('--tint',tint);
    b.append(create('small'));
    $('categories').append(b);
  }
  for(const b of sources)b.onclick=()=>{
    if(!confirmEdit())return;
    source=b.dataset.source;
    filter();
  };
  $('query').oninput=e=>{
    if(e.isComposing)return;
    if(!confirmEdit()){$('query').value=lastQuery;return;}
    lastQuery=$('query').value;filter();
  };
  $('query').oncompositionend=()=>{$('query').dispatchEvent(new Event('input'))};
  $('query').onfocus=()=>{if(mobile.matches)document.body.classList.add('browse')};
  $('query').onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      const r=matches[matches.indexOf(current)+(e.key==='ArrowDown'?1:-1)];
      if(r&&confirmEdit())show(r);
    }
    if(e.key==='Enter'&&matches.length){
      e.preventDefault();$('query').blur();openEntry(matches.includes(current)?current:matches[0]);
    }
  };
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.target.matches('input,textarea,select')||document.querySelector('dialog[open]'))return;
    if(e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault();$('query').focus();$('query').select();
    }
  });
  $('back').onclick=()=>{document.body.classList.add('browse');window.scrollTo(0,0);
    $('results').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});};
  function openEntry(r){
    if(!r || (current!==r&&!confirmEdit()))return;
    if(!matches.includes(r)){resetFilters();list();}
    if(current!==r)show(r);
    document.body.classList.remove('browse');
    if(mobile.matches)window.scrollTo(0,0);
  }
  function show(r){
    current=r;parts=[part(r)];values.clear();dirty=false;$('mode').selectedIndex=0;
    document.title=r.title+' · 我的提示词库';
    syncAddress();
    $('title').textContent=r.title;$('idea').textContent=r.idea;
    const tag=create('span',r.category,'topic');tag.prepend(icon(categories[r.category]?.[0]||'book'));
    const from=r.pattern?link(r.url,'Fabric 精选'):create('span','我的提示词');
    from.className='from';$('meta').replaceChildren(tag,create('span','','sep'),from);
    $('art').innerHTML=illustration(r.category in categories?r.category:'研究与学习');
    $('steps').replaceChildren(...r.steps.map(([label,body],i)=>{
      const li=create('li'),block=create('div');
      block.append(create('h2',label),create('p',body));
      li.append(create('span','0'+(i+1),'num'),block);return li;
    }));
    $('example').textContent=r.example;$('exercise').textContent=r.exercise;
    $('quote').textContent=r.focus;$('why').textContent=r.reason;
    const pos=r.short.indexOf(r.focus);
    $('contrast').open=false;
    $('excerpt').replaceChildren(r.short.slice(0,pos),create('mark',r.focus),r.short.slice(pos+r.focus.length));
    $('solution').open=false;$('answer').textContent=r.answer;
    $('links').replaceChildren(...r.related.map(id=>{
      const target=lookup.get(id);
      const b=button(target.title,()=>openEntry(target),'chip');b.append(icon('right'));return b;
    }));
    $('credit').hidden=!r.pattern;
    if(r.pattern){
      const license=create('details');
      license.append(create('summary','查看 MIT 许可'),create('pre',$('notice').content.textContent));
      $('credit').replaceChildren('中文提炼与练习 · 参考 ',link(r.url,'Fabric / '+r.pattern),license);
    }
    $('reader').scrollTop=0;
    updateBuilder();
    setTab(using);
    syncList(true);
  }
  $('prev').onclick=()=>openEntry(matches[matches.indexOf(current)-1]);
  $('next').onclick=()=>openEntry(matches[matches.indexOf(current)+1]);
  function navigate(){
    if(!confirmEdit()){syncAddress();return;}
    const {group,id}=route();
    resetFilters();source=group;list();
    if(!matches.length){resetFilters();list();}
    document.body.classList.remove('browse');
    using=false;show(matches.find(r=>r.id===id)||matches[0]);
  }
  window.addEventListener('hashchange',navigate);
  function setTab(on){
    using=on;
    press($('studyTab'),!on);press($('useTab'),on);
    $('study').hidden=on;$('use').hidden=!on;$('quick').hidden=on;
    if(on)resizePreview();
  }
  $('studyTab').onclick=()=>setTab(false);
  $('useTab').onclick=()=>setTab(true);
  $('quick').onclick=()=>{
    const simple=Book.compose([part(current)],false,new Map());
    copy(simple.missing.length?simple.template:simple.text);
  };
  function togglePart(r){
    if(!confirmEdit())return;
    if(parts.some(p=>p.r===r))parts=parts.filter(p=>p.r!==r);else parts.push(part(r));
    updateBuilder();
  }
  function pickList(){
    const items=Book.search(index,$('pickQuery').value).filter(d=>d!==current);
    $('options').replaceChildren(...items.map(r=>entry(r,()=>{
      $('choose').close();togglePart(r);
    },parts.some(p=>p.r===r))));
    if(!items.length)$('options').append(create('p','没有匹配的方法'));
    $('options').scrollTop=0;
  }
  $('pick').onclick=()=>{$('pickQuery').value='';pickList();$('choose').showModal();$('pickQuery').focus()};
  $('closePick').onclick=()=>$('choose').close();
  $('pickQuery').oninput=pickList;
  function move(i,d){
    if(!confirmEdit())return;
    [parts[i],parts[i+d]]=[parts[i+d],parts[i]];updateBuilder();
  }
  function changeVariant(p,v){
    if(!confirmEdit()){updateOrder();return;}
    p.v=v;updateBuilder();
  }
  function updateOrder(){
    $('combo').hidden=parts.length<2;
    $('order').replaceChildren(...parts.map((p,i)=>{
      const line=create('div',null,'line part');
      line.append(create('span',(i+1)+'. '+p.r.title));
      const variants=versions(p.r);
      if(variants.length>1){
        const select=create('select');select.setAttribute('aria-label',p.r.title+'版本');
        variants.forEach(v=>select.add(new Option(versionLabel[v],v)));select.value=p.v;
        select.onchange=()=>changeVariant(p,select.value);line.append(select);
      }
      for(const [dir,symbol,label] of [[-1,'up','上移'],[1,'below','下移'],[0,'x','移除']]){
        const b=button('',()=>dir?move(i,dir):togglePart(p.r),'',symbol);
        b.title=label+p.r.title;b.setAttribute('aria-label',b.title);
        b.disabled=dir===0?p.r===current:!parts[i+dir];line.append(b);
      }
      return line;
    }));
  }
  $('mode').onchange=()=>{
    if(!confirmEdit()){$('mode').selectedIndex=1-$('mode').selectedIndex;return;}
    updateBuilder();
  };
  const combine=()=>Book.compose(parts,$('mode').selectedIndex===1,values);
  function updateBuilder(){
    const main=parts.find(p=>p.r===current);
    const simple=Book.compose([part(current)],false,new Map());
    $('quick').replaceChildren(icon('copy'),simple.missing.length?'复制模板':'复制常用版');
    $('versions').hidden=versions(current).length===1;
    $('versions').replaceChildren(...versions(current).map(v=>{
      const b=button(versionLabel[v],()=>changeVariant(main,v));press(b,v===main.v);return b;
    }));
    const selected=parts.filter(p=>p!==main).map(p=>p.r.id);
    $('suggest').replaceChildren(...[...new Set([...current.related,...selected])].map(id=>{
      const r=lookup.get(id),on=selected.includes(id);
      const b=button(r.title,()=>togglePart(r),'chip',on?'check':'plus');press(b,on);return b;
    }));
    updateOrder();
    const {fields}=combine();
    $('fields').replaceChildren(...fields.map(field=>{
      const {id,def,name,owner}=field;
      const wide=!def||def.length>8||['时间范围','检查目录'].includes(name);
      const input=create(!def?'textarea':'input');
      if(!def)input.rows=name==='问题'?3:1;
      const repeated=fields.filter(f=>f.name===name).length>1;
      const label=create('label',name+(repeated?' · '+owner:''),wide?'big':'');
      input.autocomplete='off';input.value=values.get(id)??def;input.placeholder=def?'默认 '+def:'填写'+name;
      input.oninput=()=>{
        if(!confirmEdit()){input.value=values.get(id)??def;return;}
        values.set(id,input.value);renderPreview();
      };
      label.append(input);return label;
    }));
    renderPreview();
  }
  function resizePreview(){
    const area=$('output');
    if(!area.offsetWidth)return;
    area.style.height='auto';area.style.height=(area.scrollHeight+3)+'px';
  }
  function renderPreview(){
    output=combine();
    $('output').value=output.text;
    resizePreview();$('template').hidden=!output.fields.length;
    const conflict=output.conflict, warning=$('conflict');
    warning.hidden=!conflict;
    if(conflict){
      const {read,change}=conflict;
      const action=change.r.id===13?'写了“修复一下”':'要求改动';
      warning.replaceChildren('「'+read.r.title+'」要求只读，「'+change.r.title+'」'+action+'。请调整版本或移除冲突项。');
      if(change.r.full&&Book.effect(change.r,'full')==='read')
        warning.append(button('将「'+change.r.title+'」切换为只分析的完整版',()=>changeVariant(change,'full')));
    }
    validateText();
  }
  function validateText(){
    const text=$('output').value;
    dirty=text!==output.text;
    $('resetText').hidden=!dirty;$('tip').hidden=dirty;
    const missing=dirty?output.missing.filter(key=>text.includes('{{'+key+'}}')):output.missing;
    $('copy').disabled=!!output.conflict||!!missing.length||!text.trim();
    $('template').disabled=!!output.conflict;
    $('note').className=missing.length?'warn':'';
    $('note').textContent=missing.length?'待填写 · '+missing.join('、'):dirty?'临时修改仅用于这次复制':output.fields.length?'填写内容不会保存':'共 '+Array.from(text).length+' 个字符';
  }
  $('output').oninput=()=>{validateText();resizePreview()};
  $('resetText').onclick=()=>{if(confirmEdit())renderPreview()};
  $('template').onclick=()=>copy(output.template);
  $('copy').onclick=()=>copy($('output').value);
  window.addEventListener('resize',()=>{if(using)resizePreview()});
  navigate();
  if(!mobile.matches)$('query').focus({preventScroll:true});
})();
