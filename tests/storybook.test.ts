import { expect, it, vi } from 'vitest';
import { handlers, resetScenario } from '../apps/storybook/src/mocks/handlers';

async function request(path: string, init?: RequestInit) {
  const request = new Request(new URL(path, location.origin), init);
  for (const handler of handlers) {
    const result = await handler.run({
      request,
      requestId: crypto.randomUUID(),
    });
    if (result?.response) return result.response;
  }
  throw new Error(`No response for ${path}`);
}

it('isolates pending deletes from the next story', async () => {
  vi.useFakeTimers();
  try {
    resetScenario({ state: 'ready', delayMs: 800 });
    const pending = request('/v1/basins/analytics-prod', { method: 'DELETE' });
    await vi.advanceTimersByTimeAsync(100);
    resetScenario({ state: 'ready', delayMs: 0 });
    await vi.advanceTimersByTimeAsync(700);
    expect((await pending).status).toBe(202);
  } finally {
    vi.useRealTimers();
  }
  expect((await request('/v1/basins/analytics-prod')).status).toBe(200);
});

it('lists streams for every basin shown in the ready story', async () => {
  resetScenario({ state: 'ready', delayMs: 0 });
  const { basins } = await (await request('/v1/basins')).json();
  for (const { name } of basins) {
    const response = await request('/v1/streams', {
      headers: { 's2-basin': name },
    });
    expect(response.status, name).toBe(200);
  }
});
