'use strict';
const fs=require('node:fs'),path=require('node:path');
const {loadCoreBytes,loadRegistryBytes,contract}=require('./index.cjs');
const C=contract(), R=require('../specs/recipes.json');
const root=path.resolve(__dirname,'..');
const max=1024*1024;
async function source(local,repo,revision,file,override){
 const p=override||path.join(root,local,file);
 if(override||fs.existsSync(p)){if(fs.statSync(p).size>max)throw Error('source too large');return fs.readFileSync(p);}
 if(process.env.VICORE_OFFLINE==='1')throw Error('pinned local source missing');
 const url='https://raw.githubusercontent.com/'+repo+'/'+revision+'/'+file;
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('pinned source unavailable: '+r.status);
 let n=0;const chunks=[];for await(const x of r.body){n+=x.length;if(n>max)throw Error('source too large');chunks.push(Buffer.from(x));}return Buffer.concat(chunks);
}
async function createAgent(){
 const [rb,cb]=await Promise.all([
 source('upstream/tinykk',C.tinykk.repo,C.tinykk.revision,C.tinykk.registry,process.env.VICORE_REGISTRY),
 source('upstream/cvnss',C.publication.repo,C.publication.revision,C.converter.path,process.env.CVNSS_CONVERTER)
 ]);
 return makeAgent(loadRegistryBytes(rb),loadCoreBytes(cb));
}
function makeAgent(registry,core){
 const lookup=new Map(registry.projects.map(p=>[p.repo.toLowerCase(),p]));
 const projects=registry.projects;
 const schemas={};
 const str=(maxLength=128)=>({type:'string',maxLength});
 const num=(minimum,maximum)=>({type:'number',minimum,maximum});
 const add=(name,description,properties,required,fn)=>{schemas[name]={def:{name,description,inputSchema:{type:'object',properties,required,additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}},fn};};
 add('vicore_catalog','Discover existing canonical projects before writing code. Registry status is a pinned snapshot, not current certification.',{query:str(),limit:{type:'integer',minimum:1,maximum:49}},[],a=>{
 const q=(a.query||'').toLowerCase();return {version:registry.version,revision:C.tinykk.revision,total:projects.length,projects:projects.filter(p=>JSON.stringify(p).toLowerCase().includes(q)).slice(0,a.limit||20)};
 });
 add('vicore_project','Read one project entry and source URL. No invented API or runtime compatibility.',{repo:str()},['repo'],a=>{const p=lookup.get(a.repo.toLowerCase());if(!p)throw Error('unknown repository');return p;});
 add('vicore_plan','Propose a reuse-first project plan from a named target profile. Candidates are not installed or verified to interoperate.',{profile:{type:'string',enum:Object.keys(R.profiles)},goal:str(512)},['profile','goal'],a=>({goal:a.goal,profile:a.profile,scope:'proposal only; no execution or hardware certification',candidates:R.profiles[a.profile].repos.map(n=>lookup.get(n.toLowerCase())||{repo:n,status:'not in registry; verify manually'}),gates:R.profiles[a.profile].gates,required_report:['pinned revisions and licenses','ABI and resource checks','reused code vs justified new code','actual tests and limitations']}));
 add('vicore_contract','Read the frozen linguistic ABI, source pins, ownership and integration policy.',{},[],()=>contract());
 add('vicore_estimate','Compute ideal packed weight bytes; not total model RAM or device compatibility.',{parameters:{type:'integer',minimum:1,maximum:1000000000000},bits:{type:'number',enum:[1.6,4,8,16,32]},budget_bytes:{type:'integer',minimum:1,maximum:100000000000000}},['parameters','bits'],a=>{const bytes=a.bits===1.6?Math.ceil(a.parameters/5):Math.ceil(a.parameters*a.bits/8);return {weight_bytes_lower_bound:bytes,budget_bytes:a.budget_bytes??null,fits_weights_only:a.budget_bytes===undefined?null:bytes<=a.budget_bytes,excludes:['scale','embedding exceptions','KV cache','activation','stack','firmware'],hardware_verified:false};});
 add('vicore_convert','Convert CQN/CVN/CVSS using exact audited source; preserve raw text and reverse candidates. Input is processed on this server.',{text:str(4096),source:{type:'string',enum:['cqn','cvn','cvss']}},['text','source'],a=>core.convert(a.text,a.source));
 add('vicore_inspect','Inspect reverse candidates for one ASCII code word; never silently claim unique recovery.',{word:str(256),source:{type:'string',enum:['cvn','cvss']}},['word','source'],a=>core.inspect(a.word,a.source));
 function call(name,args={}){
 if(!Object.hasOwn(schemas,name))throw Error('unknown tool');
 const {def,fn}=schemas[name], s=def.inputSchema;
 if(!args||typeof args!=='object'||Array.isArray(args))throw Error('invalid arguments');
 for(const k of s.required)if(!Object.hasOwn(args,k))throw Error('missing '+k);
 for(const [k,v] of Object.entries(args)){if(!Object.hasOwn(s.properties,k))throw Error('unknown argument '+k);const p=s.properties[k];
 if(p.type==='string'&&(typeof v!=='string'||!v.isWellFormed()||v.length> (p.maxLength??4096)))throw Error('invalid '+k);
 if((p.type==='integer'||p.type==='number')&&(!Number.isFinite(v)||(p.type==='integer'&&!Number.isSafeInteger(v))||v<(p.minimum??-Infinity)||v>(p.maximum??Infinity)))throw Error('invalid '+k);
 if(p.enum&&!p.enum.includes(v))throw Error('invalid '+k);}
 return fn(args);
 }
 return {tools:Object.values(schemas).map(x=>x.def),call};
}
module.exports={createAgent,makeAgent};
