import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { openWeek13App } from '../test/week13.database.mjs';
import { configureOpenApi } from '../dist/config/openapi.config.js';

let document;
const context = await openWeek13App({ configure: app => { document = configureOpenApi(app); } });
function validate(value, schema) {
  if (schema.$ref) return validate(value, document.components.schemas[schema.$ref.split('/').at(-1)]);
  if (value === null && schema.nullable) return;
  if (schema.oneOf) {
    assert.ok(schema.oneOf.some(option => {
      try { validate(value, option); return true; } catch { return false; }
    })); return;
  }
  if (schema.type === 'integer') assert.ok(Number.isInteger(value));
  else if (schema.type === 'array') {
    assert.ok(Array.isArray(value));value.forEach(item => validate(item, schema.items));
  } else if (schema.type === 'object' || schema.properties) {
    assert.ok(value && typeof value === 'object' && !Array.isArray(value));
    for (const key of schema.required ?? []) assert.ok(Object.hasOwn(value,key), 'Falta '+key);
    for (const [key, spec] of Object.entries(schema.properties ?? {}))
      if (Object.hasOwn(value,key)) validate(value[key],spec);
  } else if (schema.type) assert.equal(typeof value,schema.type);
  if (schema.enum) assert.ok(schema.enum.includes(value));
}
try {
  const previous = JSON.parse(readFileSync('output/semana-14-openapi.json','utf8'));
  assert.equal(previous.paths['/v1/courses'].post.responses['201'].content,undefined);
  console.log('ANTES: respuesta 201 sin esquema de contenido en el contrato retenido.');
  const paths=document.paths, schemas=document.components.schemas;
  assert.ok(schemas.CoursePageDto.required.includes('items'));
  assert.ok(schemas.ApiErrorDto.required.includes('requestId'));
  const params=paths['/v1/courses'].get.parameters;
  for(const key of ['level','page','limit','sortBy','order']) assert.ok(params.some(x=>x.name===key));
  assert.equal(params.find(x=>x.name==='limit').schema.maximum,50);
  console.log('DESPUES: curso, paginacion, errores y cinco parametros de consulta documentados.');
  await context.app.listen(0,'127.0.0.1');const base=await context.app.getUrl();
  async function call(method,path,body,status,token,contractPath=path) {
    const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
    assert.equal(r.status,status);const data=await r.json();
    const spec=paths[contractPath]?.[method.toLowerCase()]?.responses[status]?.content?.['application/json']?.schema;
    if(contractPath.startsWith('/v1/courses')) {
      assert.ok(spec,'Toda respuesta probada debe tener esquema');validate(data,spec);
    }
    console.log(method+' '+path+' -> '+status+' OK'+(spec?' y esquema OpenAPI coincide':''));return data;
  }
  const tokens={};
  for(const [name,role] of [['owner','teacher'],['other','teacher'],['student','student']]) {
    const email=name+'16@example.com',password=randomBytes(24).toString('base64url');
    const u=await call('POST','/v1/auth/register',{email,password},201);
    await context.users.update(u.id,{role});
    tokens[name]=(await call('POST','/v1/auth/login',{email,password},200)).accessToken;
  }
  const course=await call('POST','/v1/courses',{title:'Defensa semana 16',level:'beginner'},201,tokens.owner);
  await call('GET','/v1/courses?page=1&limit=1',undefined,200,undefined,'/v1/courses');
  await call('GET','/v1/courses?limit=51',undefined,400,undefined,'/v1/courses');
  const id='/v1/courses/'+course.id,route='/v1/courses/{id}';
  await call('PATCH',id,{title:'Sin token'},401,undefined,route);
  await call('PATCH',id,{title:'Estudiante'},403,tokens.student,route);
  await call('PATCH',id,{title:'Ajeno'},403,tokens.other,route);
  await call('PATCH',id,{title:'Defensa corregida'},200,tokens.owner,route);
  const saved=await call('GET',id,undefined,200,undefined,route);
  assert.equal(saved.title,'Defensa corregida');
  await call('GET','/v1/courses/999999',undefined,404,undefined,route);
  await call('GET','/v1/courses/no-numero',undefined,400,undefined,route);
  writeFileSync('output/semana-16-openapi.json',JSON.stringify(document,null,2));
  console.log('REVISION FINAL APROBADA: contrato corregido y 10 respuestas de cursos verificadas.');
  console.log('Sin tokens ni contrasenas en el registro. Esquema de pruebas aislado.');
} finally { await context.close(); }
