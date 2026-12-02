# EC3 F3 A12 - Preguntas de cierre

> Borrador. La actividad pide respuestas con tus propias palabras y con ejemplos de tu despliegue: léelas, compáralas con el código, agrega lo que veas en Render y reescríbelas antes de entregar. Quita esta nota al terminar.

1. **¿Cuál es la diferencia entre build, deploy y release?**
   El build transforma el código (TypeScript y React) en archivos que se pueden ejecutar o servir, como `dist` y `client/dist`. El deploy es ejecutar esa versión en un servidor al que se pueda acceder. El release es una versión identificada (`v1.0.0`) que pasó los criterios de calidad; puede existir sin estar desplegada y se puede desplegar sin ser una versión estable.

2. **¿Por qué `PUBLIC_API_URL` puede ser pública y `JWT_SECRET` no?**
   La URL es la dirección que cualquiera necesita para llamar a la API. El secreto firma los tokens: quien lo conozca puede fabricar un token válido con rol `admin`. Por eso la URL se escribe en la documentación y el secreto solo vive en el panel de Render.

3. **¿Qué riesgo introduce configurar `trust proxy` como `true` sin conocer la topología?**
   Express confiaría en cualquier `X-Forwarded-For`, aunque lo haya escrito el cliente. Alguien podría cambiar su IP en cada solicitud y evadir el límite de intentos de login. Por eso se declara el número de saltos. En local es cero; en mi despliegue de Render configuré primero uno y el límite se repartía entre varios contadores, porque tomaba la IP de un proxy intermedio. Con tres saltos cuenta un solo cliente y una IP falsa no abre un contador nuevo.

4. **¿Por qué ocultar un botón en React no autoriza ni prohíbe una operación?**
   El navegador lo controla quien lo usa, y cualquiera puede construir la solicitud a mano. Un `user` no ve el botón Eliminar, pero si envía `DELETE` con su token la API responde 403 porque `requireRole("admin")` corre en el servidor.

5. **¿Por qué `VITE_API_URL` requiere un nuevo build cuando cambia?**
   Vite sustituye el valor al compilar y lo deja escrito en los archivos estáticos. Cambiar la variable en Render no modifica esos archivos hasta que se vuelva a construir el sitio.

6. **¿Qué comprueba `/health/database` que no comprueba `/health`?**
   `/health` solo demuestra que el proceso responde. `/health/database` hace un ping a MongoDB y responde 503 si no hay conexión. Render lo usa como health check para saber si la API es realmente utilizable. En mi despliegue, el build terminó bien pero la API no arrancó hasta que agregué en Atlas las dos direcciones de salida de Render.

7. **¿Qué cubren las pruebas con servicios simulados y qué debe comprobarse con Atlas?**
   Cubren rutas, validación, tokens, roles y formato de respuestas sin base de datos. Con Atlas hay que comprobar la conexión, el usuario y la lista de acceso, la persistencia y que `passwordHash` no salga en las respuestas reales; esas cosas las verifican la colección de Postman y la prueba de humo.

8. **¿Por qué una respuesta 204 necesita tratamiento especial en el cliente?**
   No tiene cuerpo. Si el cliente intentara convertirlo en JSON fallaría aunque el borrado haya salido bien. `apiRequest` devuelve `undefined` cuando el estado es 204.

9. **¿Cómo confirmarías que la etiqueta `v1.0.0` corresponde al código desplegado?**
   Comparando el commit que Render muestra para el deploy con el commit al que apunta la etiqueta (`git rev-parse v1.0.0^{commit}`), y comprobando que `/health` informe la misma versión. Por ejemplo, el primer deploy que Render mostró fue `c9446e4`, el que quitó una opción no admitida por el plan gratuito.

10. **¿Qué evidencia omitirías o redactarías antes de entregar y por qué?**
    La URI de Atlas, `JWT_SECRET`, las contraseñas, los tokens completos y el panel _Environment_ de Render con valores visibles. Con cualquiera de ellos otra persona podría entrar a la base de datos o hacerse pasar por un usuario.
