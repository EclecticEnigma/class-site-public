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
for(const f of fs.readdirSync(__dirname).filter(x=>x.endsWith('.json'))){files++;let d;try{d=JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'))}catch(e){err(f,'file','invalid JSON '+e.message);continue}
 if(!d.code||f!==d.code+'.json')err(f,'code','file name must equal code');
 for(const k of['name','domain','can'])if(!d[k])err(f,k,'missing');
 if(!/^I can/.test(d.can||''))err(f,'can','must start with I can');
 if(!Array.isArray(d.m1)||d.m1.length<8)err(f,'m1','need 8 items');else d.m1.forEach((it,i)=>chk(f,'m1['+i+']',it,['mc','tf']));
 if(!Array.isArray(d.m2)||d.m2.length<8)err(f,'m2','need 8 items');else{d.m2.forEach((it,i)=>chk(f,'m2['+i+']',it,['match','sort','short','tf','mc']));const t=x=>d.m2.filter(i=>i.ty===x).length;if(!t('match')||!t('sort')||t('short')<2)err(f,'m2','need >=1 match, >=1 sort, >=2 short')}
 if(!d.m3||!d.m3.passage||d.m3.passage.length<250)err(f,'m3','passage missing or too short');
 if(!d.m3||!Array.isArray(d.m3.items)||d.m3.items.length<6)err(f,'m3','need 6 items');else d.m3.items.forEach((it,i)=>chk(f,'m3['+i+']',it,['mc','tf','short']));
}
console.log(files+' files, '+items+' items, '+bad+' problems');process.exit(bad?1:0);
