/** Pure terminal formatting for weather reports and errors. */

import chalk from "chalk";

import { formatTemperature, type WeatherReport } from "../domain/weather.ts";
import { describeWeatherCode } from "../domain/weather-codes.ts";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function formatDay(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate.slice(5);
  }
  const dayName = DAY_NAMES[date.getUTCDay()] ?? "";
  return `${dayName} ${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function renderReport(report: WeatherReport): string {
  const lines: string[] = [];
  const place =
    report.location.country.length > 0 && report.location.country !== report.location.countryCode
      ? `${report.location.name}, ${report.location.country}`
      : report.location.name;

  lines.push(`${chalk.bold.cyan(`\ud83d\udccd ${place}`)} ${chalk.dim(`\u00b7 ${report.provider}`)}`);
  lines.push("");

  const condition = report.condition;
  lines.push(
    `  ${condition.icon}  ${chalk.bold.white(formatTemperature(report.temperature, report.unit))}  ${chalk.cyan(condition.label)}`,
  );

  const extras: string[] = [];
  if (report.apparentTemperature !== null) {
    extras.push(`Feels like ${formatTemperature(report.apparentTemperature, report.unit)}`);
  }
  if (report.humidity !== null) {
    extras.push(`Humidity ${Math.round(report.humidity)}%`);
  }
  if (report.windSpeedKmh !== null) {
    extras.push(`Wind ${report.windSpeedKmh.toFixed(1)} km/h`);
  }
  if (extras.length > 0) {
    lines.push(chalk.dim(`     ${extras.join("  \u00b7  ")}`));
  }

  if (report.daily.length > 0) {
    lines.push("");
    lines.push(chalk.bold("  5-day forecast"));
    for (const day of report.daily) {
      const description = describeWeatherCode(day.weatherCode, true);
      const range = `${formatTemperature(day.temperatureMin, report.unit)} / ${formatTemperature(day.temperatureMax, report.unit)}`;
      lines.push(
        `  ${chalk.dim(formatDay(day.date))}  ${description.icon}  ${description.label.padEnd(22)} ${chalk.white(range)}`,
      );
    }
  }

  return lines.join("\n");
}

export function renderError(message: string): string {
  return `${chalk.bold.red("Error:")} ${message}`;
}

export function renderHint(message: string): string {
  return chalk.dim(message);
}
