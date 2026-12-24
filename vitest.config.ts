import { defineConfig } from 'vitest/config';
import { resolveLiteBuildVersions } from './apps/lite/build-versions';

const { dashboardVersion, sdkVersion } = resolveLiteBuildVersions();

export default defineConfig({
  define: {
    __DASHBOARD_VERSION__: JSON.stringify(dashboardVersion),
    __SDK_VERSION__: JSON.stringify(sdkVersion),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
  esbuild: { jsx: 'automatic' },
});
