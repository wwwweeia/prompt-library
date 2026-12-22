// 浏览器与离线快照共用，测试也直接加载这份逻辑。
globalThis.Book = (() => {
  const normalize = v => v.toLowerCase().replace(/[\s，。、！？：,.?!\-_/]+/g,'');
  function index(rows) {
    return rows.map(r=>({
      r, title:normalize(r.title), aliases:r.aliases.map(normalize),
      scene:normalize([r.scene,r.category,r.keywords,r.pattern,r.pattern?'Fabric':''].join(' ')),
      short:normalize(r.short),
      notes:normalize([r.idea,r.steps.flat().join(' '),r.example,r.reason,r.exercise,r.answer,r.full,r.raw].join(' '))
    }));
  }
  function score(d,q){
    if(d.title===q) return 120;
    if(d.aliases.includes(q)) return 110;
    if(d.title.includes(q)) return 100;
    if(d.aliases.some(a=>a.includes(q))) return 80;
    if(d.scene.includes(q)) return 70;
    if(q.length>1){
      let i=-1;
      for(const c of q){ i=d.title.indexOf(c,i+1); if(i===-1)break; }
      if(i>=0)return 60;
    }
    return d.short.includes(q)?45:d.notes.includes(q)?20:0;
  }
  function search(records,query,source='',category=''){
    const words=query.split(/\s+/).map(normalize).filter(Boolean);
    const filtered=records.filter(d=>(!category||d.r.category===category)&&
      (!source||(source==='fabric')===!!d.r.pattern));
    return filtered.map(d=>{
      const s=words.map(w=>score(d,w));
      return {r:d.r,score:s.every(Boolean)?s.reduce((a,b)=>a+b,1):0};
    }).filter(hit=>hit.score).sort((a,b)=>b.score-a.score).map(hit=>hit.r);
  }
  const vars=/\{\{([^{}|\n]+?)(?:\|([^{}\n]*))?\}\}/g;
  const getText=(r,v)=>v==='full'&&r.fullInput?r.full+'\n\n'+r.fullInput:r[v];
  const effect=(r,v)=>r[v+'Effect']||r.effect||'neutral';
  function compose(parts,staged,values){
    const fields=new Map(), missing=new Set();
    const read=parts.find(p=>effect(p.r,p.v)==='read');
    const change=parts.find(p=>effect(p.r,p.v)==='change');
    const conflict=read&&change?{read,change}:null;
    const prefix=parts.length<2?'':(staged?'请按以下阶段依次执行，遇到需要我确认的步骤请先暂停。':'请同时满足以下要求。若要求冲突，请先指出并向我确认。')+'\n\n';
    const blocks=parts.map(({r,v},i)=>{
      const label=parts.length===1?'':(staged?'阶段 '+(i+1)+' · ':'')+r.title+'\n';
      const template=label+getText(r,v);
      const filled=template.replace(vars,(m,key,def='')=>{
        const name=key.trim();
        const id=JSON.stringify([r.scope||'',name,def]);
        if(!fields.has(id))fields.set(id,{id,name,def,owner:r.title});
        const value=values.get(id)?.trim()||def;
        if(!value)missing.add(name);
        return value||m;
      });
      return {template,filled};
    });
    const join=k=>prefix+blocks.map(b=>b[k]).join('\n\n');
    return {template:join('template'),text:join('filled'),fields:[...fields.values()],missing:[...missing],conflict};
  }
  return {index,search,compose,effect};
})();
