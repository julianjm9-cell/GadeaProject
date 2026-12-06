const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtemp,mkdir,writeFile,readFile,rm}=require('node:fs/promises');
const {join}=require('node:path');
const {tmpdir}=require('node:os');

test('una comprobación atascada termina con sus descendientes y permite ejecutar la siguiente', {timeout:15000}, async t=>{
 const {runCommand}=await import('../scripts/educame-dashboard/run-command.mjs');
 const directory=await mkdtemp(join(tmpdir(),'educame-command-'));
 t.after(()=>rm(directory,{recursive:true,force:true,maxRetries:5}));
 const pidPath=join(directory,'child.pid');
 const script=`const child=require('node:child_process').spawn(process.execPath,['-e',"process.on('SIGTERM',()=>{});setInterval(()=>{},1000)"],{stdio:'inherit'});require('node:fs').writeFileSync(${JSON.stringify(pidPath)},String(child.pid));console.log('avance conservado');setInterval(()=>{},1000);`;
 await assert.rejects(runCommand(process.execPath,['-e',script],{timeout:1500}),error=>{
  assert.equal(error.code,'ETIMEDOUT');assert.equal(error.killed,true);assert.match(error.stdout,/avance conservado/);return true;
 });
 const pid=Number(await readFile(pidPath,'utf8'));
 async function alive(){
  try{process.kill(pid,0);}catch(error){if(error.code==='ESRCH')return false;throw error;}
  if(process.platform==='linux')try{return !/\) Z /.test(await readFile(`/proc/${pid}/stat`,'utf8'));}catch(error){if(['ENOENT','ESRCH'].includes(error.code))return false;throw error;}
  return true;
 }
 for(let i=0;i<30&&await alive();i++)await new Promise(resolve=>setTimeout(resolve,100));
 assert.equal(await alive(),false,'no queda un hijo bloqueando la cola');
 const normal=await runCommand(process.execPath,['-e',"process.stdin.on('data',data=>process.stdout.write(data))"],{input:'siguiente',timeout:3000});
 assert.equal(normal.stdout,'siguiente');
 await assert.rejects(runCommand(process.execPath,['-e',"console.error('fallo real');process.exit(2)"]),error=>error.code===2&&/fallo real/.test(error.stderr));
});

test('la entrega acepta CRLF, conserva el rechazo de espacios sobrantes y registra avances', {timeout:30000}, async t=>{
 const {runCommand}=await import('../scripts/educame-dashboard/run-command.mjs');
 const {createImplementation}=await import('../scripts/educame-dashboard/implementation.mjs');
 const directory=await mkdtemp(join(tmpdir(),'educame-format-')),root=join(directory,'repo');
 t.after(()=>rm(directory,{recursive:true,force:true,maxRetries:5}));
 await mkdir(join(root,'scripts/educame-dashboard'),{recursive:true});await mkdir(join(root,'tests'));
 await writeFile(join(root,'scripts/educame-dashboard/demo.js'),'const original = true;\n');
 await writeFile(join(root,'tests/check.test.cjs'),"require('node:test')('ensayo',()=>{});\n");
 const git=(...args)=>runCommand('git',args,{cwd:root});
 await git('init','-b','main');await git('config','user.email','ensayo@example.invalid');await git('config','user.name','Ensayo');
 await git('config','core.autocrlf','false');await git('add','.');await git('-c','commit.gpgsign=false','commit','-m','Base');
 let trailing=false;const stages=[];
 const draft={resumen:'Entrega ficticia',entrega:'Cambios ficticios',comprobaciones:[],pendientes:[]};
 const implementation=createImplementation(root,join(directory,'jobs'),{implement:async(task,cwd)=>{
  if(task.agente!=='revision')await writeFile(join(cwd,'scripts/educame-dashboard/demo.js'),`const cambiado = true;${trailing?' ':''}\r\n`);
  return{draft,checks:[{command:'node --test tests/check.test.cjs',passed:true}]};
 }},{localRemote:true,onProgress:(id,message)=>stages.push({id,message})});
 const base=await implementation.base();
 const task={id:'crlf-ensayo',app:'control',agente:'mantenimiento',encargo:'Ensayo de formato',fingerprint:'ensayo',qualityRequired:true};
 const result=await implementation.execute(task,base);
 assert.equal(result.implementation.verified,true,result.error);
 assert.ok(stages.some(item=>item.message==='Comprobando los cambios (1/1).'));
 assert.ok(stages.some(item=>/Revisando/.test(item.message)));
 trailing=true;const bad=await implementation.execute({...task,id:'espacio-ensayo'},base);
 assert.equal(bad.implementation.verified,undefined);assert.match(bad.error,/formato/);
});
