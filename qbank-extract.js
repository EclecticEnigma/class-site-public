// Reads the lab data (grammar-lab, vocab-lab, morph-lab; read only) into JSON for build-qbank.py
const fs=require('fs');
const g=fs.readFileSync('grammar-lab.html','utf8').split('\n');
const s=g.findIndex(l=>l.startsWith('const GL = [].concat('));
const GL=new Function(g.slice(s,4032).join('\n').replace('const GL =','return ')+'')();
const v=fs.readFileSync('vocab-lab.html','utf8').split('\n');
const RAW=new Function(v.find(l=>l.startsWith('const RAW = ')).replace('const RAW =','return ').replace(/;\s*$/,''))();
const m=fs.readFileSync('morph-lab.html','utf8');
const MM=m.match(/const MORPH_M = `([\s\S]*?)`/)[1], MW=m.match(/const MORPH_W = `([\s\S]*?)`/)[1];
const W0=new Function(m.match(/const WEEKS0 = (\[[\s\S]*?\]\]);/)[1].replace(/^\[null,/,'return [null,')+';')();
fs.writeFileSync((process.argv[2]||'src.json'),JSON.stringify({GL,RAW,MM,MW,W0}));
//console.log(GL.length,GL.map(x=>x.w).join(','),RAW.length,W0.length, MM.split('\n').length, MW.split('\n').length);
//console.log(JSON.stringify(GL[0].rules[0].subs[0].spot[0]), Object.keys(GL[5].rules[0].subs[0]));
