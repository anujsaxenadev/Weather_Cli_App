/** Shared HTTP helper for provider adapters. */

import { ProviderError } from "../domain/errors.ts";

export type FetchLike = (url: URL, init?: RequestInit) => Promise<Response>;

export type JsonObject = Readonly<Record<string, unknown>>;

export function asObject(value: unknown): JsonObject | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

export function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function asArray(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

export async function fetchJson(
  fetchImpl: FetchLike,
  url: URL,
  providerName: string,
  timeoutMs = 15000,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "weather-cli-app/2.0",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new ProviderError(
      `${providerName} could not be reached. Check your connection and try again.`,
      null,
      { cause: error },
    );
  }

  if (!response.ok) {
    throw new ProviderError(
      `${providerName} returned HTTP ${response.status}. Try again in a moment.`,
      response.status,
    );
  }

  try {
    return (await response.json()) as unknown;
  } catch (error) {
    throw new ProviderError(
      `${providerName} returned an unexpected response.`,
      response.status,
      { cause: error },
    );
  }
}
