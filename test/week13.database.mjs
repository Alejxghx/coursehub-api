import 'reflect-metadata';
import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { ValidationPipe } from '@nestjs/common';
import { DataSource } from 'typeorm';

// Solo se carga configuración de pruebas; nunca se toma DATABASE_NAME de .env.
if (!process.env.TEST_DATABASE_NAME) {
  try { process.loadEnvFile('.env.week13.test'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
if (!/^coursehub_[a-z0-9_]*_test$/.test(process.env.TEST_DATABASE_NAME ?? '')) {
  throw new Error('TEST_DATABASE_NAME debe ser una base coursehub_*_test separada');
}
for (const key of ['HOST', 'PORT', 'USER', 'PASSWORD', 'NAME']) {
  const value = process.env['TEST_DATABASE_' + key];
  if (value === undefined) throw new Error('Falta TEST_DATABASE_' + key);
  process.env['DATABASE_' + key] = value;
}
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(48).toString('hex');
process.env.JWT_EXPIRES_IN = '15m';
process.env.CORS_ORIGINS = 'http://localhost:3001';

export async function openWeek13App({ configure } = {}) {
  // Importar después de preparar el entorno evita cargar configuración de desarrollo.
  const { AppModule } = await import('../dist/app.module.js');
  const { configureHttp } = await import('../dist/config/http.config.js');
  const { Course } = await import('../dist/courses/entities/course.entity.js');
  const { Student } = await import('../dist/students/entities/student.entity.js');
  const { Enrollment } = await import('../dist/enrollments/entities/enrollment.entity.js');
  const { User } = await import('../dist/users/entities/user.entity.js');
  const options = {
    host: process.env.TEST_DATABASE_HOST,
    port: Number(process.env.TEST_DATABASE_PORT),
    username: process.env.TEST_DATABASE_USER,
    password: process.env.TEST_DATABASE_PASSWORD,
    database: process.env.TEST_DATABASE_NAME,
  };
  const schema = 'week13_' + randomUUID().replaceAll('-', '');
  const client = new Client({ ...options, user: options.username });
  await client.connect();
  let app, source;
  let closed = false;
  async function close() {
    if (closed) return;
    closed = true;
    try {
      if (app) await app.close();
      else if (source?.isInitialized) await source.destroy();
    } finally {
      try { await client.query('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE'); }
      finally { await client.end(); }
    }
  }
  try {
    await client.query('CREATE SCHEMA "' + schema + '"');
    source = await new DataSource({
      ...options, type: 'postgres', schema,
      entities: [Course, Student, Enrollment, User],
      synchronize: true, // Solo el esquema aleatorio de la base de pruebas.
    }).initialize();
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(getDataSourceToken()).useValue(source).compile();
    app = module.createNestApplication({ logger: false });
    configureHttp(app);
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true, forbidNonWhitelisted: true, transform: true,
    }));
    if (configure) await configure(app);
    await app.init();
    return { app, close, courses: source.getRepository(Course),
      users: source.getRepository(User) };
  } catch (error) {
    await close();
    throw error;
  }
}
