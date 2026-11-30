# Semana 13 Pruebas de integración y automatización

## Sesión 25

Se prueba la aplicación Nest completa con Supertest y PostgreSQL real. No se
simulan repositorios, guards, pipes ni el login. Cada caso arranca una aplicación,
crea un esquema aleatorio vacío en una base dedicada y lo elimina al finalizar.
Así los casos no dependen de identificadores anteriores ni del orden.

La respuesta real de GET /courses es un objeto con items y meta, porque el
proyecto ya usa paginación. Se comprueba ese contrato en lugar del array simple
que aparece como ejemplo en el curso.

Se cubren lectura 200, creación 201, actualización 200, falta de token 401,
rol insuficiente y propiedad 403, DTO y paginación 400, recurso ausente 404
y cambio de rol con un token emitido anteriormente. Tras rechazos también se
comprueba que la base no cambió. Registro y login generan identidades ficticias;
el rol de preparación se asigna con el repositorio dentro del esquema de prueba.
Los tokens y contraseñas generados no se imprimen.

### Preparación local

Requisitos: Node 24, npm y PostgreSQL. Crear una base exclusiva llamada
coursehub_week13_test con un usuario que pueda crear esquemas en ella. Copiar
las variables siguientes a .env.week13.test, que Git ignora, con los valores
locales. No reutilizar la base de desarrollo ni compartir este archivo.

```dotenv
TEST_DATABASE_HOST=localhost
TEST_DATABASE_PORT=5432
TEST_DATABASE_USER=usuario_local_de_pruebas
TEST_DATABASE_PASSWORD=valor_local
TEST_DATABASE_NAME=coursehub_week13_test
```

El helper rechaza nombres que no cumplan coursehub_*_test y no usa
DATABASE_NAME de .env. Genera su propio secreto JWT temporal. synchronize
solo se activa en el esquema aleatorio de esta base de pruebas.

```bash
npm ci
npm run test:week13
npm run test:week13:run
```

## Sesión 26

.github/workflows/quality.yml se activa en push y pull_request. Instala con
npm ci, ejecuta oxlint, las pruebas Jest, compila y ejecuta dos veces los
casos HTTP. PostgreSQL 17 corre como servicio desechable del trabajo. Si
falla un paso, los siguientes no se ejecutan. No usa secretos de producción.

```bash
npm run quality
npm run demo:week13
```

quality ejecuta localmente los mismos controles, tras instalar dependencias.
demo:week13 cambia solo una copia temporal del test: espera 418 donde la API
responde 200. El control HTTP debe fallar con código distinto de cero. La copia
se elimina en finally y después se ejecuta quality sin el fallo. Los archivos
de producción y el test original no se modifican.

.github/workflows/dependency-review.yml revisa dependencias en pull_request y
rechaza cambios con vulnerabilidades altas o críticas. En GitHub, comprobar que
Dependency graph está disponible y, para repositorios privados, que la licencia
permite Dependency review. La revisión se activará en una solicitud de cambio;
la ejecución local no equivale a una ejecución remota de GitHub Actions.

Fuentes del curso:
- https://epanchanaf.github.io/nestjs-course/semana-13/sesion-25
- https://epanchanaf.github.io/nestjs-course/semana-13/sesion-26
