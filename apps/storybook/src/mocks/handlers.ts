import { delay, http, HttpResponse, passthrough } from 'msw';
import {
  BASIN_CONFIG,
  BASINS,
  type BasinFixture,
  paginate,
  SERVER_INFO,
  STREAM_CONFIG,
  STREAMS,
  type StreamFixture,
} from './fixtures';

export type FixtureState = 'ready' | 'loading' | 'empty' | 'error';

export interface Scenario {
  state: FixtureState;
  /** Added before client creation; use it to watch loading and fade transitions. */
  delayMs: number;
}

interface Fixtures extends Scenario {
  basins: BasinFixture[];
  streams: Record<string, StreamFixture[]>;
}

let current: Fixtures;

/** Each request keeps the fixtures it started with, even across a story switch. */
export function resetScenario(next: Scenario, basinId?: string): void {
  const empty = next.state === 'empty';
  const basins = empty && !basinId ? [] : structuredClone(BASINS);
  const streams: Record<string, StreamFixture[]> = {};
  for (const { name } of basins) {
    streams[name] =
      empty && name === basinId ? [] : structuredClone(STREAMS[name] ?? []);
  }
  current = { ...next, basins, streams };
}

// Delay before the SDK starts its timeout. An obsolete action must not
// resume: even a rejected request can show a toast in the next story.
export function scenarioTokenProvider() {
  const scenario = current;
  return async (): Promise<string> => {
    if (scenario.delayMs) await delay(scenario.delayMs);
    if (scenario !== current || scenario.state === 'loading') {
      return new Promise<string>(() => {});
    }
    return 'storybook';
  };
}

function gate(): Fixtures | Response {
  const scenario = current;
  if (scenario.state === 'error') {
    return HttpResponse.json(
      { code: 'storybook', message: 'Synthetic Storybook failure' },
      { status: 500 }
    );
  }
  return scenario;
}

const notFound = (what: string) =>
  HttpResponse.json(
    { code: 'not_found', message: `${what} not found` },
    { status: 404 }
  );

const conflict = (what: string) =>
  HttpResponse.json(
    { code: 'resource_already_exists', message: `${what} already exists` },
    { status: 409 }
  );

function basinStreams(
  { streams }: Fixtures,
  request: Request
): StreamFixture[] | undefined {
  const name = request.headers.get('s2-basin');
  return name ? streams[name] : undefined;
}

function isPreviewAsset(request: Request): boolean {
  const url = new URL(request.url);
  return (
    request.method === 'GET' &&
    (url.origin !== location.origin ||
      ['/index.json', '/project.json', '/favicon.ico'].includes(url.pathname) ||
      /^\/(?:assets|sb-[^/]+|@vite|@id|@fs|node_modules|src|\.storybook|virtual:)/.test(
        url.pathname
      ))
  );
}

/*
 * The mock host points both S2 endpoints at the Storybook origin, as s2-lite
 * does, so the real SDK and dashboard API code run against these handlers.
 */
export const handlers = [
  http.get('/dashboard/config.json', () => HttpResponse.json(SERVER_INFO)),

  http.get('/v1/basins', async ({ request }) => {
    const data = gate();
    if (data instanceof Response) return data;
    const page = paginate(data.basins, new URL(request.url), (b) => b.name);
    return HttpResponse.json({ basins: page.items, has_more: page.hasMore });
  }),

  http.post('/v1/basins', async ({ request }) => {
    const data = gate();
    if (data instanceof Response) return data;
    const { basin } = (await request.json()) as { basin: string };
    if (data.basins.some((b) => b.name === basin)) return conflict('Basin');
    const created: BasinFixture = {
      name: basin,
      location: null,
      created_at: new Date().toISOString(),
      deleted_at: null,
      state: 'active',
    };
    data.basins = [...data.basins, created].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    data.streams[basin] = [];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.get('/v1/basins/:basin', async ({ params }) => {
    const data = gate();
    if (data instanceof Response) return data;
    return data.basins.some((b) => b.name === params.basin)
      ? HttpResponse.json(BASIN_CONFIG)
      : notFound('Basin');
  }),

  http.delete('/v1/basins/:basin', async ({ params }) => {
    const data = gate();
    if (data instanceof Response) return data;
    data.basins = data.basins.filter((b) => b.name !== params.basin);
    return new HttpResponse(null, { status: 202 });
  }),

  http.get('/v1/streams', async ({ request }) => {
    const data = gate();
    if (data instanceof Response) return data;
    const list = basinStreams(data, request);
    if (!list) return notFound('Basin');
    const page = paginate(list, new URL(request.url), (s) => s.name);
    return HttpResponse.json({ streams: page.items, has_more: page.hasMore });
  }),

  http.post('/v1/streams', async ({ request }) => {
    const data = gate();
    if (data instanceof Response) return data;
    const list = basinStreams(data, request);
    if (!list) return notFound('Basin');
    const { stream } = (await request.json()) as { stream: string };
    if (list.some((s) => s.name === stream)) return conflict('Stream');
    const created: StreamFixture = {
      name: stream,
      created_at: new Date().toISOString(),
      deleted_at: null,
      cipher: null,
    };
    list.push(created);
    list.sort((a, b) => a.name.localeCompare(b.name));
    return HttpResponse.json(created, { status: 201 });
  }),

  http.get('/v1/streams/:stream/records/tail', async ({ request, params }) => {
    const data = gate();
    if (data instanceof Response) return data;
    const found = basinStreams(data, request)?.find(
      (s) => s.name === params.stream
    );
    if (!found) return notFound('Stream');
    return HttpResponse.json({
      tail: { seq_num: 42, timestamp: Date.now() - 5 * 60_000 },
    });
  }),

  http.get('/v1/streams/:stream', async ({ request, params }) => {
    const data = gate();
    if (data instanceof Response) return data;
    const found = basinStreams(data, request)?.some(
      (s) => s.name === params.stream
    );
    return found ? HttpResponse.json(STREAM_CONFIG) : notFound('Stream');
  }),

  http.delete('/v1/streams/:stream', async ({ request, params }) => {
    const data = gate();
    if (data instanceof Response) return data;
    const name = request.headers.get('s2-basin');
    if (!name || !data.streams[name]) return notFound('Basin');
    data.streams[name] = data.streams[name].filter(
      (s) => s.name !== params.stream
    );
    return new HttpResponse(null, { status: 202 });
  }),

  http.get('*', ({ request }) => {
    if (isPreviewAsset(request)) return passthrough();
  }),
  http.all('*', () => HttpResponse.error()),
];
