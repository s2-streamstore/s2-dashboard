import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';
import { mergeConfig } from 'vite';

const dashboardIndex = fileURLToPath(
  new URL('../../../packages/dashboard/src/index.ts', import.meta.url)
);

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  staticDirs: ['../public'],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },
  viteFinal: (base) =>
    mergeConfig(base, {
      plugins: [tailwindcss()],
      // Stories render the package source, so edits hot-reload without a build.
      resolve: {
        alias: [{ find: /^@s2-dev\/dashboard$/, replacement: dashboardIndex }],
      },
    }),
};

export default config;
