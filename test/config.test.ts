import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { ConfigError } from "../src/domain/errors.ts";
import { loadConfig, readOpenWeatherKey } from "../src/infrastructure/config.ts";

test("defaults to open-meteo without an API key", () => {
  const config = loadConfig({ env: {}, cwd: emptyDir() });
  assert.deepEqual(config, { provider: "open-meteo", openWeatherApiKey: null });
});

test("reads provider and key from the environment", () => {
  const config = loadConfig({
    env: { WEATHER_PROVIDER: "openweather", OPENWEATHER_API_KEY: "  abc123 " },
    cwd: emptyDir(),
  });
  assert.deepEqual(config, { provider: "openweather", openWeatherApiKey: "abc123" });
});

test("provider override wins over the environment", () => {
  const config = loadConfig({
    env: { WEATHER_PROVIDER: "openweather" },
    cwd: emptyDir(),
    providerOverride: "open-meteo",
  });
  assert.equal(config.provider, "open-meteo");
});

test("ignores an invalid provider name from the environment", () => {
  assert.throws(
    () => loadConfig({ env: { WEATHER_PROVIDER: "nope" }, cwd: emptyDir() }),
    ConfigError,
  );
});

test("reads the API key from api.json when the env var is missing", () => {
  const dir = emptyDir();
  try {
    writeFileSync(join(dir, "api.json"), JSON.stringify({ key: "file-key" }));
    assert.equal(readOpenWeatherKey(dir), "file-key");
    assert.equal(loadConfig({ env: {}, cwd: dir }).openWeatherApiKey, "file-key");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("ignores placeholder or broken api.json files", () => {
  const dir = emptyDir();
  try {
    writeFileSync(join(dir, "api.json"), JSON.stringify({ key: "<Enter Your API Key Here>" }));
    assert.equal(readOpenWeatherKey(dir), null);

    writeFileSync(join(dir, "api.json"), "{not json");
    assert.equal(readOpenWeatherKey(dir), null);
    assert.equal(readOpenWeatherKey(join(dir, "missing")), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function emptyDir(): string {
  return mkdtempSync(join(tmpdir(), "weather-config-test-"));
}
