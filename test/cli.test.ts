import assert from "node:assert/strict";
import { test } from "node:test";

import { runCli } from "../src/presentation/cli.ts";
import {
  GEOCODING_LONDON,
  OPENWEATHER_LONDON,
  SAMPLE_FORECAST,
  emptyCwd,
  fakeFetch,
  jsonResponse,
  stripAnsi,
  type FetchCall,
} from "./helpers.ts";

interface RunResult {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}

async function run(
  argv: readonly string[],
  responses: readonly (Response | Error)[] = [],
  env: NodeJS.ProcessEnv = {},
): Promise<{ result: RunResult; calls: FetchCall[] }> {
  const out: string[] = [];
  const err: string[] = [];
  const { fetchImpl, calls } = fakeFetch(responses);
  const code = await runCli(argv, {
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
    env,
    cwd: emptyCwd(),
    fetchImpl,
  });
  return {
    result: { code, stdout: stripAnsi(out.join("\n")), stderr: stripAnsi(err.join("\n")) },
    calls,
  };
}

test("prints help and version", async () => {
  const help = await run(["--help"]);
  assert.equal(help.result.code, 0);
  assert.match(help.result.stdout, /Usage:/);
  assert.equal(help.calls.length, 0);

  const version = await run(["--version"]);
  assert.equal(version.result.code, 0);
  assert.equal(version.result.stdout, "weather-cli 2.0.0");
});

test("prints the weather for city and country", async () => {
  const { result, calls } = await run(["london", "uk"], [
    jsonResponse(GEOCODING_LONDON),
    jsonResponse(SAMPLE_FORECAST),
  ]);

  assert.equal(result.code, 0);
  assert.match(result.stdout, /London, United Kingdom/);
  assert.match(result.stdout, /12\.3\u00b0C/);
  assert.match(result.stdout, /5-day forecast/);
  assert.equal(calls[0]?.url.searchParams.get("name"), "london");
});

test("prints the weather for a postal code", async () => {
  const beverly = {
    results: [
      {
        name: "Beverly Hills",
        latitude: 34.07,
        longitude: -118.4,
        country_code: "US",
        country: "United States",
        postcodes: ["90210"],
      },
    ],
  };
  const { result } = await run(["90210"], [jsonResponse(beverly), jsonResponse(SAMPLE_FORECAST)]);

  assert.equal(result.code, 0);
  assert.match(result.stdout, /Beverly Hills/);
});

test("reports unknown locations with exit code 1", async () => {
  const { result } = await run(["atlantis"], [jsonResponse({ results: [] })]);

  assert.equal(result.code, 1);
  assert.match(result.stderr, /Error:/);
  assert.match(result.stderr, /No location found/);
});

test("reports usage errors with exit code 2", async () => {
  const { result } = await run([]);
  assert.equal(result.code, 2);
  assert.match(result.stderr, /weather --help/);
});

test("requires an API key for the openweather provider", async () => {
  const { result, calls } = await run(["london", "uk", "--provider", "openweather"]);
  assert.equal(result.code, 2);
  assert.match(result.stderr, /API key/);
  assert.equal(calls.length, 0);
});

test("uses openweather when a key is configured", async () => {
  const { result } = await run(
    ["london", "gb", "--provider", "openweather"],
    [jsonResponse(OPENWEATHER_LONDON)],
    { OPENWEATHER_API_KEY: "secret-key" },
  );

  assert.equal(result.code, 0);
  assert.match(result.stdout, /Light rain/);
  assert.match(result.stdout, /openweather/);
});

test("maps provider HTTP failures to exit code 1", async () => {
  const { result } = await run(["london"], [jsonResponse({ error: true }, 503)]);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /HTTP 503/);
});
