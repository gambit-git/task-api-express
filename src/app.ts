import express from "express";
import swaggerUi from "swagger-ui-express";

import { loadAppConfig } from "./config/env.js";
import { openApiDocument } from "./docs/openapi.js";

import { errorHandler } from "./middlewares/error.middleware.js";
import { notFound } from "./middlewares/not-found.middleware.js";
import { requestIdMiddleware } from "./middlewares/request-id.middleware.js";
import {
  corsPolicy,
  documentationSecurityHeaders,
  securityHeaders,
} from "./middlewares/security.middleware.js";
import { authRouter } from "./routes/auth.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { taskRouter } from "./routes/task.routes.js";

export const app = express();

const { trustProxyHops } = loadAppConfig();

app.disable("x-powered-by");
if (trustProxyHops > 0) app.set("trust proxy", trustProxyHops);
app.use(requestIdMiddleware);
app.get("/api-docs.json", documentationSecurityHeaders, (_req, res): void => {
  res.status(200).json(openApiDocument);
});
app.use(
  "/api-docs",
  documentationSecurityHeaders,
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument, { customSiteTitle: "Task API Express" }),
);
app.use(securityHeaders);
app.use(corsPolicy);
app.use(express.json({ limit: "20kb" }));
app.use("/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/tasks", taskRouter);
app.use(notFound);
app.use(errorHandler);
