import type { FieldIssue } from "../types/api-error.js";

export type ErrorCode =
  | "INVALID_ID"
  | "INVALID_JSON"
  | "TASK_NOT_FOUND"
  | "ROUTE_NOT_FOUND"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "VALIDATION_ERROR"
  | "QUERY_VALIDATION_ERROR"
  | "PERSISTENCE_VALIDATION_ERROR"
  | "DATABASE_UNAVAILABLE"
  | "INTERNAL_ERROR"
  | "AUTH_VALIDATION_ERROR"
  | "USER_EMAIL_EXISTS"
  | "INVALID_CREDENTIALS"
  | "INVALID_TOKEN"
  | "AUTHENTICATION_REQUIRED"
  | "INVALID_AUTHORIZATION_HEADER"
  | "AUTHENTICATED_USER_NOT_FOUND"
  | "FORBIDDEN"
  | "AUTH_RATE_LIMIT_EXCEEDED";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: ErrorCode,
    public readonly details?: FieldIssue[],
  ) {
    super(message);
    this.name = "AppError";
  }
}
