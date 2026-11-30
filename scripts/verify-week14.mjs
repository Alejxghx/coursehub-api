import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { writeFileSync, readFileSync } from 'node:fs';
import { openWeek13App } from '../test/week13.database.mjs';
import { configureOpenApi } from '../dist/config/openapi.config.js';
const context = await openWeek13App({ configure: configureOpenApi });
try {
 const document = configureOpenApi(context.app);
 assert.ok(document.paths['/v1/courses']);
 assert.ok(document.paths['/v1/courses'].post.security);
 writeFileSync(new URL('../output/semana-14-openapi.json', import.meta.url), JSON.stringify(document,null,2));
 await context.app.listen(0,'127.0.0.1');
 const base = await context.app.getUrl();
 const password = randomBytes(24).toString('base64url');
 let token;
 async function call(method,path,body,status,auth=false) {
  const response = await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data = await response.json();assert.equal(response.status,status);
  console.log(method+' '+path+' -> '+status+' OK');return data;
 }
 console.log('Contrato OpenAPI: /v1/courses y seguridad Bearer OK');
 const email='week14@example.com';
 const user=await call('POST','/v1/auth/register',{email,password},201);
 token=(await call('POST','/v1/auth/login',{email,password},200)).accessToken;
 await call('GET','/v1/auth/me',undefined,200,true);
 const list=await call('GET','/v1/courses',undefined,200);
 assert.deepEqual(list.items,[]);
 await call('POST','/v1/courses',{title:'Contrato v1',level:'beginner'},401);
 await call('POST','/v1/courses',{title:'Contrato v1',level:'beginner'},403,true);
 await context.users.update(user.id,{role:'teacher'});
 const course=await call('POST','/v1/courses',{title:'Contrato v1',level:'beginner'},201,true);
 await call('PATCH','/v1/courses/'+course.id,{title:'Contrato actualizado'},200,true);
 await call('POST','/v1/courses',{title:'Invalido',level:'experto'},400,true);
 await call('GET','/v1/courses/999999',undefined,404);
 const legacy=await call('GET','/courses/'+course.id,undefined,200);
 assert.equal(legacy.title,'Contrato actualizado');
 const collection=JSON.parse(readFileSync(new URL('../postman/semana-14.postman_collection.json', import.meta.url),'utf8'));
 const variables={email:'collection14@example.com',password:randomBytes(24).toString('base64url')};
 for(const item of collection.item) {
  const req=item.request;
  const path=req.url.replace('{{baseUrl}}','');
  const body=req.body?JSON.parse(req.body.raw.replaceAll('{{email}}',variables.email).replaceAll('{{password}}',variables.password)):undefined;
  const expected=Number(item.event[0].script.exec[0].match(/Estado (\d+)/)[1]);
  const data=await call(req.method,path,body,expected,!!req.auth);
  if(item.name==='Login')token=data.accessToken;
 }
 console.log('Coleccion ejecutada: 6 solicitudes y 6 estados comprobados.');
 const ui=await fetch(base+'/docs/');assert.equal(ui.status,200);
 console.log('Swagger UI /docs/ -> 200 OK');
 console.log('Flujo de cliente completado. Sin tokens ni contraseñas en la salida.');
} finally {await context.close();}
