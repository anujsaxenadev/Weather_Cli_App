/** CLI composition and error handling. */

import { GetWeather } from "../application/get-weather.ts";
import type { WeatherGateway } from "../application/ports.ts";
import { ConfigError, UsageError, WeatherAppError } from "../domain/errors.ts";
import type { ProviderId } from "../domain/weather.ts";
import { loadConfig } from "../infrastructure/config.ts";
import type { FetchLike } from "../infrastructure/http.ts";
import { OpenMeteoGateway } from "../infrastructure/open-meteo-gateway.ts";
import { OpenWeatherGateway } from "../infrastructure/openweather-gateway.ts";
import { CLI_VERSION, HELP_TEXT, parseArgs } from "./args.ts";
import { renderError, renderHint, renderReport } from "./renderer.ts";

export interface CliIO {
  readonly stdout: (text: string) => void;
  readonly stderr: (text: string) => void;
  readonly env: NodeJS.ProcessEnv;
  readonly cwd: string;
  readonly fetchImpl: FetchLike;
}

export function createGateway(
  provider: ProviderId,
  apiKey: string | null,
  fetchImpl: FetchLike,
): WeatherGateway {
  if (provider === "openweather") {
    if (apiKey === null || apiKey.trim().length === 0) {
      throw new ConfigError(
        'OpenWeatherMap needs an API key. Set OPENWEATHER_API_KEY or put {"key": "..."} in api.json.',
      );
    }
    return new OpenWeatherGateway(apiKey, fetchImpl);
  }
  return new OpenMeteoGateway(fetchImpl);
}

export async function runCli(argv: readonly string[], io: Partial<CliIO> = {}): Promise<number> {
  const stdout = io.stdout ?? ((text: string) => console.log(text));
  const stderr = io.stderr ?? ((text: string) => console.error(text));
  const env = io.env ?? process.env;
  const cwd = io.cwd ?? process.cwd();
  const fetchImpl = io.fetchImpl ?? fetch;

  try {
    const command = parseArgs(argv);
    if (command.kind === "help") {
      stdout(HELP_TEXT);
      return 0;
    }
    if (command.kind === "version") {
      stdout(`weather-cli ${CLI_VERSION}`);
      return 0;
    }

    const config = loadConfig({ env, cwd, providerOverride: command.provider });
    const gateway = createGateway(config.provider, config.openWeatherApiKey, fetchImpl);
    const service = new GetWeather(gateway);
    const report = await service.execute(command.query, command.unit);
    stdout(renderReport(report));
    return 0;
  } catch (error) {
    if (error instanceof WeatherAppError) {
      stderr(renderError(error.message));
      if (error instanceof UsageError) {
        stderr(renderHint('Run "weather --help" for usage.'));
      }
      return error instanceof UsageError || error instanceof ConfigError ? 2 : 1;
    }
    const message = error instanceof Error ? error.message : String(error);
    stderr(renderError(`Unexpected error: ${message}`));
    return 1;
  }
}
