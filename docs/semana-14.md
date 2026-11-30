# Semana 14 Contrato e integración de API

OpenAPI está en /docs y /docs-json en desarrollo. En producción no se registra.
El versionado URI se configura antes de generar el documento. /v1/courses y
/v1/auth están disponibles; las rutas sin versión se conservan como alias
de compatibilidad. Esta versión no cambia las reglas de roles ni de propiedad.

GET courses devuelve un objeto con items y meta, no un array directo.
POST courses exige teacher o admin; PATCH exige admin o docente propietario.
Los errores relevantes son 400 por entrada inválida, 401 por JWT ausente o
inválido, 403 por permisos insuficientes y 404 por recurso inexistente.

## Repetir la comprobación

Configura la base aislada de semana 13 en .env.week13.test. Ejecuta:

```bash
npm ci
npm run verify:week14
```

El script arranca una instancia local con puerto libre y PostgreSQL aislado,
genera OpenAPI, comprueba rutas v1 y alias y ejecuta la colección. Crea cuentas
ficticias, obtiene tokens por login y maneja los rechazos 401 y 403. Al finalizar
elimina el esquema de prueba. No imprime ni guarda los tokens o contraseñas.

## Usar la colección

Importa postman/semana-14.postman_collection.json. Configura baseUrl, email y
password localmente. El login guarda token en una variable de colección.
No exportes valores reales. La cuenta registrada tiene rol student; el último
caso espera 403 al intentar crear un curso. El verificador también comprueba
una creación 201 y actualización 200 con un docente de práctica.

Fuentes: sesiones 27 y 28 de https://epanchanaf.github.io/nestjs-course/semana-14/
