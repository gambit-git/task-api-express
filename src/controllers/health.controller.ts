import type { Request, Response } from "express";
import { loadAppConfig } from "../config/env.js";
import { checkDatabaseHealth } from "../services/database.service.js";
export const getHealth = (_req: Request, res: Response): void => {
  const { appVersion, nodeEnv } = loadAppConfig();
  res
    .status(200)
    .json({ status: "ok", version: appVersion, environment: nodeEnv });
};
export const getDatabaseHealth = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const database = await checkDatabaseHealth();
  res.status(200).json({ data: { database } });
};
