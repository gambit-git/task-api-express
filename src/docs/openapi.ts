import { loadAppConfig } from "../config/env.js";
import { MAX_PASSWORD_BYTES, MIN_PASSWORD_CHARACTERS } from "../types/auth.js";
import { TASK_PRIORITIES, TASK_STATUSES } from "../models/task.js";
import { USER_ROLES } from "../models/user.js";
import {
  DEFAULT_TASK_LIMIT,
  DEFAULT_TASK_PAGE,
  MAX_TASK_LIMIT,
  MAX_TASK_PAGE,
  MAX_TASK_SEARCH_LENGTH,
  TASK_SORT_FIELDS,
  TASK_SORT_ORDERS,
} from "../types/task-query.js";

const appConfig = loadAppConfig();

const jsonContent = (schema: string) => ({
  "application/json": {
    schema: { $ref: `#/components/schemas/${schema}` },
  },
});

const jsonResponse = (description: string, schema: string) => ({
  description,
  content: jsonContent(schema),
});

const jsonBody = (schema: string) => ({
  required: true,
  content: jsonContent(schema),
});

const errorRef = (name: string) => ({
  $ref: `#/components/responses/${name}`,
});

const parameterRef = (name: string) => ({
  $ref: `#/components/parameters/${name}`,
});

const protectedByToken = [{ bearerAuth: [] }];

// Respuestas posibles al leer un cuerpo JSON.
const bodyErrors = {
  "400": errorRef("BadRequest"),
  "413": errorRef("PayloadTooLarge"),
  "415": errorRef("UnsupportedMediaType"),
  "422": errorRef("ValidationError"),
};

// Respuestas comunes de una ruta de tarea identificada por id.
const taskByIdErrors = {
  "400": errorRef("BadRequest"),
  "401": errorRef("Unauthorized"),
  "404": errorRef("NotFound"),
  "503": errorRef("DatabaseUnavailable"),
};

export const openApiDocument: Record<string, unknown> = {
  openapi: "3.1.0",
  info: {
    title: "Task API Express",
    version: appConfig.appVersion,
    description:
      "API REST para gestionar tareas con autenticación JWT y autorización " +
      "por roles. Todas las respuestas incluyen el encabezado X-Request-Id. " +
      "Un error inesperado responde 500 INTERNAL_ERROR con el mismo formato " +
      "de error.",
  },
  servers: [
    {
      url: appConfig.publicApiUrl,
      description:
        appConfig.nodeEnv === "production"
          ? "Entorno de producción"
          : "Entorno local",
    },
  ],
  tags: [
    { name: "Health", description: "Comprobación del servicio" },
    { name: "Auth", description: "Registro, acceso e identidad autenticada" },
    { name: "Tasks", description: "CRUD protegido de tareas" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Comprobar que la API responde",
        responses: {
          "200": jsonResponse("Servicio disponible", "Health"),
        },
      },
    },
    "/health/database": {
      get: {
        tags: ["Health"],
        summary: "Comprobar la conexión con MongoDB",
        responses: {
          "200": jsonResponse("Base de datos conectada", "DatabaseHealth"),
          "503": errorRef("DatabaseUnavailable"),
        },
      },
    },
    "/api/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Registrar una cuenta con rol user",
        description: "Sujeto al límite de intentos de autenticación.",
        requestBody: jsonBody("RegisterInput"),
        responses: {
          "201": jsonResponse("Cuenta creada", "UserEnvelope"),
          ...bodyErrors,
          "409": errorRef("Conflict"),
          "429": errorRef("RateLimited"),
          "503": errorRef("DatabaseUnavailable"),
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Iniciar sesión y obtener un access token",
        description: "Sujeto al límite de intentos de autenticación.",
        requestBody: jsonBody("LoginInput"),
        responses: {
          "200": jsonResponse("Credenciales correctas", "LoginEnvelope"),
          ...bodyErrors,
          "401": errorRef("InvalidCredentials"),
          "429": errorRef("RateLimited"),
          "503": errorRef("DatabaseUnavailable"),
        },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Obtener el usuario asociado al token",
        description: "Requiere rol user o admin.",
        security: protectedByToken,
        responses: {
          "200": jsonResponse("Identidad autenticada", "UserEnvelope"),
          "401": errorRef("Unauthorized"),
          "503": errorRef("DatabaseUnavailable"),
        },
      },
    },
    "/api/tasks": {
      get: {
        tags: ["Tasks"],
        summary: "Listar tareas con paginación, filtros y ordenamiento",
        description:
          "Requiere rol user o admin. Un parámetro desconocido, repetido o " +
          "inválido responde 422 QUERY_VALIDATION_ERROR.",
        security: protectedByToken,
        parameters: [
          "Page",
          "Limit",
          "Status",
          "Search",
          "SortBy",
          "Order",
          "CreatedFrom",
          "CreatedTo",
        ].map(parameterRef),
        responses: {
          "200": jsonResponse("Lista paginada", "TaskListResult"),
          "401": errorRef("Unauthorized"),
          "422": errorRef("ValidationError"),
          "503": errorRef("DatabaseUnavailable"),
        },
      },
      post: {
        tags: ["Tasks"],
        summary: "Crear una tarea",
        description: "Requiere rol user o admin.",
        security: protectedByToken,
        requestBody: jsonBody("CreateTaskInput"),
        responses: {
          "201": jsonResponse("Tarea creada", "TaskEnvelope"),
          ...bodyErrors,
          "401": errorRef("Unauthorized"),
          "503": errorRef("DatabaseUnavailable"),
        },
      },
    },
    "/api/tasks/{id}": {
      parameters: [parameterRef("TaskId")],
      get: {
        tags: ["Tasks"],
        summary: "Consultar una tarea",
        description: "Requiere rol user o admin.",
        security: protectedByToken,
        responses: {
          "200": jsonResponse("Tarea encontrada", "TaskEnvelope"),
          ...taskByIdErrors,
        },
      },
      patch: {
        tags: ["Tasks"],
        summary: "Modificar título, estado o prioridad",
        description: "Requiere rol user o admin.",
        security: protectedByToken,
        requestBody: jsonBody("UpdateTaskInput"),
        responses: {
          "200": jsonResponse("Tarea modificada", "TaskEnvelope"),
          ...taskByIdErrors,
          ...bodyErrors,
        },
      },
      delete: {
        tags: ["Tasks"],
        summary: "Eliminar una tarea como administrador",
        description: "Requiere rol admin.",
        security: protectedByToken,
        responses: {
          "204": { description: "Tarea eliminada, sin cuerpo" },
          ...taskByIdErrors,
          "403": errorRef("Forbidden"),
        },
      },
    },
    "/api/tasks/{id}/complete": {
      parameters: [parameterRef("TaskId")],
      patch: {
        tags: ["Tasks"],
        summary: "Marcar una tarea como completada",
        description: "Requiere rol user o admin. No recibe cuerpo.",
        security: protectedByToken,
        responses: {
          "200": jsonResponse("Tarea completada", "TaskEnvelope"),
          ...taskByIdErrors,
        },
      },
    },
    "/api/tasks/{id}/status": {
      parameters: [parameterRef("TaskId")],
      patch: {
        tags: ["Tasks"],
        summary: "Cambiar el estado con un booleano",
        description: "Requiere rol user o admin.",
        security: protectedByToken,
        requestBody: jsonBody("TaskStatusInput"),
        responses: {
          "200": jsonResponse("Estado actualizado", "TaskEnvelope"),
          ...taskByIdErrors,
          ...bodyErrors,
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    parameters: {
      TaskId: {
        name: "id",
        in: "path",
        required: true,
        description: "ObjectId. Un valor con otro formato responde 400.",
        schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$" },
      },
      Page: {
        name: "page",
        in: "query",
        schema: {
          type: "integer",
          minimum: 1,
          maximum: MAX_TASK_PAGE,
          default: DEFAULT_TASK_PAGE,
        },
      },
      Limit: {
        name: "limit",
        in: "query",
        schema: {
          type: "integer",
          minimum: 1,
          maximum: MAX_TASK_LIMIT,
          default: DEFAULT_TASK_LIMIT,
        },
      },
      Status: {
        name: "status",
        in: "query",
        schema: { type: "string", enum: TASK_STATUSES },
      },
      Search: {
        name: "search",
        in: "query",
        description:
          "Coincidencia parcial en title, sin distinguir mayúsculas.",
        schema: {
          type: "string",
          minLength: 1,
          maxLength: MAX_TASK_SEARCH_LENGTH,
        },
      },
      SortBy: {
        name: "sortBy",
        in: "query",
        schema: {
          type: "string",
          enum: TASK_SORT_FIELDS,
          default: "createdAt",
        },
      },
      Order: {
        name: "order",
        in: "query",
        schema: { type: "string", enum: TASK_SORT_ORDERS, default: "asc" },
      },
      CreatedFrom: {
        name: "createdFrom",
        in: "query",
        description: "Fecha ISO 8601; incluye createdAt >= createdFrom.",
        schema: { type: "string", examples: ["2026-11-01"] },
      },
      CreatedTo: {
        name: "createdTo",
        in: "query",
        description:
          "Fecha ISO 8601; incluye createdAt <= createdTo. No puede ser " +
          "anterior a createdFrom.",
        schema: { type: "string", examples: ["2026-11-30T23:59:59Z"] },
      },
    },
    schemas: {
      Health: {
        type: "object",
        required: ["status", "version", "environment"],
        properties: {
          status: { type: "string", const: "ok" },
          version: { type: "string", examples: ["1.0.0"] },
          environment: {
            type: "string",
            enum: ["development", "test", "production"],
          },
        },
      },
      DatabaseHealth: {
        type: "object",
        required: ["data"],
        properties: {
          data: {
            type: "object",
            required: ["database"],
            properties: {
              database: {
                type: "object",
                required: ["status"],
                properties: { status: { type: "string", const: "connected" } },
              },
            },
          },
        },
      },
      User: {
        type: "object",
        required: ["id", "name", "email", "role", "createdAt", "updatedAt"],
        properties: {
          id: { type: "string", examples: ["67112bfe47963b2be12c43a1"] },
          name: { type: "string", examples: ["Ana Torres"] },
          email: {
            type: "string",
            format: "email",
            examples: ["ana@example.com"],
          },
          role: { type: "string", enum: USER_ROLES },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      Task: {
        type: "object",
        required: [
          "id",
          "title",
          "status",
          "priority",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: { type: "string", examples: ["67112bfe47963b2be12c43a2"] },
          title: { type: "string", examples: ["Documentar la API"] },
          description: { type: "string" },
          status: { type: "string", enum: TASK_STATUSES },
          priority: { type: "string", enum: TASK_PRIORITIES },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      RegisterInput: {
        type: "object",
        required: ["name", "email", "password", "confirmPassword"],
        additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 2, maxLength: 80 },
          email: { type: "string", format: "email", maxLength: 254 },
          password: {
            type: "string",
            format: "password",
            minLength: MIN_PASSWORD_CHARACTERS,
            description: `Máximo ${MAX_PASSWORD_BYTES} bytes en UTF-8.`,
          },
          confirmPassword: {
            type: "string",
            format: "password",
            description: "Debe ser igual a password.",
          },
        },
      },
      LoginInput: {
        type: "object",
        required: ["email", "password"],
        additionalProperties: false,
        properties: {
          email: { type: "string", format: "email", maxLength: 254 },
          password: {
            type: "string",
            format: "password",
            minLength: 1,
            description: `Máximo ${MAX_PASSWORD_BYTES} bytes en UTF-8.`,
          },
        },
      },
      CreateTaskInput: {
        type: "object",
        required: ["title"],
        description: "Los campos no listados se ignoran.",
        properties: {
          title: { type: "string", minLength: 1, maxLength: 120 },
          description: { type: ["string", "null"], maxLength: 300 },
          priority: {
            type: "string",
            enum: TASK_PRIORITIES,
            default: "medium",
          },
        },
      },
      UpdateTaskInput: {
        type: "object",
        minProperties: 1,
        additionalProperties: false,
        properties: {
          title: { type: "string", minLength: 1, maxLength: 120 },
          status: { type: "string", enum: TASK_STATUSES },
          priority: { type: "string", enum: TASK_PRIORITIES },
        },
      },
      TaskStatusInput: {
        type: "object",
        required: ["completed"],
        properties: { completed: { type: "boolean" } },
      },
      ErrorDetail: {
        type: "object",
        required: ["field", "message"],
        properties: {
          field: { type: "string" },
          message: { type: "string" },
        },
      },
      ApiError: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: { type: "string", examples: ["VALIDATION_ERROR"] },
          message: {
            type: "string",
            examples: ["La solicitud contiene datos inválidos."],
          },
          details: {
            type: "array",
            items: { $ref: "#/components/schemas/ErrorDetail" },
          },
          requestId: { type: "string", format: "uuid" },
        },
      },
      ErrorEnvelope: {
        type: "object",
        required: ["error"],
        properties: { error: { $ref: "#/components/schemas/ApiError" } },
      },
      UserEnvelope: {
        type: "object",
        required: ["data"],
        properties: {
          data: {
            type: "object",
            required: ["user"],
            properties: { user: { $ref: "#/components/schemas/User" } },
          },
        },
      },
      LoginEnvelope: {
        type: "object",
        required: ["data"],
        properties: {
          data: {
            type: "object",
            required: ["user", "accessToken", "tokenType", "expiresIn"],
            properties: {
              user: { $ref: "#/components/schemas/User" },
              accessToken: { type: "string" },
              tokenType: { type: "string", const: "Bearer" },
              expiresIn: { type: "string", examples: ["1h"] },
            },
          },
        },
      },
      TaskEnvelope: {
        type: "object",
        required: ["data"],
        properties: { data: { $ref: "#/components/schemas/Task" } },
      },
      PaginationMeta: {
        type: "object",
        required: [
          "page",
          "limit",
          "total",
          "totalPages",
          "hasNextPage",
          "hasPreviousPage",
        ],
        properties: {
          page: { type: "integer" },
          limit: { type: "integer" },
          total: { type: "integer" },
          totalPages: { type: "integer" },
          hasNextPage: { type: "boolean" },
          hasPreviousPage: { type: "boolean" },
        },
      },
      TaskListResult: {
        type: "object",
        required: ["data", "meta"],
        properties: {
          data: { type: "array", items: { $ref: "#/components/schemas/Task" } },
          meta: { $ref: "#/components/schemas/PaginationMeta" },
        },
      },
    },
    responses: {
      BadRequest: jsonResponse(
        "INVALID_JSON o INVALID_ID: JSON mal formado o id con formato inválido",
        "ErrorEnvelope",
      ),
      Unauthorized: jsonResponse(
        "AUTHENTICATION_REQUIRED, INVALID_AUTHORIZATION_HEADER, INVALID_TOKEN " +
          "o AUTHENTICATED_USER_NOT_FOUND",
        "ErrorEnvelope",
      ),
      InvalidCredentials: jsonResponse(
        "INVALID_CREDENTIALS: correo o contraseña incorrectos",
        "ErrorEnvelope",
      ),
      Forbidden: jsonResponse(
        "FORBIDDEN: el rol autenticado no tiene permiso",
        "ErrorEnvelope",
      ),
      NotFound: jsonResponse(
        "TASK_NOT_FOUND: la tarea no existe",
        "ErrorEnvelope",
      ),
      Conflict: jsonResponse(
        "USER_EMAIL_EXISTS: el correo ya está registrado",
        "ErrorEnvelope",
      ),
      PayloadTooLarge: jsonResponse(
        "PAYLOAD_TOO_LARGE: el cuerpo supera 20 kb",
        "ErrorEnvelope",
      ),
      UnsupportedMediaType: jsonResponse(
        "UNSUPPORTED_MEDIA_TYPE: el cuerpo no usa application/json",
        "ErrorEnvelope",
      ),
      ValidationError: jsonResponse(
        "VALIDATION_ERROR, AUTH_VALIDATION_ERROR, QUERY_VALIDATION_ERROR o " +
          "PERSISTENCE_VALIDATION_ERROR",
        "ErrorEnvelope",
      ),
      RateLimited: jsonResponse(
        "AUTH_RATE_LIMIT_EXCEEDED: demasiados intentos de autenticación",
        "ErrorEnvelope",
      ),
      DatabaseUnavailable: jsonResponse(
        "DATABASE_UNAVAILABLE: no fue posible acceder a MongoDB",
        "ErrorEnvelope",
      ),
    },
  },
};
