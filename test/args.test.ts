import assert from "node:assert/strict";
import { test } from "node:test";

import { ConfigError, UsageError } from "../src/domain/errors.ts";
import { buildPlaceQuery, looksLikePostalCode, parseArgs } from "../src/presentation/args.ts";

test("parses a single postal code", () => {
  const command = parseArgs(["90210"]);
  assert.equal(command.kind, "weather");
  if (command.kind !== "weather") return;
  assert.deepEqual(command.query, { kind: "postal", postalCode: "90210", countryCode: null });
  assert.equal(command.unit, "celsius");
  assert.equal(command.provider, null);
});

test("parses city and country", () => {
  const command = parseArgs(["london", "uk"]);
  assert.equal(command.kind, "weather");
  if (command.kind !== "weather") return;
  assert.deepEqual(command.query, { kind: "city", city: "london", countryCode: "uk" });
});

test("parses a single city name", () => {
  const command = parseArgs(["Tokyo"]);
  assert.equal(command.kind, "weather");
  if (command.kind !== "weather") return;
  assert.deepEqual(command.query, { kind: "city", city: "Tokyo", countryCode: null });
});

test("parses postal code with country", () => {
  const command = parseArgs(["SW1A 1AA", "gb"]);
  assert.equal(command.kind, "weather");
  if (command.kind !== "weather") return;
  assert.equal(command.query.kind, "postal");
  assert.equal(command.query.countryCode, "gb");
});

test("parses unit and provider flags in both forms", () => {
  const first = parseArgs(["london", "--unit", "f", "--provider=openweather"]);
  assert.equal(first.kind, "weather");
  if (first.kind !== "weather") return;
  assert.equal(first.unit, "fahrenheit");
  assert.equal(first.provider, "openweather");

  const second = parseArgs(["-u", "fahrenheit", "--provider", "open-meteo", "london"]);
  assert.equal(second.kind, "weather");
  if (second.kind !== "weather") return;
  assert.equal(second.unit, "fahrenheit");
  assert.equal(second.provider, "open-meteo");
});

test("help and version commands win", () => {
  assert.deepEqual(parseArgs(["--help"]), { kind: "help" });
  assert.deepEqual(parseArgs(["london", "-v"]), { kind: "version" });
});

test("rejects missing, extra and unknown arguments", () => {
  assert.throws(() => parseArgs([]), UsageError);
  assert.throws(() => parseArgs(["london", "uk", "extra"]), UsageError);
  assert.throws(() => parseArgs(["london", "--nope"]), UsageError);
  assert.throws(() => parseArgs(["london", "--unit"]), UsageError);
  assert.throws(() => parseArgs(["london", "--unit", "kelvin"]), UsageError);
  assert.throws(() => parseArgs(["london", "--provider", "unknown"]), ConfigError);
});

test("detects postal codes", () => {
  assert.equal(looksLikePostalCode("90210"), true);
  assert.equal(looksLikePostalCode("SW1A 1AA"), true);
  assert.equal(looksLikePostalCode("london"), false);
  assert.throws(() => buildPlaceQuery([]), UsageError);
});
