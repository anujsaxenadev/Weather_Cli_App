/** Application use case: validate a place query and fetch the weather. */

import { UsageError } from "../domain/errors.ts";
import type { TemperatureUnit, WeatherReport } from "../domain/weather.ts";
import type { PlaceQuery, WeatherGateway } from "./ports.ts";

const COUNTRY_CODE = /^[A-Za-z]{2}$/;
const POSTAL_CODE = /^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/;
const COUNTRY_ALIASES: Readonly<Record<string, string>> = { UK: "GB" };

export function normalizeQuery(query: PlaceQuery): PlaceQuery {
  const rawCountry = query.countryCode?.trim() ?? "";
  const upperCountry = rawCountry.length > 0 ? rawCountry.toUpperCase() : null;
  const countryCode =
    upperCountry !== null ? (COUNTRY_ALIASES[upperCountry] ?? upperCountry) : null;
  if (countryCode !== null && !COUNTRY_CODE.test(countryCode)) {
    throw new UsageError("Country code must be two letters, for example: london uk.");
  }

  if (query.kind === "city") {
    const city = query.city.trim().replace(/\s+/g, " ");
    if (city.length === 0) {
      throw new UsageError("Enter a city name, for example: weather london uk.");
    }
    return { kind: "city", city, countryCode };
  }

  const postalCode = query.postalCode.trim();
  if (!POSTAL_CODE.test(postalCode)) {
    throw new UsageError("Enter a valid postal code, for example: 90210 or SW1A 1AA.");
  }
  return { kind: "postal", postalCode, countryCode };
}

export class GetWeather {
  private readonly gateway: WeatherGateway;

  constructor(gateway: WeatherGateway) {
    this.gateway = gateway;
  }

  async execute(query: PlaceQuery, unit: TemperatureUnit = "celsius"): Promise<WeatherReport> {
    return this.gateway.fetchWeather(normalizeQuery(query), unit);
  }
}
