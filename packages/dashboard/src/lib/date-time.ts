export function formatUTCDateTime(input: Date | string | number): string {
  return new Date(input).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'UTC',
    timeZoneName: 'short',
  });
}

export function formatUTCTimestamp(input: Date | string | number): string {
  const iso = new Date(input).toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}

export function formatUTCTime(input: Date | string | number): string {
  return new Date(input).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'UTC',
    timeZoneName: 'short',
  });
}

export function toUTCDateTimeValue(date: Date): string {
  return date.toISOString().slice(0, 16);
}

export function parseUTCTimestamp(value: string): Date | null {
  const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(
    value
  )
    ? `${value}Z`
    : value;
  const parsed = new Date(timestamp);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const plural = (n: number, unit: string): string =>
  `${n} ${unit}${n === 1 ? '' : 's'} ago`;

export function formatTimeAgo(
  input: Date | string | number,
  now: Date = new Date()
): string {
  const minutes = Math.floor(
    (now.getTime() - new Date(input).getTime()) / 60_000
  );
  if (minutes < 1) return 'just now';
  if (minutes < 60) return plural(minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return plural(hours, 'hour');
  return plural(Math.floor(hours / 24), 'day');
}
