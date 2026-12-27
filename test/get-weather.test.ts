import assert from "node:assert/strict";
import { test } from "node:test";

import { GetWeather, normalizeQuery } from "../src/application/get-weather.ts";
import type { PlaceQuery, WeatherGateway } from "../src/application/ports.ts";
import { UsageError } from "../src/domain/errors.ts";
import type { TemperatureUnit, WeatherReport } from "../src/domain/weather.ts";
import { sampleReport } from "./helpers.ts";

class RecordingGateway implements WeatherGateway {
  readonly providerId = "open-meteo" as const;
  readonly calls: Array<{ query: PlaceQuery; unit: TemperatureUnit }> = [];

  async fetchWeather(query: PlaceQuery, unit: TemperatureUnit): Promise<WeatherReport> {
    this.calls.push({ query, unit });
    return sampleReport({ unit });
  }
}

test("normalizes city queries and maps uk to GB", () => {
  assert.deepEqual(normalizeQuery({ kind: "city", city: "  new   york ", countryCode: "us" }), {
    kind: "city",
    city: "new york",
    countryCode: "US",
  });
  assert.deepEqual(normalizeQuery({ kind: "city", city: "london", countryCode: "uk" }), {
    kind: "city",
    city: "london",
    countryCode: "GB",
  });
  assert.deepEqual(normalizeQuery({ kind: "postal", postalCode: " 90210 ", countryCode: null }), {
    kind: "postal",
    postalCode: "90210",
    countryCode: null,
  });
});

test("rejects invalid queries", () => {
  assert.throws(() => normalizeQuery({ kind: "city", city: "  ", countryCode: null }), UsageError);
  assert.throws(
    () => normalizeQuery({ kind: "city", city: "london", countryCode: "gbr" }),
    UsageError,
  );
  assert.throws(
    () => normalizeQuery({ kind: "postal", postalCode: "!", countryCode: null }),
    UsageError,
  );
});

test("forwards normalized query and unit to the gateway", async () => {
  const gateway = new RecordingGateway();
  const service = new GetWeather(gateway);

  const report = await service.execute(
    { kind: "city", city: " london ", countryCode: "uk" },
    "fahrenheit",
  );

  assert.equal(report.unit, "fahrenheit");
  assert.deepEqual(gateway.calls, [
    {
      query: { kind: "city", city: "london", countryCode: "GB" },
      unit: "fahrenheit",
    },
  ]);
});
