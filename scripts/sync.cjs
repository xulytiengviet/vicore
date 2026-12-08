#!/usr/bin/env node
'use strict';
// Explicit bootstrap only. Never invoked by SDK imports.
const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process');
const C=require('../specs/integration.v1.json');
const ROOT=path.resolve(__dirname,'..');
function git(dir,...args){
 const r=cp.spawnSync('git',['-c','core.autocrlf=false','-c','core.eol=lf',...args],{cwd:dir,encoding:'utf8',maxBuffer:8*1024*1024});
 if(r.error||r.status!==0)throw Error('git '+args[0]+': '+(r.error?.message||r.stderr.trim()));
 return r.stdout.trim();
}
function sync(name){
 const s=C.sources[name], dep=C[s.repo_key], dest=path.join(ROOT,s.directory);
 if(!/^[a-f0-9]{40}$/.test(dep.revision)||!/^xulytiengviet\/[A-Za-z0-9._-]+$/.test(dep.repo))throw Error('invalid pin');
 if(fs.existsSync(dest)){
   if(!fs.existsSync(path.join(dest,'.git'))||git(dest,'rev-parse','HEAD')!==dep.revision)throw Error('existing checkout has wrong revision: '+dest);
   if(git(dest,'status','--porcelain','--untracked-files=no'))throw Error('existing checkout has tracked modifications: '+dest);
   for(const p of s.files)if(!fs.existsSync(path.join(dest,p)))throw Error('missing pinned file: '+p);
   console.log(name+': existing pinned checkout'); return;
 }
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 const tmp=fs.mkdtempSync(dest+'-tmp-');
 try{
   git(tmp,'init','-q');
   git(tmp,'config','core.autocrlf','false');
   git(tmp,'config','core.eol','lf');
   git(tmp,'remote','add','origin','https://github.com/'+dep.repo+'.git');
   git(tmp,'fetch','--depth=1','--no-tags','origin',dep.revision);
   if(git(tmp,'rev-parse','FETCH_HEAD')!==dep.revision)throw Error('fetch revision mismatch');
   git(tmp,'sparse-checkout','init','--no-cone');
   git(tmp,'sparse-checkout','set','--no-cone',...s.files.map(p=>'/'+p));
   git(tmp,'checkout','--detach',dep.revision);
   for(const p of s.files)if(!fs.existsSync(path.join(tmp,p)))throw Error('missing pinned file: '+p);
   fs.renameSync(tmp,dest);
   console.log(name+': '+s.files.length+' selected files at '+dep.revision);
 }finally{if(fs.existsSync(tmp))fs.rmSync(tmp,{recursive:true,force:true});}
}
try{
 const args=process.argv.slice(2);
 const names=args.length?args:Object.keys(C.sources);
 for(const n of names){if(!Object.hasOwn(C.sources,n))throw Error('unknown source: '+n);sync(n);}
}catch(e){console.error(e.message);process.exitCode=1;}
