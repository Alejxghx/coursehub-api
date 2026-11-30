# Semana 15 Producción y extensión tecnológica

## Construcción de la API

Requisitos: Docker funcionando, Node 24 para las herramientas locales y PostgreSQL.
La imagen final contiene dist y dependencias de producción. Se ejecuta como node,
con NODE_ENV=production. No contiene .env ni necesita montar el código del host.

```bash
docker build -t coursehub-week15:local .
docker run --rm -p 127.0.0.1:3000:3000 --env-file .env.production.local coursehub-week15:local
```

El archivo local de variables debe indicar DATABASE_HOST, DATABASE_PORT,
DATABASE_USER, DATABASE_PASSWORD, DATABASE_NAME, JWT_SECRET de al menos 32
caracteres y CORS_ORIGINS. PORT puede ser 3000 y JWT_EXPIRES_IN puede ser 15m.
DATABASE_SCHEMA es opcional. En Docker Desktop, host.docker.internal permite
conectar a PostgreSQL del host. El esquema debe existir: producción no activa
synchronize. Aplicar cambios de esquema con respaldo antes de ejecutar la imagen.
No guardar credenciales reales en el Dockerfile ni publicar el archivo de entorno.

La práctica comprobó GET /v1/courses con 200 y /docs/ con 404 en producción.
USER node evita ejecutar como root. Jest no está instalado en la etapa final.
La etiqueta base Node 24 debe mantenerse revisada; npm ci fija la resolución de
dependencias del lockfile, pero una etiqueta base puede cambiar con el tiempo.

## Hipótesis y límites de carga

Hipótesis: la lectura pública /v1/courses responde sin errores en 100 solicitudes
locales con concurrencia 4. Solo se permite localhost, sin servicios públicos.
El verificador usa límite fijo, timeout de 3 segundos y registra los errores.
Es una medición corta sin calentamiento previo; no certifica escalabilidad.

Resultados en Docker local con PostgreSQL 17 del host: 100 solicitudes,
0 errores, 611,14 ms de duración, p50 17,06 ms, p95 28,93 ms y máximo
257,28 ms. Rendimiento observado: 163,63 solicitudes por segundo durante
ese intervalo. No se comparó con otra ruta ni con otros equipos.

## Extensión elegida

Microservicio HTTP separado, de solo lectura, para obtener un resumen de curso.
Contrato: GET /course-summary/:id devuelve id, title y level con estado 200.
Requiere Authorization Bearer. La identidad se consulta en /v1/auth/me de la API,
que valida firma, vencimiento y existencia actual de la cuenta. Después el
servicio consulta el curso existente. No modifica los endpoints REST.

Respuestas: 401 sin token, con token inválido o cuenta eliminada; 404 si el curso
no existe; 502 si la API no está disponible. El servicio escucha solo en 127.0.0.1
y admite únicamente una API local. No registra cabeceras ni tokens.

```bash
# API local iniciada antes de la extensión
npm run start:summary
# COURSEHUB_API_URL por defecto http://127.0.0.1:3000
# SUMMARY_PORT por defecto 3015
```

## Repetir toda la verificación

Configurar .env.week13.test con la base exclusiva de pruebas ya documentada.
Construir la imagen y ejecutar npm run verify:week15. El verificador crea un
esquema aleatorio, lo prepara antes de iniciar el contenedor y entrega las
variables mediante un archivo temporal ignorado por Git. Publica solo el puerto
127.0.0.1:3115. Inicia el microservicio en un puerto libre, prueba sus respuestas,
ejecuta la carga y elimina contenedor, archivo temporal y esquema al finalizar.
No altera datos de desarrollo ni imprime secretos.

Fuentes: sesiones 29 y 30 de https://epanchanaf.github.io/nestjs-course/semana-15/
