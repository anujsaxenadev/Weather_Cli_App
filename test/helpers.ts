/** Shared test helpers and fixtures. */

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FetchLike } from "../src/infrastructure/http.ts";
import type { WeatherReport } from "../src/domain/weather.ts";

export interface FetchCall {
  readonly url: URL;
  readonly init: RequestInit | undefined;
}

export function fakeFetch(responses: readonly (Response | Error)[]): {
  readonly fetchImpl: FetchLike;
  readonly calls: FetchCall[];
} {
  const queue = [...responses];
  const calls: FetchCall[] = [];
  const fetchImpl: FetchLike = async (url, init) => {
    calls.push({ url: new URL(url.href), init });
    const next = queue.shift();
    if (next === undefined) {
      throw new Error(`Unexpected fetch call: ${url.href}`);
    }
    if (next instanceof Error) {
      throw next;
    }
    return next;
  };
  return { fetchImpl, calls };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export function stripAnsi(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\u001b\[[0-9;]*m/g, "");
}

export function emptyCwd(): string {
  return mkdtempSync(join(tmpdir(), "weather-cli-test-"));
}

export const LONDON_LOCATION = {
  name: "London",
  latitude: 51.50853,
  longitude: -0.12574,
  country_code: "GB",
  country: "United Kingdom",
  timezone: "Europe/London",
};

export const GEOCODING_LONDON = { results: [LONDON_LOCATION] };

export const SAMPLE_FORECAST = {
  current: {
    time: "2026-12-27T10:00",
    temperature_2m: 12.3,
    relative_humidity_2m: 76,
    apparent_temperature: 11.1,
    is_day: 1,
    weather_code: 3,
    wind_speed_10m: 14.2,
  },
  daily: {
    time: ["2026-12-27", "2026-12-28"],
    weather_code: [3, 61],
    temperature_2m_max: [13.5, 11.0],
    temperature_2m_min: [6.2, 5.1],
  },
};

export const OPENWEATHER_LONDON = {
  name: "London",
  dt: 1700000000,
  coord: { lat: 51.5, lon: -0.12 },
  main: { temp: 12.3, feels_like: 11.1, humidity: 76 },
  wind: { speed: 10 },
  weather: [{ description: "light rain", icon: "10d" }],
  sys: { country: "GB" },
};

export function sampleReport(overrides: Partial<WeatherReport> = {}): WeatherReport {
  return {
    provider: "open-meteo",
    location: {
      name: "London",
      country: "United Kingdom",
      countryCode: "GB",
      latitude: 51.50853,
      longitude: -0.12574,
      timezone: "Europe/London",
    },
    observedAt: "2026-12-27T10:00",
    temperature: 12.3,
    apparentTemperature: 11.1,
    humidity: 76,
    windSpeedKmh: 14.2,
    condition: { code: 3, label: "Overcast", icon: "\u2601\ufe0f" },
    isDay: true,
    unit: "celsius",
    daily: [
      { date: "2026-12-27", weatherCode: 3, temperatureMax: 13.5, temperatureMin: 6.2 },
      { date: "2026-12-28", weatherCode: 61, temperatureMax: 11, temperatureMin: 5.1 },
    ],
    ...overrides,
  };
}
