import assert from "node:assert/strict";
import { test } from "node:test";

import { LocationNotFoundError, ProviderError } from "../src/domain/errors.ts";
import { OpenMeteoGateway } from "../src/infrastructure/open-meteo-gateway.ts";
import {
  GEOCODING_LONDON,
  SAMPLE_FORECAST,
  fakeFetch,
  jsonResponse,
  LONDON_LOCATION,
} from "./helpers.ts";

test("fetches geocoding and forecast for a city", async () => {
  const { fetchImpl, calls } = fakeFetch([
    jsonResponse(GEOCODING_LONDON),
    jsonResponse(SAMPLE_FORECAST),
  ]);
  const gateway = new OpenMeteoGateway(fetchImpl);

  const report = await gateway.fetchWeather(
    { kind: "city", city: "London", countryCode: "GB" },
    "celsius",
  );

  assert.equal(calls.length, 2);
  const geocodingCall = calls[0];
  const forecastCall = calls[1];
  assert.ok(geocodingCall && forecastCall);
  assert.equal(geocodingCall.url.hostname, "geocoding-api.open-meteo.com");
  assert.equal(geocodingCall.url.searchParams.get("name"), "London");
  assert.equal(geocodingCall.url.searchParams.get("count"), "10");
  assert.equal(forecastCall.url.hostname, "api.open-meteo.com");
  assert.equal(forecastCall.url.searchParams.get("latitude"), String(LONDON_LOCATION.latitude));
  assert.equal(forecastCall.url.searchParams.get("longitude"), String(LONDON_LOCATION.longitude));
  assert.equal(forecastCall.url.searchParams.get("temperature_unit"), null);
  assert.match(forecastCall.url.searchParams.get("current") ?? "", /temperature_2m/);

  assert.equal(report.provider, "open-meteo");
  assert.equal(report.location.name, "London");
  assert.equal(report.location.country, "United Kingdom");
  assert.equal(report.location.countryCode, "GB");
  assert.equal(report.temperature, 12.3);
  assert.equal(report.apparentTemperature, 11.1);
  assert.equal(report.humidity, 76);
  assert.equal(report.windSpeedKmh, 14.2);
  assert.equal(report.condition.label, "Overcast");
  assert.equal(report.isDay, true);
  assert.equal(report.daily.length, 2);
  assert.deepEqual(report.daily[0], {
    date: "2026-12-27",
    weatherCode: 3,
    temperatureMax: 13.5,
    temperatureMin: 6.2,
  });
});

test("selects the matching country when geocoding returns several places", async () => {
  const payload = {
    results: [
      { name: "London", latitude: 42.98, longitude: -81.23, country_code: "CA", country: "Canada" },
      LONDON_LOCATION,
    ],
  };
  const { fetchImpl } = fakeFetch([jsonResponse(payload), jsonResponse(SAMPLE_FORECAST)]);
  const gateway = new OpenMeteoGateway(fetchImpl);

  const report = await gateway.fetchWeather(
    { kind: "city", city: "London", countryCode: "GB" },
    "celsius",
  );

  assert.equal(report.location.countryCode, "GB");
  assert.equal(report.location.latitude, LONDON_LOCATION.latitude);
});

test("resolves postal codes using the postcodes list", async () => {
  const payload = {
    results: [
      {
        name: "Beverly Hills",
        latitude: 34.07,
        longitude: -118.4,
        country_code: "US",
        country: "United States",
        postcodes: ["90209", "90210"],
      },
    ],
  };
  const { fetchImpl, calls } = fakeFetch([jsonResponse(payload), jsonResponse(SAMPLE_FORECAST)]);
  const gateway = new OpenMeteoGateway(fetchImpl);

  const report = await gateway.fetchWeather(
    { kind: "postal", postalCode: "90210", countryCode: "US" },
    "celsius",
  );

  assert.equal(calls[0]?.url.searchParams.get("name"), "90210");
  assert.equal(report.location.name, "Beverly Hills");
});

test("adds fahrenheit parameter for the forecast", async () => {
  const { fetchImpl, calls } = fakeFetch([
    jsonResponse(GEOCODING_LONDON),
    jsonResponse(SAMPLE_FORECAST),
  ]);
  const gateway = new OpenMeteoGateway(fetchImpl);

  const report = await gateway.fetchWeather(
    { kind: "city", city: "London", countryCode: "GB" },
    "fahrenheit",
  );

  assert.equal(calls[1]?.url.searchParams.get("temperature_unit"), "fahrenheit");
  assert.equal(report.unit, "fahrenheit");
});

test("raises LocationNotFoundError for unknown places", async () => {
  const { fetchImpl } = fakeFetch([jsonResponse({ results: [] })]);
  const gateway = new OpenMeteoGateway(fetchImpl);

  await assert.rejects(
    gateway.fetchWeather({ kind: "city", city: "Atlantis", countryCode: null }, "celsius"),
    LocationNotFoundError,
  );
});

test("raises LocationNotFoundError when the country does not match", async () => {
  const { fetchImpl } = fakeFetch([jsonResponse(GEOCODING_LONDON)]);
  const gateway = new OpenMeteoGateway(fetchImpl);

  await assert.rejects(
    gateway.fetchWeather({ kind: "city", city: "London", countryCode: "JP" }, "celsius"),
    LocationNotFoundError,
  );
});

test("raises ProviderError for HTTP failures and bad bodies", async () => {
  const failing = fakeFetch([jsonResponse({ error: true }, 503)]);
  const gateway = new OpenMeteoGateway(failing.fetchImpl);
  await assert.rejects(
    gateway.fetchWeather({ kind: "city", city: "London", countryCode: null }, "celsius"),
    (error: unknown) => error instanceof ProviderError && error.status === 503,
  );

  const badJson = fakeFetch([new Response("not json", { status: 200 })]);
  const badGateway = new OpenMeteoGateway(badJson.fetchImpl);
  await assert.rejects(
    badGateway.fetchWeather({ kind: "city", city: "London", countryCode: null }, "celsius"),
    ProviderError,
  );

  const incomplete = fakeFetch([
    jsonResponse(GEOCODING_LONDON),
    jsonResponse({ current: { temperature_2m: 12 } }),
  ]);
  const incompleteGateway = new OpenMeteoGateway(incomplete.fetchImpl);
  await assert.rejects(
    incompleteGateway.fetchWeather({ kind: "city", city: "London", countryCode: null }, "celsius"),
    ProviderError,
  );
});

test("wraps network errors", async () => {
  const { fetchImpl } = fakeFetch([new Error("offline")]);
  const gateway = new OpenMeteoGateway(fetchImpl);

  await assert.rejects(
    gateway.fetchWeather({ kind: "city", city: "London", countryCode: null }, "celsius"),
    (error: unknown) => error instanceof ProviderError && error.status === null,
  );
});
