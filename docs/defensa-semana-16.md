# Demostración y defensa técnica

## Guion de seis minutos

1. Problema y actores, 40 segundos. CourseHub organiza cursos, estudiantes y
   matrículas. student consulta; teacher crea y modifica sus cursos; admin puede
   administrar los cursos. Las rutas históricas describen etapas anteriores.
2. Arquitectura, 60 segundos. Mostrar PATCH /v1/courses/:id y recorrer controlador,
   UpdateCourseUseCase, CourseRepository y TypeOrmCourseRepository. Explicar la
   propiedad antes del guardado y la traducción de errores en el filtro HTTP.
3. Seguridad, 60 segundos. Ejecutar verify:week16: sin JWT 401, student 403,
   docente ajeno 403 y propietario 200. Mostrar que el título actualizado se
   conserva al leerlo y que no se registra el token.
4. Calidad y mejora final, 80 segundos. Mostrar una prueba unitaria de propiedad,
   las respuestas HTTP comparadas con OpenAPI y quality.yml. Explicar el antes
   sin esquema 201 y el después con tipos y campos obligatorios.
5. Contrato y operación, 60 segundos. Abrir el contrato generado y la guía.
   Mostrar Dockerfile, npm ci y nombres de variables externas. Swagger se
   publica solo fuera de producción. El esquema de producción se prepara antes.
6. Extensión y límites, 60 segundos. Mostrar el microservicio de resumen con
   JWT, su contrato y las evidencias históricas de semana 15. Explicar que la
   carga corta no certifica escalabilidad y proponer el digest y observabilidad.

## Preguntas de defensa

¿Por qué la propiedad se verifica en el caso de uso?
Es una regla del negocio, independiente de cómo llega la solicitud. Se prueba
con un repositorio simulado; el controlador se limita a recibir y delegar.

¿Qué diferencia hay entre 401 y 403?
401 indica que falta una identidad válida. 403 indica que la identidad existe,
pero no tiene el rol o la propiedad necesarios para la operación solicitada.

¿Qué prueba detectaría una regresión importante?
El caso de docente ajeno debe rechazar y no guardar. La prueba HTTP comprueba
que esa regla también funciona con JWT, guards, controlador y PostgreSQL.
La nueva comprobación detecta respuestas sin esquema o incompatibles con él.

¿Cómo inicia otra persona sin recibir secretos?
Instala desde el lockfile, prepara su base y declara sus propias variables
locales. La imagen recibe configuración externa; no se comparte ningún .env real.

¿Cuál es un límite conocido?
El microservicio consulta la API por cada resumen. Tiene timeout, pero falta
una política de circuito y métricas antes de exponerlo fuera del entorno local.

## Preparación y contingencia

Antes de defender: comprobar PostgreSQL local, instalar dependencias, ejecutar
verify:week16 y quality. Usar únicamente las identidades ficticias del verificador.
Las salidas guardadas y capturas explican el último resultado comprobado si
falla el entorno; no reemplazan ni se presentan como una ejecución en vivo.
No afirmar que hubo defensa ante el docente: este archivo es el guion preparado.
