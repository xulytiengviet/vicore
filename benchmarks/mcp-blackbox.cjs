#!/usr/bin/env node
'use strict';
// Black-box client: no imports from ViCore. Synthetic fixtures; no personal data.
const assert=require('node:assert/strict'),fs=require('node:fs'),{performance}=require('node:perf_hooks');
const url=process.argv[2]||'https://vicore-mcp.onrender.com/mcp';
const n=Number(process.env.BENCH_SAMPLES||50);
if(!Number.isInteger(n)||n<10||n>200)throw Error('BENCH_SAMPLES must be 10..200');
let id=0;const times=[],checks=[];
async function rpc(method,params,headers={}){
 const start=performance.now();
 const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json','accept':'application/json, text/event-stream',...headers},body:JSON.stringify({jsonrpc:'2.0',id:++id,method,params}),signal:AbortSignal.timeout(60000)});
 const body=await r.json();assert.equal(r.status,200);assert.equal(body.jsonrpc,'2.0');assert.equal(body.id,id);
 return {result:body.result,elapsed:performance.now()-start};
}
async function call(name,args){const r=await rpc('tools/call',{name,arguments:args});assert.ok(!r.result.isError,JSON.stringify(r.result));return {data:JSON.parse(r.result.content[0].text),elapsed:r.elapsed};}
async function check(name,fn){try{await fn();checks.push({name,pass:true});}catch(e){checks.push({name,pass:false,error:String(e.message)});}}
(async()=>{
 const cold=await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'vicore-blackbox',version:'1.0.0'}});
 assert.equal(cold.result.protocolVersion,'2025-11-25');
 const notification=await fetch(url,{method:'POST',headers:{'content-type':'application/json','accept':'application/json, text/event-stream','mcp-protocol-version':'2025-11-25'},body:JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'}),signal:AbortSignal.timeout(60000)});assert.equal(notification.status,202);
 await check('seven read-only tools',async()=>{const r=await rpc('tools/list');assert.equal(r.result.tools.length,7);assert.ok(r.result.tools.every(t=>t.annotations.readOnlyHint));});
 await check('catalog 49',async()=>{const r=await call('vicore_catalog',{limit:49});assert.equal(r.data.projects.length,49);assert.equal(new Set(r.data.projects.map(p=>p.repo.toLowerCase())).size,49);});
 await check('exact project',async()=>{assert.equal((await call('vicore_project',{repo:'TinyKk'})).data.repo,'TinyKk');});
 await check('all six recipes',async()=>{for(const profile of ['esp32','llm','speech','fpga','signal','software']){const r=await call('vicore_plan',{profile,goal:'synthetic test'});assert.ok(r.data.candidates.length>0);assert.ok(r.data.gates.length>0);assert.match(r.data.scope,/proposal/);}});
 await check('frozen ABI',async()=>{assert.deepEqual((await call('vicore_contract',{})).data.tinykk.feature_abi.sizes,[26,174,8,23363]);});
 await check('packed weight arithmetic',async()=>{for(const [parameters,bits,expected] of [[11,1.6,3],[128,4,64],[33,8,33],[9,16,18],[17,32,68]]){const {data}=await call('vicore_estimate',{parameters,bits});assert.equal(data.weight_bytes_lower_bound,expected);assert.equal(data.hardware_verified,false);}});
 await check('raw unicode preserved',async()=>{for(const text of ['Tôi học tiếng Việt.','Ho\u0300a 🚀','AI\n  Việt Nam','']){const {data}=await call('vicore_convert',{text,source:'cqn'});assert.equal(data.raw,text);assert.equal(data.lossless,false);}});
 await check('ambiguity preserved',async()=>{const {data}=await call('vicore_inspect',{word:'es',source:'cvss'});assert.equal(data.candidates.length,2);});
 await check('invalid args refused',async()=>{for(const [name,args] of [['vicore_catalog',{path:'/etc/passwd'}],['vicore_plan',{profile:'bad',goal:'x'}],['vicore_estimate',{parameters:-1,bits:4}]]){const r=await rpc('tools/call',{name,arguments:args});assert.equal(r.result.isError,true);}});
 await check('origin guard',async()=>{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json',origin:'https://evil.example'},body:'{}',signal:AbortSignal.timeout(10000)});assert.equal(r.status,403);});
 // Sequential warm latency; five untimed warmups.
 for(let i=0;i<5;i++)await call('vicore_estimate',{parameters:10000,bits:4});
 for(let i=0;i<n;i++){const r=await call('vicore_estimate',{parameters:10000+i,bits:4});assert.equal(r.data.weight_bytes_lower_bound,Math.ceil((10000+i)/2));times.push(r.elapsed);}
 times.sort((a,b)=>a-b);const pct=p=>times[Math.ceil(p*times.length)-1];
 const report={schema:'vicore.blackbox/1',url,date:new Date().toISOString(),node:process.version,server:cold.result.serverInfo,initialize_ms:cold.elapsed,checks,samples:n,latency_ms:{min:times[0],p50:pct(.5),p95:pct(.95),max:times.at(-1)},scope:'external client functional and HTTP latency; not independent peer review, model quality or hardware certification'};
 fs.writeFileSync('benchmark-result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));if(checks.some(x=>!x.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
