import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { openWeek13App } from './week13.database.mjs';

describe('Semana 13 | HTTP real con PostgreSQL aislado', () => {
  let context, api;
  beforeEach(async () => {
    context = await openWeek13App();
    api = request(context.app.getHttpServer());
    assert.equal(await context.courses.count(), 0);
    assert.equal(await context.users.count(), 0);
  });
  afterEach(async () => { await context?.close(); context = undefined; });

  async function identity(role, name = role) {
    const email = name + '@example.com';
    const password = randomBytes(24).toString('base64url');
    const registered = await api.post('/auth/register')
      .send({ email, password }).expect(201);
    // Preparación local del rol; el registro público siempre crea student.
    await context.users.update(registered.body.id, { role });
    const login = await api.post('/auth/login')
      .send({ email, password }).expect(200);
    assert.equal(typeof login.body.accessToken, 'string');
    return { id: registered.body.id, token: login.body.accessToken };
  }
  const auth = (req, actor) => req.set('Authorization', 'Bearer ' + actor.token);
  async function createCourse(actor) {
    return (await auth(api.post('/courses'), actor)
      .send({ title: 'Integracion semana 13', level: 'beginner' }).expect(201)).body;
  }

  it('GET /courses devuelve 200 y una lista vacia independiente', async () => {
    const response = await api.get('/courses').expect(200); // DEMO_STATUS
    assert.deepEqual(response.body, {
      items: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
    });
  });
  it('POST autenticado devuelve 201 y GET confirma persistencia', async () => {
    const teacher = await identity('teacher');
    const course = await createCourse(teacher);
    assert.equal(course.createdByUserId, teacher.id);
    const saved = await api.get('/courses/' + course.id).expect(200);
    assert.equal(saved.body.title, 'Integracion semana 13');
    assert.equal((await context.courses.findOneBy({ id: course.id })).level, 'beginner');
  });
  it('POST sin token devuelve 401 y no guarda datos', async () => {
    await api.post('/courses')
      .send({ title: 'Sin acceso', level: 'beginner' }).expect(401);
    assert.equal(await context.courses.count(), 0);
  });
  it('POST de student devuelve 403 y no guarda datos', async () => {
    const student = await identity('student');
    await auth(api.post('/courses'), student)
      .send({ title: 'Sin permiso', level: 'beginner' }).expect(403);
    assert.equal(await context.courses.count(), 0);
  });
  it('POST con DTO invalido devuelve 400 sin persistir', async () => {
    const teacher = await identity('teacher');
    const response = await auth(api.post('/courses'), teacher)
      .send({ title: 'Nivel invalido', level: 'experto' }).expect(400);
    assert.equal(response.body.statusCode, 400);
    assert.equal(await context.courses.count(), 0);
  });
  it('PATCH del propietario devuelve 200 y persiste el cambio', async () => {
    const teacher = await identity('teacher');
    const course = await createCourse(teacher);
    await auth(api.patch('/courses/' + course.id), teacher)
      .send({ title: 'Titulo actualizado' }).expect(200);
    const saved = await api.get('/courses/' + course.id).expect(200);
    assert.equal(saved.body.title, 'Titulo actualizado');
    assert.equal(saved.body.createdByUserId, teacher.id);
  });
  it('PATCH de docente ajeno devuelve 403 y conserva el titulo', async () => {
    const owner = await identity('teacher', 'owner');
    const other = await identity('teacher', 'other');
    const course = await createCourse(owner);
    await auth(api.patch('/courses/' + course.id), other)
      .send({ title: 'Cambio ajeno' }).expect(403);
    assert.equal((await context.courses.findOneBy({ id: course.id })).title,
      'Integracion semana 13');
  });
  it('GET de curso inexistente devuelve 404 con error uniforme', async () => {
    const response = await api.get('/courses/999999').expect(404);
    assert.equal(response.body.statusCode, 404);
    assert.equal(response.body.path, '/courses/999999');
    assert.equal(Object.hasOwn(response.body, 'stack'), false);
  });
  it('GET con pagina invalida devuelve 400 por el pipe real', async () => {
    const response = await api.get('/courses?page=0').expect(400);
    assert.equal(response.body.statusCode, 400);
  });
  it('un JWT anterior respeta el rol actualizado en PostgreSQL', async () => {
    const teacher = await identity('teacher');
    await context.users.update(teacher.id, { role: 'student' });
    await auth(api.post('/courses'), teacher)
      .send({ title: 'Rol cambiado', level: 'beginner' }).expect(403);
    assert.equal(await context.courses.count(), 0);
  });
});
