# EC3 F2 A11 - Preguntas de cierre

> Borrador. La actividad pide respuestas con tus propias palabras: léelas, compáralas con el código y reescríbelas antes de entregar. Quita esta nota al terminar.

1. **¿Qué parte de la aplicación se reemplaza con dobles en `api.test.ts` y qué parte sigue siendo real?**
   Se reemplazan `auth.service` y `task.service`, así que tampoco se usan los repositorios, Mongoose ni Atlas. Siguen siendo reales `app`, las rutas, los controladores, los middlewares (autenticación, roles, validación, seguridad, límite y errores), la documentación y `token.service`, que crea y verifica JWT de verdad.

2. **¿Por qué una suite aprobada no demuestra que MongoDB Atlas esté configurado correctamente?**
   Porque las pruebas nunca se conectan a una base de datos. Una URI equivocada, una contraseña vencida o una IP no autorizada no harían fallar ninguna. Hay que probar la API real contra el clúster.

3. **¿Qué diferencia existe entre OpenAPI y Swagger UI?**
   OpenAPI es la especificación: el formato y el documento que describen rutas, datos, seguridad y respuestas. Swagger UI es una herramienta web que lee ese documento, lo muestra y permite enviar solicitudes.

4. **¿Por qué `GET /api/auth/me` obtiene el id desde el token y no desde `params` o `body`?**
   Porque el token está firmado y la API verifica que no fue alterado. Lo que llega en `params` o `body` lo decide quien envía la solicitud, y podría pedir la identidad de otra persona.

5. **¿Por qué `authRateLimiter` ya no se monta en todo `authRouter`?**
   Porque el límite busca frenar intentos con credenciales. `/me` no lo es y el cliente la consulta al cargar la sesión; si compartiera el conteo, un uso normal podría dar 429 o dejar sin intentos de login.

6. **¿Qué diferencia hay entre un error 401 y uno 403 en el cliente?**
   Con 401 no hay una identidad válida: el cliente borra la sesión y pide iniciar sesión otra vez. Con 403 la identidad es válida pero el rol no alcanza: se conserva la sesión y solo se muestra el mensaje.

7. **¿Por qué Postman puede funcionar aunque el navegador informe CORS?**
   Porque CORS lo aplica el navegador para decidir si una página puede leer la respuesta de otro origen. Postman no es una página web y no aplica esa regla.

8. **¿Qué riesgo conserva `sessionStorage` y por qué se usa solo como solución didáctica?**
   Cualquier script que se ejecute en la página puede leer el token, así que un ataque XSS podría robarlo, y seguiría sirviendo hasta vencer. Se usa porque el proyecto todavía no tiene cookies `HttpOnly` ni tokens de renovación, y permite observar el flujo Bearer.

9. **¿Qué contrato comparten `openapi.ts`, `types.ts` y las respuestas reales?**
   Las mismas formas de usuario, tarea, login, listado con `meta` y error con `code`, `message`, `details` y `requestId`; las fechas viajan como texto. Ninguna herramienta los sincroniza sola: si cambia una respuesta hay que actualizar los tres.

10. **¿Qué prueba agregarías primero antes de desplegar la actividad 12 y por qué?**
    Una de `getAuthenticatedUser` con el repositorio simulado, que verifique que nunca sale `passwordHash` y que una cuenta eliminada responde 401. Las seis pruebas actuales reemplazan ese servicio, por lo que esa regla solo se comprobó contra la API real.
