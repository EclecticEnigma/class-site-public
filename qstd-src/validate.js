// node validate.js  -> checks every qstd-src/*.json against SCHEMA.md
const fs=require('fs'),path=require('path');let bad=0,files=0,items=0;
const err=(f,w,m)=>{bad++;console.log(f+' '+w+': '+m)};
function chk(f,w,it,modes){const ty=it.ty||'mc';items++;
 if(!modes.includes(ty))err(f,w,'type '+ty+' not allowed here');
 if(typeof it.t!=='string'||it.t.length<5)err(f,w,'no t');
 if(![1,2,3,4].includes(it.lv))err(f,w,'bad lv');
 if(!it.why||typeof it.why!=='string')err(f,w,'no why');
 if(ty==='mc'){if(!Array.isArray(it.c)||it.c.length!==4||new Set(it.c).size!==4)err(f,w,'need 4 distinct choices');else if(!Number.isInteger(it.k)||it.k<0||it.k>3)err(f,w,'bad k')}
 else if(ty==='tf'){if(typeof it.k!=='boolean')err(f,w,'tf k must be boolean')}
 else if(ty==='short'){if(it.kw){if(!Array.isArray(it.kw)||!it.kw.length||!it.kw.every(g=>Array.isArray(g)&&g.length&&g.every(x=>typeof x==='string')))err(f,w,'bad kw')}else if(!Array.isArray(it.k)||!it.k.length||!it.k.every(x=>typeof x==='string'&&x.trim()))err(f,w,'short needs k list')}
 else if(ty==='match'){if(!Array.isArray(it.rows)||it.rows.length!==4||!it.rows.every(r=>r.length===2&&r[0]&&r[1])||new Set(it.rows.map(r=>r[1])).size!==4)err(f,w,'match needs 4 rows with distinct right sides')}
 else if(ty==='sort'){if(!Array.isArray(it.cats)||it.cats.length<2||it.cats.length>3||!Array.isArray(it.rows)||it.rows.length<4||!it.rows.every(r=>r.length===2&&r[0]&&Number.isInteger(r[1])&&r[1]>=0&&r[1]<it.cats.length))err(f,w,'bad sort');else if(new Set(it.rows.map(r=>r[1])).size!==it.cats.length)err(f,w,'sort must use every category')}
}
// bench: 60-item sample bank, or a FULL bank (300+ items: 100+ per level, 3+ passages per set, every item tagged with its lesson) (see SCHEMA.md "Benchmark bank")
const PUNCT=/[^\p{L}\p{N}]/gu;
function chkBench(f,d){const P=d.benchPass||{},B=d.bench;
 if(!Array.isArray(B)||(B.length!==60&&B.length!==90&&B.length<300))return err(f,'bench','need 60 items (sample), 90 (15 per set and level) or 300+ (full bank)');const full=B.length>=300,seenS=new Map();
 for(const[pk,p]of Object.entries(P)){if(!/^p\d+$/.test(pk)||!p||!p.title||!p.passage)err(f,'benchPass.'+pk,'needs title and passage');else{const n=p.passage.trim().split(/\s+/).length;if(n<90||n>150)err(f,'benchPass.'+pk,'passage is '+n+' words, need 90-150')}}
 const ids=new Set(),cnt={},pset={};
 B.forEach((it,i)=>{const w='bench['+i+']';items++;
  if(it.id!=='b'+String(i+1).padStart(2,'0'))err(f,w,'id must be b01..b60 in order');ids.add(it.id);
  if(!['q','t'].includes(it.set))err(f,w,'set must be q or t');
  if(![2,3,4].includes(it.lv))err(f,w,'lv must be 2, 3 or 4');
  cnt[it.set+it.lv]=(cnt[it.set+it.lv]||0)+1;
  if(typeof it.t!=='string'||it.t.length<5)err(f,w,'no t');
  if(!it.why||typeof it.why!=='string')err(f,w,'no why');
  if(full&&(typeof it.les!=='string'||!it.les.trim()))err(f,w,'full bank: les (lesson name) needed');
  if(Array.isArray(it.c)&&it.c.some(x=>typeof x!=='string'||!x.trim()||x!==x.trim()))err(f,w,'a choice is empty or starts/ends with a space (saving trims it)');
  {const key=(it.s||it.t+'|'+JSON.stringify(it.c||it.k)).toLowerCase();if(seenS.has(key))err(f,w,'repeats '+seenS.get(key));else seenS.set(key,it.id)}
  if(it.pass!==undefined){if(!P[it.pass])err(f,w,'pass '+it.pass+' not in benchPass');else{(pset[it.pass]=pset[it.pass]||new Set()).add(it.set);pset[it.pass].n=(pset[it.pass].n||0)+1}}
  if(it.say!==undefined&&(typeof it.say!=='string'||!it.say.trim()||it.ty||it.ui))err(f,w,'say only on a pick-one item');
  const multi=it.ty==='multi',words=typeof it.s==='string'?it.s.split(' '):null;
  const idx=(k,n)=>Number.isInteger(k)&&k>=0&&k<n;
  const list=(k,n,min)=>Array.isArray(k)&&k.length>=min&&new Set(k).size===k.length&&k.every(x=>idx(x,n));
  if(it.ui==='tap'){if(!words)err(f,w,'tap needs s');else if(multi?!list(it.k,words.length,2):!idx(it.k,words.length))err(f,w,'bad tap k')}
  else if(it.ui==='place'){if(!words||!Array.isArray(it.marks)||!it.marks.length||!it.marks.every(m=>typeof m==='string'&&m))err(f,w,'place needs s and marks');
   else if(!Array.isArray(it.k)||!it.k.length||!it.k.every(p=>Array.isArray(p)&&p.length===2&&idx(p[0],it.marks.length)&&Number.isInteger(p[1])&&p[1]>=0&&p[1]<=words.length))err(f,w,'bad place k');
   else if(new Set(it.k.map(p=>p.join())).size!==it.k.length)err(f,w,'place k repeats a pair')}
  else if(it.ui==='blank'){if(!words||it.s.split('____').length!==2)err(f,w,'blank needs exactly one ____');
   if(!Array.isArray(it.c)||it.c.length<3||it.c.length>4||new Set(it.c).size!==it.c.length)err(f,w,'blank needs 3-4 distinct choices');else if(!idx(it.k,it.c.length))err(f,w,'bad k')}
  else if(it.ui!==undefined)err(f,w,'unknown ui '+it.ui);
  else if(multi){if(!Array.isArray(it.c)||it.c.length<4||it.c.length>6||new Set(it.c).size!==it.c.length)err(f,w,'multi needs 4-6 distinct choices');else if(!list(it.k,it.c.length,2)||it.k.length===it.c.length&&!/all/i.test(it.t))err(f,w,'bad multi k')}
  else if(it.ty==='tf'){if(typeof it.k!=='boolean')err(f,w,'tf k must be boolean')}
  else if(it.ty==='short'){if(!Array.isArray(it.k)||!it.k.length||!it.k.every(x=>typeof x==='string'&&x.replace(PUNCT,'')))err(f,w,'short k must be words, not only punctuation')}
  else if(it.ty!==undefined)err(f,w,'unknown ty '+it.ty);
  else{if(!Array.isArray(it.c)||it.c.length!==4||new Set(it.c).size!==4)err(f,w,'need 4 distinct choices');else if(!idx(it.k,4))err(f,w,'bad k')}
 });
 if(!full){for(const s of['q','t'])for(const l of[2,3,4])if(cnt[s+l]!==B.length/6)err(f,'bench','set '+s+' needs '+B.length/6+' items at lv '+l+', has '+(cnt[s+l]||0))}
 else{for(const l of[2,3,4]){if((cnt['q'+l]||0)+(cnt['t'+l]||0)<100)err(f,'bench','lv '+l+' needs 100+ items');for(const s of['q','t'])if((cnt[s+l]||0)<40)err(f,'bench','set '+s+' needs 40+ items at lv '+l)}
  for(const s of['q','t'])if(Object.values(pset).filter(x=>x.has(s)).length<3)err(f,'benchPass','set '+s+' needs 3+ passages')}
 for(const[pk,ss]of Object.entries(pset)){if(ss.size!==1)err(f,'benchPass.'+pk,'passage items must all be in one set');if(ss.n<5||ss.n>6)err(f,'benchPass.'+pk,'needs 5 or 6 items, has '+ss.n)}
}
for(const f of fs.readdirSync(__dirname).filter(x=>x.endsWith('.json'))){files++;let d;try{d=JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'))}catch(e){err(f,'file','invalid JSON '+e.message);continue}
 if(!d.code||f!==d.code+'.json')err(f,'code','file name must equal code');
 for(const k of['name','domain','can'])if(!d[k])err(f,k,'missing');
 if(!/^I can/.test(d.can||''))err(f,'can','must start with I can');
 if(!Array.isArray(d.m1)||d.m1.length<8)err(f,'m1','need 8 items');else d.m1.forEach((it,i)=>chk(f,'m1['+i+']',it,['mc','tf']));
 if(!Array.isArray(d.m2)||d.m2.length<8)err(f,'m2','need 8 items');else{d.m2.forEach((it,i)=>chk(f,'m2['+i+']',it,['match','sort','short','tf','mc']));const t=x=>d.m2.filter(i=>i.ty===x).length;if(!t('match')||!t('sort')||t('short')<2)err(f,'m2','need >=1 match, >=1 sort, >=2 short')}
 if(!d.m3||!d.m3.passage||d.m3.passage.length<250)err(f,'m3','passage missing or too short');
 if(d.bench!==undefined||d.benchPass!==undefined)chkBench(f,d);
 if(!d.m3||!Array.isArray(d.m3.items)||d.m3.items.length<6)err(f,'m3','need 6 items');else d.m3.items.forEach((it,i)=>chk(f,'m3['+i+']',it,['mc','tf','short']));
}
console.log(files+' files, '+items+' items, '+bad+' problems');process.exit(bad?1:0);
