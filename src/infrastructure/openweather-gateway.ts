/** Optional adapter for the OpenWeatherMap current weather API. */

import type { PlaceQuery, WeatherGateway } from "../application/ports.ts";
import { ConfigError, LocationNotFoundError, ProviderError } from "../domain/errors.ts";
import type { ProviderId, TemperatureUnit, WeatherReport } from "../domain/weather.ts";
import { openWeatherCondition } from "../domain/weather-codes.ts";
import {
  asArray,
  asNumber,
  asObject,
  asString,
  fetchJson,
  type FetchLike,
} from "./http.ts";

const CURRENT_WEATHER_URL = "https://api.openweathermap.org/data/2.5/weather";
const METERS_PER_SECOND_TO_KMH = 3.6;
const MILES_PER_HOUR_TO_KMH = 1.609344;

export class OpenWeatherGateway implements WeatherGateway {
  readonly providerId: ProviderId = "openweather";
  private readonly fetchImpl: FetchLike;
  private readonly apiKey: string;

  constructor(apiKey: string, fetchImpl: FetchLike = fetch) {
    const trimmed = apiKey.trim();
    if (trimmed.length === 0) {
      throw new ConfigError(
        "OpenWeatherMap needs an API key. Set OPENWEATHER_API_KEY or put {\"key\": \"...\"} in api.json.",
      );
    }
    this.apiKey = trimmed;
    this.fetchImpl = fetchImpl;
  }

  async fetchWeather(query: PlaceQuery, unit: TemperatureUnit): Promise<WeatherReport> {
    const url = new URL(CURRENT_WEATHER_URL);
    if (query.kind === "postal") {
      const zip = query.countryCode !== null ? `${query.postalCode},${query.countryCode}` : query.postalCode;
      url.searchParams.set("zip", zip);
    } else {
      const place = query.countryCode !== null ? `${query.city},${query.countryCode}` : query.city;
      url.searchParams.set("q", place);
    }
    url.searchParams.set("units", unit === "fahrenheit" ? "imperial" : "metric");
    url.searchParams.set("appid", this.apiKey);

    let payload: unknown;
    try {
      payload = await fetchJson(this.fetchImpl, url, "OpenWeatherMap");
    } catch (error) {
      if (error instanceof ProviderError) {
        if (error.status === 404) {
          const place =
            query.kind === "postal" ? query.postalCode : query.city;
          throw new LocationNotFoundError(
            `No location found for "${place}". Check the spelling and try again.`,
          );
        }
        if (error.status === 401) {
          throw new ConfigError(
            "OpenWeatherMap rejected the API key. Check OPENWEATHER_API_KEY or api.json.",
          );
        }
      }
      throw error;
    }

    const root = asObject(payload);
    const main = asObject(root?.main);
    const name = asString(root?.name);
    const temperature = asNumber(main?.temp);
    const weatherEntries = asArray(root?.weather);
    const weather = asObject(weatherEntries[0]);
    if (main === null || name === null || temperature === null || weather === null) {
      throw new ProviderError("OpenWeatherMap returned incomplete weather data.");
    }

    const coordinates = asObject(root?.coord);
    const system = asObject(root?.sys);
    const wind = asObject(root?.wind);
    const iconCode = asString(weather.icon) ?? "";
    const description = asString(weather.description) ?? "Current weather";
    const countryCode = (asString(system?.country) ?? "").toUpperCase();
    const rawWind = asNumber(wind?.speed);
    const windSpeedKmh =
      rawWind === null
        ? null
        : rawWind * (unit === "fahrenheit" ? MILES_PER_HOUR_TO_KMH : METERS_PER_SECOND_TO_KMH);
    const timestamp = asNumber(root?.dt);

    return {
      provider: this.providerId,
      location: {
        name,
        country: countryCode,
        countryCode,
        latitude: asNumber(coordinates?.lat) ?? 0,
        longitude: asNumber(coordinates?.lon) ?? 0,
        timezone: null,
      },
      observedAt: timestamp !== null ? new Date(timestamp * 1000).toISOString() : new Date().toISOString(),
      temperature,
      apparentTemperature: asNumber(main.feels_like),
      humidity: asNumber(main.humidity),
      windSpeedKmh,
      condition: openWeatherCondition(description, iconCode),
      isDay: !iconCode.endsWith("n"),
      unit,
      daily: [],
    };
  }
}
