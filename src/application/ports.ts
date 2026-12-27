/** Ports (interfaces) that weather providers must implement. */

import type { ProviderId, TemperatureUnit, WeatherReport } from "../domain/weather.ts";

export type PlaceQuery =
  | { readonly kind: "city"; readonly city: string; readonly countryCode: string | null }
  | { readonly kind: "postal"; readonly postalCode: string; readonly countryCode: string | null };

export interface WeatherGateway {
  readonly providerId: ProviderId;

  fetchWeather(query: PlaceQuery, unit: TemperatureUnit): Promise<WeatherReport>;
}
