# Historial de cambios

## [Unreleased]

### Agregado

- Vista de detalle de tarea en `/tasks/:id` con React Router, que consulta `GET /api/tasks/:id`, muestra carga, resultado, 401 y 404, y ofrece un enlace para volver a la lista.

## [1.0.0] - pendiente de liberación

> Escribe aquí la fecha real cuando se cree la etiqueta `v1.0.0`.

### Agregado

- Cliente React con registro, inicio y cierre de sesión.
- Operaciones de creación, consulta, edición, cambio de estado y eliminación por rol.
- Filtros, búsqueda, ordenamiento y paginación desde la interfaz.
- Configuración reproducible de despliegue mediante `render.yaml`.
- Prueba de humo para verificar una liberación sin revelar credenciales.
- Versión y ambiente en `GET /health`, y URL pública en OpenAPI.

### Conservado

- TypeScript estricto, módulos ECMAScript y resolución NodeNext en el backend.
- Persistencia con Mongoose 8 y MongoDB Atlas.
- Contrato uniforme de respuestas y errores.
- JWT, roles, Helmet, CORS, limitación de solicitudes y OpenAPI.

### Seguridad

- Secretos únicamente mediante variables de entorno.
- Origen CORS específico en producción, validado al iniciar.
- Configuración explícita del proxy de confianza (`TRUST_PROXY_HOPS`).
- La API falla al iniciar si falta `PUBLIC_API_URL` en producción o si una variable es inválida.
