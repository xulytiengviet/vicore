#!/usr/bin/env node
'use strict';
const http=require('node:http'), readline=require('node:readline'),crypto=require('node:crypto');
const {createAgent}=require('../src/agent.cjs');
const version=require('../package.json').version;
const PROTOCOLS=['2025-11-25','2025-06-18','2025-03-26'];
const LIMIT=65536;
const err=(id,code,message)=>({jsonrpc:'2.0',id:id??null,error:{code,message}});
function dispatch(agent,m){
 if(!m||Array.isArray(m)||m.jsonrpc!=='2.0'||typeof m.method!=='string')return err(null,-32600,'Invalid request');
 if(!Object.hasOwn(m,'id'))return null;
 const id=m.id;if(!(typeof id==='string'||Number.isSafeInteger(id)))return err(null,-32600,'Invalid id');
 const ok=result=>({jsonrpc:'2.0',id,result});
 switch(m.method){
 case 'initialize':return ok({protocolVersion:PROTOCOLS.includes(m.params?.protocolVersion)?m.params.protocolVersion:PROTOCOLS[0],capabilities:{tools:{listChanged:false}},serverInfo:{name:'vicore',version},instructions:'Discover canonical capabilities before coding. Plans are proposals, not certification. All tools are read-only.'});
 case 'ping':return ok({});
 case 'tools/list':return ok({tools:agent.tools});
 case 'tools/call':
  try{const result=agent.call(m.params?.name,m.params?.arguments??{});return ok({content:[{type:'text',text:JSON.stringify(result)}]});}
  catch(e){return ok({isError:true,content:[{type:'text',text:String(e.message).slice(0,512)}]});}
 default:return err(id,-32601,'Method not found');
 }
}
function parse(agent,line){try{return dispatch(agent,JSON.parse(line));}catch{return err(null,-32700,'Parse error');}}
function authorized(req,token){if(!token)return true;const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+token);return a.length===b.length&&crypto.timingSafeEqual(a,b);}
function serveHttp(agent){
 const host=process.env.VICORE_HOST||'127.0.0.1',port=Number(process.env.PORT||8787),token=process.env.VICORE_TOKEN;
 const allowedHosts=(process.env.VICORE_ALLOWED_HOSTS||'localhost,127.0.0.1,[::1]').split(',').map(x=>x.trim().toLowerCase());
 if(!['127.0.0.1','::1','localhost'].includes(host)&&process.env.VICORE_PUBLIC_READONLY!=='1'&&!token)throw Error('public binding requires VICORE_TOKEN or explicit VICORE_PUBLIC_READONLY=1');
 if(!Number.isInteger(port)||port<0||port>65535)throw Error('invalid port');
 const s=http.createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
  const send=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(obj===undefined?'':JSON.stringify(obj));};
  try{
   const authority=(req.headers.host||'').toLowerCase().replace(/:\d+$/,'');
   if(!allowedHosts.includes(authority))return send(421,{error:'host rejected'});
   if(req.headers.origin&&!(process.env.VICORE_ALLOWED_ORIGINS||'').split(',').includes(req.headers.origin))return send(403,{error:'origin rejected'});
   if(req.url==='/health'&&req.method==='GET')return send(200,{status:'ok',version});
   if(req.url!=='/mcp')return send(404,{error:'not found'});
   if(!authorized(req,token)){res.setHeader('WWW-Authenticate','Bearer');return send(401,{error:'unauthorized'});}
   if(req.method!=='POST'){res.setHeader('Allow','POST');return send(405,{error:'stateless JSON transport; use POST'});}
   if(!(req.headers['content-type']||'').startsWith('application/json'))return send(415,{error:'expected JSON'});
   if(req.headers['mcp-protocol-version']&&!PROTOCOLS.includes(req.headers['mcp-protocol-version']))return send(400,{error:'unsupported protocol version'});
   let n=0,parts=[];for await(const chunk of req){n+=chunk.length;if(n>LIMIT){send(413,{error:'body too large'});return;}parts.push(chunk);}
   const out=parse(agent,Buffer.concat(parts).toString('utf8'));return out===null?send(202):send(200,out);
  }catch{if(!res.headersSent)send(500,{error:'internal server error'});else res.end();}
 });s.maxConnections=64;s.listen(port,host,()=>console.error('ViCore MCP listening on '+host+':'+s.address().port+'/mcp'));
 return s;
}
async function main(){
 const agent=await createAgent();
 if(process.argv.includes('--http'))serveHttp(agent);
 else {const rl=readline.createInterface({input:process.stdin,crlfDelay:Infinity,terminal:false});rl.on('line',line=>{if(Buffer.byteLength(line)>LIMIT){console.log(JSON.stringify(err(null,-32600,'Request too large')));return;}const out=parse(agent,line);if(out!==null)console.log(JSON.stringify(out));});}
}
if(require.main===module)main().catch(e=>{console.error('ViCore: '+e.message);process.exitCode=1;});
module.exports={dispatch,parse,serveHttp};
