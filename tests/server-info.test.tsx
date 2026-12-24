import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from 'react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { ServerPage, type ServerInfo } from '../apps/lite/src/server-info';

const litePkg = JSON.parse(readFileSync('apps/lite/package.json', 'utf8')) as {
  version: string;
};
const sdkPkg = JSON.parse(
  readFileSync(
    'apps/lite/node_modules/@s2-dev/streamstore/package.json',
    'utf8'
  )
) as { version: string };

const sampleServerInfo: ServerInfo = {
  version: '0.60.0',
  started_at: '2026-12-24T19:21:53Z',
  store: { kind: 'memory' },
  wal: null,
  path: '',
  flush_interval_ms: 5,
  tls: 'none',
  port: 80,
  cors: true,
  init_file: null,
  append_inflight_bytes: 128 * 1024 * 1024,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it('renders s2-lite, dashboard, and TypeScript SDK versions with links', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => sampleServerInfo,
    }))
  );

  const dashboardVersion = litePkg.version;
  const sdkVersion = sdkPkg.version;
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <ServerPage />
    </QueryClientProvider>
  );

  const serverLink = await screen.findByRole('link', { name: '0.60.0' });
  expect(serverLink.getAttribute('href')).toBe(
    'https://github.com/s2-streamstore/s2/tree/s2-lite-v0.60.0'
  );

  const dashboardLink = screen.getByRole('link', { name: dashboardVersion });
  expect(dashboardLink.getAttribute('href')).toBe(
    `https://github.com/s2-streamstore/s2-dashboard/tree/v${dashboardVersion}`
  );
  expect(screen.getByText('Dashboard')).toBeTruthy();

  const sdkLink = screen.getByRole('link', { name: sdkVersion });
  expect(sdkLink.getAttribute('href')).toBe(
    `https://github.com/s2-streamstore/s2-sdk-typescript/tree/@s2-dev/streamstore@${sdkVersion}`
  );
  expect(screen.getByText('TypeScript SDK')).toBeTruthy();
  expect(sdkVersion).toMatch(/^\d+\.\d+\.\d+/);
});
