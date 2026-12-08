'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events'),readline=require('node:readline');
const {createAgent}=require('../src/agent.cjs'),{dispatch,serveHttp}=require('../mcp/server.cjs');
const msg=(id,method,params)=>({jsonrpc:'2.0',id,method,params});
test('tools, registry, recipes, validation',async()=>{
 const a=await createAgent();assert.equal(a.tools.length,7);
 assert.equal(a.call('vicore_catalog',{limit:49}).projects.length,49);
 assert.equal(a.call('vicore_plan',{profile:'esp32',goal:'offline'}).candidates.length,5);
 assert.ok(a.call('vicore_plan',{profile:'esp32',goal:'offline'}).candidates.every(p=>p.url));
 assert.equal(a.call('vicore_estimate',{parameters:11,bits:1.6}).weight_bytes_lower_bound,3);
 assert.equal(a.call('vicore_inspect',{word:'es',source:'cvss'}).candidates.length,2);
 assert.equal(a.call('vicore_convert',{text:'Tôi',source:'cqn'}).raw,'Tôi');
 assert.throws(()=>a.call('vicore_plan',{profile:'bad',goal:'x'}));assert.throws(()=>a.call('vicore_catalog',{path:'/etc/passwd'}));
 assert.equal(dispatch(a,msg(1,'initialize',{protocolVersion:'2025-11-25'})).result.protocolVersion,'2025-11-25');
 assert.equal(dispatch(a,msg(1,'tools/call',{name:'bad'})).result.isError,true);
});
test('stdio round trip',async()=>{
 const child=spawn(process.execPath,['mcp/server.cjs'],{stdio:['pipe','pipe','inherit']});
 const rl=readline.createInterface({input:child.stdout});
 try{const next=once(rl,'line');child.stdin.write(JSON.stringify(msg(1,'tools/list'))+'\n');const [line]=await next;assert.equal(JSON.parse(line).result.tools.length,7);}
 finally{child.stdin.end();await once(child,'exit');rl.close();}
});
test('HTTP JSON-RPC, origin guard and notification',async()=>{
 const a=await createAgent();process.env.PORT='0';const s=serveHttp(a);await once(s,'listening');
 const u='http://127.0.0.1:'+s.address().port+'/mcp';const post=(body,headers={})=>fetch(u,{method:'POST',headers:{'content-type':'application/json','accept':'application/json, text/event-stream',...headers},body:JSON.stringify(body)});
 try{let r=await post(msg(1,'tools/list'));assert.equal(r.status,200);assert.equal((await r.json()).result.tools.length,7);
 r=await post({jsonrpc:'2.0',method:'notifications/initialized'});assert.equal(r.status,202);
 r=await post(msg(2,'ping'),{origin:'https://evil.example'});assert.equal(r.status,403);
 r=await fetch(u);assert.equal(r.status,405);}
 finally{await new Promise(resolve=>s.close(resolve));}
});
