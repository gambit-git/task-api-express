/// <reference types="node" />

import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { loadAppConfig, loadSecurityConfig } from "../src/config/env.js";

const KEYS = [
  "NODE_ENV",
  "APP_VERSION",
  "PORT",
  "PUBLIC_API_URL",
  "TRUST_PROXY_HOPS",
  "CORS_ORIGIN",
] as const;

const saved = new Map<string, string | undefined>(
  KEYS.map((key) => [key, process.env[key]]),
);

const setEnv = (values: Partial<Record<(typeof KEYS)[number], string>>) => {
  for (const key of KEYS) delete process.env[key];
  Object.assign(process.env, values);
};

afterEach(() => {
  for (const [key, value] of saved) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test("local environment deduces defaults from the port", () => {
  setEnv({ PORT: "4100" });

  assert.deepEqual(loadAppConfig(), {
    nodeEnv: "development",
    appVersion: "1.0.0",
    publicApiUrl: "http://localhost:4100",
    trustProxyHops: 0,
  });
});

test("production requires an explicit PUBLIC_API_URL", () => {
  setEnv({ NODE_ENV: "production" });
  assert.throws(() => loadAppConfig(), /PUBLIC_API_URL/);

  setEnv({
    NODE_ENV: "production",
    PUBLIC_API_URL: "https://api.example.com/",
    APP_VERSION: "1.0.0",
    TRUST_PROXY_HOPS: "1",
  });
  assert.deepEqual(loadAppConfig(), {
    nodeEnv: "production",
    appVersion: "1.0.0",
    publicApiUrl: "https://api.example.com",
    trustProxyHops: 1,
  });
});

test("invalid environment values are rejected before serving traffic", () => {
  setEnv({ NODE_ENV: "staging" });
  assert.throws(() => loadAppConfig(), /NODE_ENV/);

  setEnv({ TRUST_PROXY_HOPS: "-1" });
  assert.throws(() => loadAppConfig(), /TRUST_PROXY_HOPS/);

  setEnv({ TRUST_PROXY_HOPS: "uno" });
  assert.throws(() => loadAppConfig(), /TRUST_PROXY_HOPS/);

  setEnv({ PUBLIC_API_URL: "ftp://api.example.com" });
  assert.throws(() => loadAppConfig(), /http o https/);

  setEnv({ PUBLIC_API_URL: "no es una url" });
  assert.throws(() => loadAppConfig(), /URL absoluta/);
});

test("CORS_ORIGIN accepts only an exact origin and drops the final slash", () => {
  setEnv({ CORS_ORIGIN: "https://app.example.com/" });
  assert.equal(loadSecurityConfig().corsOrigin, "https://app.example.com");

  setEnv({ CORS_ORIGIN: "http://localhost:5173" });
  assert.equal(loadSecurityConfig().corsOrigin, "http://localhost:5173");

  for (const value of [
    "https://app.example.com/ruta",
    "https://app.example.com/?a=1",
    "0.0.0.0/0",
    "*",
  ]) {
    setEnv({ CORS_ORIGIN: value });
    assert.throws(() => loadSecurityConfig(), /CORS_ORIGIN/, value);
  }

  setEnv({});
  assert.throws(() => loadSecurityConfig(), /CORS_ORIGIN/);
});
