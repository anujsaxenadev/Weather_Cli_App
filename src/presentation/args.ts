/** Parses command line arguments into typed commands. */

import type { PlaceQuery } from "../application/ports.ts";
import { UsageError } from "../domain/errors.ts";
import { parseProvider } from "../domain/providers.ts";
import type { ProviderId, TemperatureUnit } from "../domain/weather.ts";

export const CLI_VERSION = "2.0.0";

export const HELP_TEXT = `Weather CLI ${CLI_VERSION} - current weather and forecast in your terminal.

Usage:
  weather <city> [country]
  weather <postal code> [country]
  weather --help
  weather --version

Options:
  -u, --unit <c|f>        Temperature unit (default: c)
      --provider <name>   open-meteo (default, no key) or openweather (needs API key)
  -h, --help              Show this help
  -v, --version           Show the version

Examples:
  weather london uk
  weather 90210
  weather tokyo --unit f
  OPENWEATHER_API_KEY=... weather london uk --provider openweather
`;

export type Command =
  | { readonly kind: "help" }
  | { readonly kind: "version" }
  | {
      readonly kind: "weather";
      readonly query: PlaceQuery;
      readonly unit: TemperatureUnit;
      readonly provider: ProviderId | null;
    };

function parseUnit(value: string): TemperatureUnit {
  const normalized = value.trim().toLowerCase();
  if (normalized === "c" || normalized === "celsius" || normalized === "metric") {
    return "celsius";
  }
  if (normalized === "f" || normalized === "fahrenheit" || normalized === "imperial") {
    return "fahrenheit";
  }
  throw new UsageError(`Unknown unit "${value}". Use "c" for Celsius or "f" for Fahrenheit.`);
}

function takeOptionValue(
  argv: readonly string[],
  index: number,
  arg: string,
  names: readonly string[],
): { readonly value: string; readonly nextIndex: number } {
  for (const name of names) {
    if (arg === name) {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new UsageError(`Option ${name} needs a value.`);
      }
      return { value, nextIndex: index + 1 };
    }
    if (arg.startsWith(`${name}=`)) {
      return { value: arg.slice(name.length + 1), nextIndex: index };
    }
  }
  throw new UsageError(`Unknown option: ${arg}`);
}

export function looksLikePostalCode(value: string): boolean {
  return /^(?=.*\d)[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(value.trim());
}

export function buildPlaceQuery(positionals: readonly string[]): PlaceQuery {
  const first = positionals[0];
  if (first === undefined) {
    throw new UsageError("Enter a city or postal code. Run weather --help for examples.");
  }
  if (positionals.length > 2) {
    throw new UsageError(
      "Too many arguments. Use: weather <city> [country] or weather <postal code> [country].",
    );
  }
  const second = positionals[1] ?? null;
  if (looksLikePostalCode(first)) {
    return { kind: "postal", postalCode: first.trim(), countryCode: second };
  }
  return { kind: "city", city: first, countryCode: second };
}

export function parseArgs(argv: readonly string[]): Command {
  const positionals: string[] = [];
  let unit: TemperatureUnit = "celsius";
  let provider: ProviderId | null = null;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) {
      continue;
    }
    if (arg === "-h" || arg === "--help") {
      return { kind: "help" };
    }
    if (arg === "-v" || arg === "--version") {
      return { kind: "version" };
    }
    if (arg === "-u" || arg === "--unit" || arg.startsWith("--unit=")) {
      const parsed = takeOptionValue(argv, index, arg, ["--unit", "-u"]);
      unit = parseUnit(parsed.value);
      index = parsed.nextIndex;
      continue;
    }
    if (arg === "--provider" || arg.startsWith("--provider=")) {
      const parsed = takeOptionValue(argv, index, arg, ["--provider"]);
      provider = parseProvider(parsed.value);
      if (provider === null) {
        throw new UsageError("Option --provider needs a value: open-meteo or openweather.");
      }
      index = parsed.nextIndex;
      continue;
    }
    if (arg.startsWith("-") && arg !== "-") {
      throw new UsageError(`Unknown option: ${arg}. Run weather --help for usage.`);
    }
    positionals.push(arg);
  }

  return { kind: "weather", query: buildPlaceQuery(positionals), unit, provider };
}
