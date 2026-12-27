/** Loads runtime configuration from environment variables and api.json. */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseProvider } from "../domain/providers.ts";
import type { ProviderId } from "../domain/weather.ts";

export const DEFAULT_PROVIDER: ProviderId = "open-meteo";

export interface AppConfig {
  readonly provider: ProviderId;
  readonly openWeatherApiKey: string | null;
}

export interface ConfigOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly cwd?: string;
  readonly providerOverride?: string | null;
}

export function readOpenWeatherKey(cwd: string): string | null {
  let raw: string;
  try {
    raw = readFileSync(join(cwd, "api.json"), "utf8");
  } catch {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed !== null && typeof parsed === "object" && "key" in parsed) {
      const key = (parsed as { key?: unknown }).key;
      if (typeof key === "string") {
        const trimmed = key.trim();
        if (trimmed.length > 0 && !trimmed.includes("<") && !trimmed.includes("Enter Your")) {
          return trimmed;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function loadConfig(options: ConfigOptions = {}): AppConfig {
  const env = options.env ?? process.env;
  const cwd = options.cwd ?? process.cwd();
  const provider =
    parseProvider(options.providerOverride) ??
    parseProvider(env.WEATHER_PROVIDER) ??
    DEFAULT_PROVIDER;
  const envKey = env.OPENWEATHER_API_KEY?.trim();
  const openWeatherApiKey = envKey !== undefined && envKey.length > 0 ? envKey : readOpenWeatherKey(cwd);
  return { provider, openWeatherApiKey };
}
