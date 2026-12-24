/** Frozen "now" for every story, so relative times never drift. */
export const PREVIEW_NOW = '2026-10-14T18:22:00.000Z';

const ago = (minutes: number): string =>
  new Date(Date.parse(PREVIEW_NOW) - minutes * 60_000).toISOString();

const HOUR = 60;
const DAY = 24 * HOUR;

export interface BasinFixture {
  name: string;
  location: string | null;
  created_at: string;
  deleted_at: string | null;
  state: 'active' | 'creating' | 'deleting';
}

export interface StreamFixture {
  name: string;
  created_at: string;
  deleted_at: string | null;
  cipher: null;
}

const basin = (
  name: string,
  minutesAgo: number,
  state: BasinFixture['state'] = 'active'
): BasinFixture => ({
  name,
  location: null,
  created_at: ago(minutesAgo),
  deleted_at: state === 'deleting' ? ago(1) : null,
  state,
});

const stream = (
  name: string,
  minutesAgo: number,
  deleting = false
): StreamFixture => ({
  name,
  created_at: ago(minutesAgo),
  deleted_at: deleting ? ago(1) : null,
  cipher: null,
});

export const BASINS: BasinFixture[] = [
  basin('analytics-prod', 12 * DAY),
  basin('analytics-staging', 3 * HOUR),
  basin('billing-events', 44),
  basin('iot-telemetry-eu-central', 40 * DAY),
  basin('new-basin', 0, 'creating'),
  basin('old-experiments', 90 * DAY, 'deleting'),
  basin('scratch-pad', 2 * DAY),
];

export const STREAMS: Record<string, StreamFixture[]> = {
  'analytics-prod': [
    stream('checkout/completed', 11 * DAY),
    stream('checkout/started', 11 * DAY),
    stream('clicks', 12 * DAY),
    stream('experiments/homepage-hero', 5 * HOUR),
    stream('experiments/pricing-table', 20),
    stream('page-views', 12 * DAY),
    stream('sessions', 12 * DAY),
    stream('signups', 9 * DAY),
    stream('tmp/backfill-2026-09', 2 * DAY, true),
  ],
  'analytics-staging': [
    stream('clicks', 3 * HOUR),
    stream('page-views', 3 * HOUR),
  ],
  'billing-events': [
    stream('invoices', 44),
    stream('payments', 43),
    stream('refunds', 2),
  ],
  'iot-telemetry-eu-central': Array.from({ length: 30 }, (_, i) =>
    stream(`devices/sensor-${String(i + 1).padStart(3, '0')}`, 40 * DAY - i)
  ),
  'scratch-pad': [],
};

export const BASIN_CONFIG = {
  default_stream_config: null,
  stream_cipher: null,
  create_stream_on_append: false,
  create_stream_on_read: false,
};

export const STREAM_CONFIG = {
  storage_class: 'express',
  retention_policy: { age: 7 * 24 * 60 * 60 },
  timestamping: { mode: 'client-prefer', uncapped: false },
  delete_on_empty: { min_age_secs: 0 },
};

export const SERVER_INFO = {
  version: '0.60.0',
  started_at: ago(2 * HOUR),
  store: { kind: 'memory' },
  wal: null,
  path: '',
  flush_interval_ms: 5,
  tls: 'none',
  port: 80,
  cors: true,
  init_file: null,
  append_inflight_bytes: 134217728,
};

/** Prefix filter and `start_after` cursor over fixture order, like s2-lite. */
export function paginate<T>(
  items: T[],
  url: URL,
  nameOf: (item: T) => string
): { items: T[]; hasMore: boolean } {
  const prefix = url.searchParams.get('prefix') ?? '';
  const startAfter = url.searchParams.get('start_after') ?? '';
  const limit = Number(url.searchParams.get('limit')) || 1000;
  const matching = items.filter((item) => nameOf(item).startsWith(prefix));
  const start = startAfter
    ? matching.findIndex((item) => nameOf(item) === startAfter) + 1
    : 0;
  return {
    items: matching.slice(start, start + limit),
    hasMore: matching.length > start + limit,
  };
}
