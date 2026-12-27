/** Expected application errors with user-facing messages. */

export class WeatherAppError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class UsageError extends WeatherAppError {}

export class ConfigError extends WeatherAppError {}

export class LocationNotFoundError extends WeatherAppError {}

export class ProviderError extends WeatherAppError {
  readonly status: number | null;

  constructor(message: string, status: number | null = null, options?: ErrorOptions) {
    super(message, options);
    this.status = status;
  }
}
