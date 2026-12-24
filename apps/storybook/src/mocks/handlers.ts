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
  /** Added to every response; use it to watch loading and fade transitions. */
  delayMs: number;
}

let scenario: Scenario = { state: 'ready', delayMs: 0 };
let basins: BasinFixture[] = [];
let streams: Record<string, StreamFixture[]> = {};

/** Fresh fixtures per story, so creates and deletes don't leak between them. */
export function resetScenario(next: Scenario, basinId?: string): void {
  scenario = next;
  basins = structuredClone(BASINS);
  streams = structuredClone(STREAMS);
  if (next.state === 'empty') {
    if (basinId) {
      streams[basinId] = [];
    } else {
      basins = [];
      streams = {};
    }
  }
}

async function gate(): Promise<Response | null> {
  if (scenario.state === 'loading') await delay('infinite');
  await delay(scenario.delayMs);
  if (scenario.state === 'error') {
    return HttpResponse.json(
      { code: 'storybook', message: 'Synthetic Storybook failure' },
      { status: 500 }
    );
  }
  return null;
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

function basinStreams(request: Request): StreamFixture[] | undefined {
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
    const blocked = await gate();
    if (blocked) return blocked;
    const page = paginate(basins, new URL(request.url), (b) => b.name);
    return HttpResponse.json({ basins: page.items, has_more: page.hasMore });
  }),

  http.post('/v1/basins', async ({ request }) => {
    const blocked = await gate();
    if (blocked) return blocked;
    const { basin } = (await request.json()) as { basin: string };
    if (basins.some((b) => b.name === basin)) return conflict('Basin');
    const created: BasinFixture = {
      name: basin,
      location: null,
      created_at: new Date().toISOString(),
      deleted_at: null,
      state: 'active',
    };
    basins = [...basins, created].sort((a, b) => a.name.localeCompare(b.name));
    streams[basin] = [];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.get('/v1/basins/:basin', async ({ params }) => {
    const blocked = await gate();
    if (blocked) return blocked;
    return basins.some((b) => b.name === params.basin)
      ? HttpResponse.json(BASIN_CONFIG)
      : notFound('Basin');
  }),

  http.delete('/v1/basins/:basin', async ({ params }) => {
    const blocked = await gate();
    if (blocked) return blocked;
    basins = basins.filter((b) => b.name !== params.basin);
    return new HttpResponse(null, { status: 202 });
  }),

  http.get('/v1/streams', async ({ request }) => {
    const blocked = await gate();
    if (blocked) return blocked;
    const list = basinStreams(request);
    if (!list) return notFound('Basin');
    const page = paginate(list, new URL(request.url), (s) => s.name);
    return HttpResponse.json({ streams: page.items, has_more: page.hasMore });
  }),

  http.post('/v1/streams', async ({ request }) => {
    const blocked = await gate();
    if (blocked) return blocked;
    const list = basinStreams(request);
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
    const blocked = await gate();
    if (blocked) return blocked;
    const found = basinStreams(request)?.find((s) => s.name === params.stream);
    if (!found) return notFound('Stream');
    return HttpResponse.json({
      tail: { seq_num: 42, timestamp: Date.now() - 5 * 60_000 },
    });
  }),

  http.get('/v1/streams/:stream', async ({ request, params }) => {
    const blocked = await gate();
    if (blocked) return blocked;
    const found = basinStreams(request)?.some((s) => s.name === params.stream);
    return found ? HttpResponse.json(STREAM_CONFIG) : notFound('Stream');
  }),

  http.delete('/v1/streams/:stream', async ({ request, params }) => {
    const blocked = await gate();
    if (blocked) return blocked;
    const name = request.headers.get('s2-basin');
    if (!name || !streams[name]) return notFound('Basin');
    streams[name] = streams[name].filter((s) => s.name !== params.stream);
    return new HttpResponse(null, { status: 202 });
  }),

  http.get('*', ({ request }) => {
    if (isPreviewAsset(request)) return passthrough();
  }),
  http.all('*', () => HttpResponse.error()),
];
