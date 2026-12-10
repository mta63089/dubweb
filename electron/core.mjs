import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createReadStream } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, readdir, realpath, stat, lstat, readlink } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { StringDecoder } from 'node:string_decoder';

export const defaults = { framework:'Next.js (App Router)', language:'TypeScript', styling:'Tailwind CSS v4 + shadcn/ui', database:'None', auth:'None', hosting:'Cloudflare Workers', cms:'None', manager:'pnpm', brief:'', repairLimit:2, tokenLimit:100000, review:true };
export const activeStatuses = ['building','checking','repairing','reviewing'];
export const newTask = (title, description) => ({id:randomUUID(),title,description,status:'queued',createdAt:new Date().toISOString(),attempts:0,checks:[],report:'',feedback:'',checkpoint:'',tokens:0});
export function normalizeProfile(input={}) {
  const result={...defaults};
  for(const key of ['framework','language','styling','database','auth','hosting','cms','brief']) if(typeof input[key]==='string') result[key]=input[key].slice(0,key==='brief'?20000:150);
  if(['pnpm','npm','yarn','bun'].includes(input.manager)) result.manager=input.manager;
  for(const [key,max] of [['repairLimit',5],['tokenLimit',10000000]]) if(Number.isSafeInteger(input[key])&&input[key]>=0&&input[key]<=max) result[key]=input[key];
  if(typeof input.review==='boolean') result.review=input.review;
  return result;
}
export async function atomicJSON(file,value){await mkdir(path.dirname(file),{recursive:true}); const temp=`${file}.${randomUUID()}.tmp`; await writeFile(temp,JSON.stringify(value,null,2)+'\n',{mode:0o600});await rename(temp,file);}
export async function loadState(file){try{const state=JSON.parse(await readFile(file,'utf8')); if(!Array.isArray(state.projects)) throw Error('Invalid state'); for(const p of state.projects){p.profile=normalizeProfile(p.profile);p.tasks??=[];p.articles??=[];p.logs??=[];p.tokens??=0;for(const t of p.tasks)if(activeStatuses.includes(t.status))t.status='interrupted';} return state;}catch(e){if(e.code==='ENOENT')return {projects:[],selected:null};throw e;}}
export async function validateRoot(dir){const root=await realpath(dir); const s=await stat(root);if(!s.isDirectory()||root===path.parse(root).root||root===await realpath(os.homedir()))throw Error('Choose a dedicated project folder, not your home or filesystem root.');return root;}
export function localURL(value){const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||url.username||url.password)throw Error('Preview must be a loopback HTTP(S) URL.');return url;}
export function parseUsage(event){const u=event?.type==='turn.completed'?event.usage:null;return u?Math.max(0,Number(u.input_tokens)||0)+Math.max(0,Number(u.output_tokens)||0):0;}
export function packageCommand(manager,script){if(!['pnpm','npm','yarn','bun'].includes(manager))throw Error('Unknown package manager');if(!/^[a-zA-Z0-9][a-zA-Z0-9:_-]*$/.test(script))throw Error('Invalid script');return [manager,['run',script]];}
export async function manifest(root){try{return JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
export function validationScripts(pkg){return ['typecheck','lint','test:ci','test','build','test:e2e'].filter(x=>typeof pkg?.scripts?.[x]==='string'&&!(x==='test'&&pkg.scripts['test:ci']));}
export function command(bin,args,options={}){
  let child, killed=false, settled=false, force;const detached=process.platform!=='win32';let timer;let output='',err='',pending='';const decoder=new StringDecoder('utf8');
  const promise=new Promise(resolve=>{try{child=spawn(bin,args,{cwd:options.cwd,env:{...process.env,CI:'1',...options.env},shell:false,detached,stdio:['ignore','pipe','pipe']});}catch(e){resolve({code:1,output:'',error:String(e)});return;}
    const line=(chunk,stderr=false)=>{const value=chunk.toString();if(stderr){err=(err+value).slice(-60000);options.onLine?.(value.trimEnd());return;}output=(output+value).slice(-180000);pending+=decoder.write(chunk);const lines=pending.split(/\r?\n/);pending=lines.pop()??'';for(const l of lines)options.onLine?.(l);};
    child.stdout.on('data',c=>line(c));child.stderr.on('data',c=>line(c,true));let done=false;const finish=(code,error)=>{if(done)return;done=true;settled=true;clearTimeout(timer);clearTimeout(force);pending+=decoder.end();if(pending)options.onLine?.(pending);resolve({code:code??1,output,error:error||err,cancelled:killed});};child.on('error',e=>finish(1,e.message));child.on('close',code=>finish(code));
    if(options.timeout)timer=setTimeout(()=>stop(),options.timeout);
  });
  function stop(){if(!child||settled||child.exitCode!==null||killed)return;killed=true;const signal=s=>{try{if(detached&&child.pid)process.kill(-child.pid,s);else child.kill(s);}catch{/* Process may already have exited. */}};signal('SIGTERM');force=setTimeout(()=>signal('SIGKILL'),2500);force.unref();}
  return {promise,stop};
}
export async function inspect(root){const pkg=await manifest(root);const git=await command('git',['status','--short','--untracked-files=normal'],{cwd:root}).promise;const list=await gitBytes(root,['ls-files','-z','-c','-o','--exclude-standard']).catch(()=>null);const files=list?[...new Set(list.toString('utf8').split('\0').filter(Boolean))].filter(f=>!/(^|\/)(\.env[^/]*|node_modules|\.git)(\/|$)/.test(f)).slice(0,1500):[];return {name:pkg?.name??path.basename(root),scripts:Object.keys(pkg?.scripts??{}),git:git.code===0?git.output.trim():'Not a Git working tree',files,packageManager:pkg?.packageManager??''};}
const execGit=promisify(execFile);
async function gitBytes(root,args){const result=await execGit('git',args,{cwd:root,encoding:'buffer',maxBuffer:64*1024*1024,timeout:30000});return result.stdout;}
export async function checkpoint(root){
  const headResult=await command('git',['rev-parse','HEAD'],{cwd:root}).promise;
  const head=headResult.code===0?headResult.output.trim():'unborn';
  const hash=createHash('sha256');
  const frame=value=>{const b=Buffer.isBuffer(value)?value:Buffer.from(value);hash.update(String(b.length)).update(':').update(b);};
  frame(head);
  for(const args of [['diff','--binary','--no-ext-diff','--no-textconv','--'],['diff','--cached','--binary','--no-ext-diff','--no-textconv','--']])frame(await gitBytes(root,args));
  const status=await gitBytes(root,['status','--porcelain=v1','-z','--untracked-files=all']);frame(status);
  const untracked=await gitBytes(root,['ls-files','--others','--exclude-standard','-z']);
  for(const file of untracked.toString('utf8').split('\0').filter(Boolean).sort()){
    const target=path.join(root,file);const meta=await lstat(target);frame(file);frame(String(meta.mode));
    if(meta.isSymbolicLink())frame(await readlink(target));else if(meta.isFile()){const content=createHash('sha256');for await(const chunk of createReadStream(target))content.update(chunk);frame(content.digest());}else throw Error(`Unsupported untracked entry: ${file}`);
  }
  return {head,digest:hash.digest('hex'),status:status.toString('utf8').replaceAll('\0','\n').trim()};
}
export function buildPrompt(project,task,phase,context=''){
  const profile=project.profile;
  return `You are the developer for a website in the current working directory.\nProject: ${project.name}\nStack preferences: ${JSON.stringify(profile)}\nTask: ${task.title}\n${task.description}\nOperator feedback: ${task.feedback||'None'}\nPhase: ${phase}\n${context}\nRespect existing repository architecture when importing. Do not touch files outside this project, read secrets unnecessarily, deploy, push, commit, or change global configuration. Never disable tests, lint rules, security checks or type safety just to pass. Prefer small coherent changes, accessibility, responsive layouts, real working functionality, and tests. For new projects create the actual application with scripts and README; include build and meaningful tests. Do not invent execution results. ${phase==='review'?'Read only; assess task correctness, security, accessibility, regressions and missing tests. End with exactly one verdict line: VERDICT: PASS or VERDICT: FAIL. Explain findings.':'Make the required changes and summarize what changed and remaining limitations.'}`;
}
export async function exportArticles(root,articles){if(await validateRoot(root)!==root)throw Error('Project path changed');const dir=path.join(root,'content');await mkdir(dir,{recursive:true});if(await realpath(dir)!==dir)throw Error('Refusing a symlinked content directory');const file=path.join(dir,'dub-web.json');try{if((await lstat(file)).isSymbolicLink())throw Error('Refusing a symlinked export file');}catch(e){if(e.code!=='ENOENT')throw e;}await atomicJSON(file,{schemaVersion:1,entries:articles.filter(a=>a.status==='published').map(({id,title,slug,body,updatedAt})=>({id,title,slug,body,updatedAt}))});return file;}
export async function isEmpty(root){return (await readdir(root)).every(x=>x==='.git');}
