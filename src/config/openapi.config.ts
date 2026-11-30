import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureOpenApi(app: INestApplication) {
  // La interfaz se publica únicamente en desarrollo y pruebas.
  if (app.get(ConfigService).get<string>('NODE_ENV') === 'production') return;
  const config = new DocumentBuilder()
    .setTitle('CourseHub API')
    .setDescription('Cursos con JWT y roles. v1 conserva el contrato paginado. Las rutas sin versión son alias de compatibilidad.')
    .setVersion('1.0').addBearerAuth().build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
  return document;
}
