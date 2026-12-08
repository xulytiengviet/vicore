#!/usr/bin/env node
'use strict';
// Inventory workflow evidence, not a cross-repository runtime certification.
const fs=require('node:fs'),{loadRegistry,contract}=require('../src/index.cjs');
const c=contract(),registry=loadRegistry(process.env.VICORE_REGISTRY||'upstream/tinykk/specs/shared-library.v1.json');
const token=process.env.GITHUB_TOKEN;const base='https://api.github.com/repos/xulytiengviet/';
const headers={'accept':'application/vnd.github+json','x-github-api-version':'2022-11-28','user-agent':'vicore-ecosystem-audit'};
if(token)headers.authorization='Bearer '+token;
async function get(url){const r=await fetch(url,{headers,signal:AbortSignal.timeout(20000),redirect:'error'});if(!r.ok)throw Error('GitHub HTTP '+r.status);return r.json();}
async function audit(p){
 const root=base+encodeURIComponent(p.repo);const row={repo:p.repo,url:p.url};
 try{
  const meta=await get(root);
  const pin=p.repo==='CVNSS4.0'?c.publication.revision:p.repo==='TinyKk'?c.tinykk.revision:null;
  row.target_ref=pin||p.ref||meta.default_branch;row.ref_kind=pin?'pinned_commit':p.ref?'registry_ref':'default_branch';
  const commit=await get(root+'/commits/'+encodeURIComponent(row.target_ref));row.target_sha=commit.sha;
  const a=await get(root+'/actions/runs?per_page=10&head_sha='+encodeURIComponent(row.target_sha));
  row.runs=(a.workflow_runs||[]).filter(w=>w.head_sha===row.target_sha).map(w=>({name:w.name,status:w.status,conclusion:w.conclusion,url:w.html_url,branch:w.head_branch,event:w.event}));
  if(!row.runs.length)row.status='no_exact_commit_run';
  else if(row.runs.some(w=>['failure','startup_failure','timed_out','action_required'].includes(w.conclusion)))row.status='failure_observed';
  else if(row.runs.every(w=>w.status==='completed'&&w.conclusion==='success'))row.status='workflow_success_observed';
  else row.status='incomplete_or_other';
 }catch(e){row.status='unverified';row.error=String(e.message);}
 return row;
}
(async()=>{
 const rows=[];for(let i=0;i<registry.projects.length;i+=4)rows.push(...await Promise.all(registry.projects.slice(i,i+4).map(audit)));
 const summary={};for(const r of rows)summary[r.status]=(summary[r.status]||0)+1;
 const report={schema:'vicore.ecosystem-ci/1',generated_at:new Date().toISOString(),registry_revision:c.tinykk.revision,total:rows.length,summary,scope:'up to 10 Actions runs matching exact target SHA; a successful workflow may be Pages or another non-test workflow. Does not certify interoperability, license, hardware or security.',rows};
 fs.writeFileSync('ecosystem-ci-result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 if(process.env.GITHUB_STEP_SUMMARY){const esc=x=>String(x??'').replace(/[|\r\n]/g,' ');fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'# ViCore ecosystem CI evidence\n\n| Repository | Ref | State | Evidence |\n|---|---|---|---|\n'+rows.map(r=>'| '+esc(r.repo)+' | '+esc(r.target_ref)+' | '+esc(r.status)+' | '+(r.runs||[]).map(w=>'['+esc(w.name)+']('+w.url+')').join(', ')+' |').join('\n')+'\n\n'+report.scope+'\n');}
 if(process.env.STRICT_ECOSYSTEM==='1'&&rows.some(r=>r.status!=='workflow_success_observed'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
