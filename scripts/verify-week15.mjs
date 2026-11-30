import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { getDataSourceToken } from '@nestjs/typeorm';
import { openWeek13App } from '../test/week13.database.mjs';
import { createSummaryService } from '../extensions/course-summary.mjs';

const context = await openWeek13App();
const envFile = '.env.week15.docker';
const name = 'coursehub-week15-' + randomBytes(4).toString('hex');
let summary, started = false;
function docker(args) {
  const result = spawnSync('docker', args, { encoding: 'utf8' });
  if (result.status !== 0) throw new Error('Docker no pudo completar ' + args[0]);
  return result.stdout.trim();
}
try {
  const schema = context.app.get(getDataSourceToken()).options.schema;
  const values = {
    NODE_ENV: 'production', PORT: '3000', CORS_ORIGINS: 'http://localhost:3001',
    DATABASE_HOST: 'host.docker.internal', DATABASE_PORT: process.env.TEST_DATABASE_PORT,
    DATABASE_USER: process.env.TEST_DATABASE_USER,
    DATABASE_PASSWORD: process.env.TEST_DATABASE_PASSWORD,
    DATABASE_NAME: process.env.TEST_DATABASE_NAME, DATABASE_SCHEMA: schema,
    JWT_SECRET: randomBytes(48).toString('hex'), JWT_EXPIRES_IN: '15m',
  };
  writeFileSync(envFile, Object.entries(values).map(([k,v]) => k+'='+v).join('\n'), { flag: 'wx' });
  docker(['run', '-d', '--name', name, '-p', '127.0.0.1:3115:3000', '--env-file', envFile, 'coursehub-week15:local']);
  started = true;
  const base = 'http://127.0.0.1:3115';
  let ready = false;
  for (let i=0;i<40;i++) {
    try { if ((await fetch(base+'/v1/courses')).ok) { ready=true;break; } } catch {}
    await new Promise(r=>setTimeout(r,500));
  }
  assert.ok(ready,'El contenedor debe iniciar');
  console.log('Contenedor production: GET /v1/courses -> 200');
  assert.equal((await fetch(base+'/docs/')).status,404);
  console.log('Swagger desactivado en production: /docs/ -> 404');
  const check = JSON.parse(docker(['exec',name,'node','-e',
    "console.log(JSON.stringify({uid:process.getuid(),jest:require('fs').existsSync('node_modules/jest'),dist:require('fs').existsSync('dist/main.js')}))"]));
  assert.notEqual(check.uid,0);assert.equal(check.jest,false);assert.equal(check.dist,true);
  console.log('Imagen: usuario sin root, dist incluido y Jest ausente');
  let token;
  async function call(method,path,body,status,auth=false,url=base) {
    const r=await fetch(url+path,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
    assert.equal(r.status,status);console.log(method+' '+path+' -> '+status+' OK');return r.json();
  }
  const email='week15@example.com', password=randomBytes(24).toString('base64url');
  const user=await call('POST','/v1/auth/register',{email,password},201);
  await context.users.update(user.id,{role:'teacher'});
  token=(await call('POST','/v1/auth/login',{email,password},200)).accessToken;
  const course=await call('POST','/v1/courses',{title:'Produccion semana 15',level:'beginner'},201,true);
  summary=createSummaryService(base);
  await new Promise(r=>summary.listen(0,'127.0.0.1',r));
  const ext='http://127.0.0.1:'+summary.address().port;
  await call('GET','/course-summary/'+course.id,undefined,401,false,ext);
  const good=token;token='invalid';
  await call('GET','/course-summary/'+course.id,undefined,401,true,ext);token=good;
  const result=await call('GET','/course-summary/'+course.id,undefined,200,true,ext);
  assert.deepEqual(result,{id:course.id,title:course.title,level:course.level});
  await call('GET','/course-summary/999999',undefined,404,true,ext);
  await context.users.delete(user.id);
  await call('GET','/course-summary/'+course.id,undefined,401,true,ext);
  console.log('Extension: ausencia de token, token invalido y cuenta eliminada rechazados');
  // Solo lectura local; límite fijo 100 solicitudes y 4 concurrentes.
  const latencies=[];let next=0,errors=0;
  const start=performance.now();
  await Promise.all(Array.from({length:4},async()=>{
    while(next++<100) {
      const t=performance.now();
      try {const r=await fetch(base+'/v1/courses',{signal:AbortSignal.timeout(3000)});await r.arrayBuffer();if(r.status!==200)errors++;}catch{errors++;}
      latencies.push(performance.now()-t);
    }
  }));
  const duration=performance.now()-start;latencies.sort((a,b)=>a-b);
  const metrics={environment:'Docker local, Node 24, PostgreSQL 17 host',route:'/v1/courses',requests:100,concurrency:4,errors,durationMs:+duration.toFixed(2),p50Ms:+latencies[49].toFixed(2),p95Ms:+latencies[94].toFixed(2),maxMs:+latencies.at(-1).toFixed(2),requestsPerSecond:+(100000/duration).toFixed(2)};
  console.log('CARGA BASICA LOCAL\n'+JSON.stringify(metrics,null,2));
  writeFileSync('output/semana-15-metricas.json',JSON.stringify(metrics,null,2));
  assert.equal(errors,0);
  console.log('Medicion acotada: no certifica escalabilidad ni capacidad de produccion.');
} finally {
  if(summary)await new Promise(r=>summary.close(r));
  if(started)docker(['rm','-f',name]);
  try{unlinkSync(envFile);}catch(e){if(e.code!=='ENOENT')throw e;}
  await context.close();
}
