import { expect, it, vi } from 'vitest';
import {
  handlers,
  resetScenario,
  scenarioTokenProvider,
} from '../apps/storybook/src/mocks/handlers';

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

it('does not dispatch delayed writes or their toasts after changing stories', async () => {
  vi.useFakeTimers();
  try {
    resetScenario({ state: 'ready', delayMs: 800 });
    const getToken = scenarioTokenProvider();
    const submit = vi.fn();
    void getToken().then(submit);
    await vi.advanceTimersByTimeAsync(100);
    resetScenario({ state: 'ready', delayMs: 0 });
    await vi.advanceTimersByTimeAsync(800);
    expect(submit).not.toHaveBeenCalled();
    await expect(scenarioTokenProvider()()).resolves.toBe('storybook');
  } finally {
    vi.useRealTimers();
  }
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
