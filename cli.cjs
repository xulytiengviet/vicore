#!/usr/bin/env node
'use strict';
const {loadCore,loadRegistry,contract}=require('./src/index.cjs');
try{
 const [cmd,path,source,text,...extra]=process.argv.slice(2);
 if(extra.length)throw Error('quote the input as one argument');
 let result;
 if(cmd==='contract'&&!path)result=contract();
 else if(cmd==='registry'&&path&&!source)result=loadRegistry(path);
 else if(cmd==='audit'&&path&&!source)result=loadCore(path).audit();
 else if(cmd==='convert'&&path&&source&&text!==undefined)result=loadCore(path).convert(text,source);
 else if(cmd==='inspect'&&path&&source&&text!==undefined)result=loadCore(path).inspect(text,source);
 else throw Error('usage: node cli.cjs contract | registry PATH | audit CONVERTER | convert CONVERTER MODE TEXT | inspect CONVERTER MODE WORD');
 console.log(JSON.stringify(result,null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
