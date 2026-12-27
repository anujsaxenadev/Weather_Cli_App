import assert from "node:assert/strict";
import { test } from "node:test";

import { renderError, renderReport } from "../src/presentation/renderer.ts";
import { sampleReport, stripAnsi } from "./helpers.ts";

test("renders current weather and forecast", () => {
  const output = stripAnsi(renderReport(sampleReport()));
  assert.match(output, /London, United Kingdom/);
  assert.match(output, /open-meteo/);
  assert.match(output, /12\.3\u00b0C/);
  assert.match(output, /Overcast/);
  assert.match(output, /Feels like 11\.1\u00b0C/);
  assert.match(output, /Humidity 76%/);
  assert.match(output, /Wind 14\.2 km\/h/);
  assert.match(output, /5-day forecast/);
  assert.match(output, /Sun 27/);
  assert.match(output, /6\.2\u00b0C \/ 13\.5\u00b0C/);
});

test("renders fahrenheit and hides the forecast when missing", () => {
  const output = stripAnsi(
    renderReport(
      sampleReport({
        unit: "fahrenheit",
        provider: "openweather",
        location: {
          name: "London",
          country: "GB",
          countryCode: "GB",
          latitude: 51.5,
          longitude: -0.12,
          timezone: null,
        },
        daily: [],
        apparentTemperature: null,
        humidity: null,
        windSpeedKmh: null,
      }),
    ),
  );
  assert.match(output, /12\.3\u00b0F/);
  assert.match(output, /openweather/);
  assert.doesNotMatch(output, /5-day forecast/);
  assert.doesNotMatch(output, /Feels like/);
  assert.match(output, /London \u00b7 openweather/);
});

test("renders errors with a label", () => {
  const output = stripAnsi(renderError("No location found."));
  assert.equal(output, "Error: No location found.");
});
