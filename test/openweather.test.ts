import assert from "node:assert/strict";
import { test } from "node:test";

import { ConfigError, LocationNotFoundError, ProviderError } from "../src/domain/errors.ts";
import { OpenWeatherGateway } from "../src/infrastructure/openweather-gateway.ts";
import { OPENWEATHER_LONDON, fakeFetch, jsonResponse } from "./helpers.ts";

test("requires an API key", () => {
  assert.throws(() => new OpenWeatherGateway("   "), ConfigError);
});

test("fetches current weather for a city", async () => {
  const { fetchImpl, calls } = fakeFetch([jsonResponse(OPENWEATHER_LONDON)]);
  const gateway = new OpenWeatherGateway("secret-key", fetchImpl);

  const report = await gateway.fetchWeather(
    { kind: "city", city: "London", countryCode: "GB" },
    "celsius",
  );

  const url = calls[0]?.url;
  assert.equal(url?.hostname, "api.openweathermap.org");
  assert.equal(url?.searchParams.get("q"), "London,GB");
  assert.equal(url?.searchParams.get("units"), "metric");
  assert.equal(url?.searchParams.get("appid"), "secret-key");

  assert.equal(report.provider, "openweather");
  assert.equal(report.location.name, "London");
  assert.equal(report.location.country, "GB");
  assert.equal(report.temperature, 12.3);
  assert.equal(report.apparentTemperature, 11.1);
  assert.equal(report.humidity, 76);
  assert.equal(report.windSpeedKmh, 36);
  assert.equal(report.condition.label, "Light rain");
  assert.equal(report.condition.icon, "\ud83c\udf26\ufe0f");
  assert.equal(report.isDay, true);
  assert.deepEqual(report.daily, []);
});

test("supports postal codes, imperial units and night icons", async () => {
  const payload = {
    ...OPENWEATHER_LONDON,
    weather: [{ description: "clear sky", icon: "01n" }],
  };
  const { fetchImpl, calls } = fakeFetch([jsonResponse(payload)]);
  const gateway = new OpenWeatherGateway("secret-key", fetchImpl);

  const report = await gateway.fetchWeather(
    { kind: "postal", postalCode: "90210", countryCode: "US" },
    "fahrenheit",
  );

  const url = calls[0]?.url;
  assert.equal(url?.searchParams.get("zip"), "90210,US");
  assert.equal(url?.searchParams.get("units"), "imperial");
  assert.equal(report.isDay, false);
  assert.equal(report.condition.icon, "\ud83c\udf19");
  assert.ok(report.windSpeedKmh !== null);
  assert.ok(Math.abs(report.windSpeedKmh - 16.09344) < 0.001);
});

test("maps 404 to LocationNotFoundError and 401 to ConfigError", async () => {
  const notFound = fakeFetch([jsonResponse({}, 404)]);
  const gateway = new OpenWeatherGateway("secret-key", notFound.fetchImpl);
  await assert.rejects(
    gateway.fetchWeather({ kind: "city", city: "Atlantis", countryCode: null }, "celsius"),
    LocationNotFoundError,
  );

  const unauthorized = fakeFetch([jsonResponse({}, 401)]);
  const badGateway = new OpenWeatherGateway("bad-key", unauthorized.fetchImpl);
  await assert.rejects(
    badGateway.fetchWeather({ kind: "city", city: "London", countryCode: null }, "celsius"),
    ConfigError,
  );
});

test("rejects incomplete payloads", async () => {
  const { fetchImpl } = fakeFetch([jsonResponse({ name: "London" })]);
  const gateway = new OpenWeatherGateway("secret-key", fetchImpl);

  await assert.rejects(
    gateway.fetchWeather({ kind: "city", city: "London", countryCode: null }, "celsius"),
    ProviderError,
  );
});
