/** Adapter for Open-Meteo: keyless geocoding plus current weather and forecast. */

import type { PlaceQuery, WeatherGateway } from "../application/ports.ts";
import { LocationNotFoundError, ProviderError } from "../domain/errors.ts";
import type {
  DailyForecast,
  Location,
  ProviderId,
  TemperatureUnit,
  WeatherReport,
} from "../domain/weather.ts";
import { describeWeatherCode } from "../domain/weather-codes.ts";
import {
  asArray,
  asNumber,
  asObject,
  asString,
  fetchJson,
  type FetchLike,
  type JsonObject,
} from "./http.ts";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

function describeQuery(query: PlaceQuery): string {
  const country = query.countryCode !== null ? `, ${query.countryCode}` : "";
  return query.kind === "city" ? `${query.city}${country}` : `${query.postalCode}${country}`;
}

function normalizePostal(value: string): string {
  return value.replace(/\s+/g, "").toLowerCase();
}

function parseDaily(value: unknown): readonly DailyForecast[] {
  const daily = asObject(value);
  if (daily === null) {
    return [];
  }
  const dates = asArray(daily.time);
  const codes = asArray(daily.weather_code);
  const maximums = asArray(daily.temperature_2m_max);
  const minimums = asArray(daily.temperature_2m_min);
  const rows: DailyForecast[] = [];
  for (let index = 0; index < dates.length && rows.length < 5; index += 1) {
    const date = asString(dates[index]);
    const code = asNumber(codes[index]);
    const temperatureMax = asNumber(maximums[index]);
    const temperatureMin = asNumber(minimums[index]);
    if (date === null || code === null || temperatureMax === null || temperatureMin === null) {
      continue;
    }
    rows.push({ date, weatherCode: code, temperatureMax, temperatureMin });
  }
  return rows;
}

export class OpenMeteoGateway implements WeatherGateway {
  readonly providerId: ProviderId = "open-meteo";
  private readonly fetchImpl: FetchLike;

  constructor(fetchImpl: FetchLike = fetch) {
    this.fetchImpl = fetchImpl;
  }

  async fetchWeather(query: PlaceQuery, unit: TemperatureUnit): Promise<WeatherReport> {
    const location = await this.geocode(query);
    const forecastUrl = this.buildForecastUrl(location, unit);
    const payload = await fetchJson(this.fetchImpl, forecastUrl, "Open-Meteo");
    return this.parseReport(payload, location, unit);
  }

  async geocode(query: PlaceQuery): Promise<Location> {
    const searchTerm = query.kind === "city" ? query.city : query.postalCode;
    const postalCode = query.kind === "postal" ? query.postalCode : null;
    const url = new URL(GEOCODING_URL);
    url.searchParams.set("name", searchTerm);
    url.searchParams.set("count", "10");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    const payload = await fetchJson(this.fetchImpl, url, "Open-Meteo geocoding");
    const rawResults = asArray(asObject(payload)?.results);
    let candidates = rawResults
      .map(asObject)
      .filter((item): item is JsonObject => item !== null)
      .filter((item) => asNumber(item.latitude) !== null && asNumber(item.longitude) !== null);

    if (query.countryCode !== null) {
      const countryCode = query.countryCode.toUpperCase();
      candidates = candidates.filter(
        (item) => (asString(item.country_code) ?? "").toUpperCase() === countryCode,
      );
    }

    if (postalCode !== null && candidates.length > 0) {
      const wanted = normalizePostal(postalCode);
      const exact = candidates.find((item) =>
        asArray(item.postcodes).some(
          (value) => typeof value === "string" && normalizePostal(value) === wanted,
        ),
      );
      if (exact !== undefined) {
        candidates = [exact];
      }
    }

    const best = candidates[0];
    if (best === undefined) {
      const hint =
        query.kind === "postal"
          ? `No location found for postal code "${query.postalCode}". Check the code and country, or try a city name.`
          : `No location found for "${describeQuery(query)}". Check the spelling or add a two-letter country code (for example: london uk).`;
      throw new LocationNotFoundError(hint);
    }

    const latitude = asNumber(best.latitude);
    const longitude = asNumber(best.longitude);
    if (latitude === null || longitude === null) {
      throw new ProviderError("Open-Meteo geocoding returned an incomplete location.");
    }

    return {
      name: asString(best.name) ?? searchTerm,
      country: asString(best.country) ?? "",
      countryCode: (asString(best.country_code) ?? "").toUpperCase(),
      latitude,
      longitude,
      timezone: asString(best.timezone),
    };
  }

  private buildForecastUrl(location: Location, unit: TemperatureUnit): URL {
    const url = new URL(FORECAST_URL);
    url.searchParams.set("latitude", String(location.latitude));
    url.searchParams.set("longitude", String(location.longitude));
    url.searchParams.set(
      "current",
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m",
    );
    url.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min");
    url.searchParams.set("timezone", "auto");
    url.searchParams.set("forecast_days", "5");
    if (unit === "fahrenheit") {
      url.searchParams.set("temperature_unit", "fahrenheit");
    }
    return url;
  }

  private parseReport(payload: unknown, location: Location, unit: TemperatureUnit): WeatherReport {
    const root = asObject(payload);
    const current = asObject(root?.current);
    if (current === null) {
      throw new ProviderError("Open-Meteo returned incomplete weather data.");
    }
    const temperature = asNumber(current.temperature_2m);
    const weatherCode = asNumber(current.weather_code);
    if (temperature === null || weatherCode === null) {
      throw new ProviderError("Open-Meteo returned incomplete weather data.");
    }
    const isDay = (asNumber(current.is_day) ?? 1) === 1;
    return {
      provider: this.providerId,
      location,
      observedAt: asString(current.time) ?? new Date().toISOString(),
      temperature,
      apparentTemperature: asNumber(current.apparent_temperature),
      humidity: asNumber(current.relative_humidity_2m),
      windSpeedKmh: asNumber(current.wind_speed_10m),
      condition: describeWeatherCode(weatherCode, isDay),
      isDay,
      unit,
      daily: parseDaily(root?.daily),
    };
  }
}
