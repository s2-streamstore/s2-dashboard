import type { Preview } from '@storybook/react-vite';
import MockDate from 'mockdate';
import { mswLoader } from 'msw-storybook-addon/csf3';
import { setupWorker } from 'msw/browser';
import { parseRoute } from '../../lite/src/router';
import { PREVIEW_NOW } from '../src/mocks/fixtures';
import { handlers, resetScenario } from '../src/mocks/handlers';
import '../src/styles.css';

const loadMsw = mswLoader(async () => {
  const worker = setupWorker(...handlers);
  await worker.start({ onUnhandledRequest: 'error', quiet: true });
  return worker;
});

const desktop = (width: number) => ({
  name: `${width}px`,
  styles: { width: `${width}px`, height: '900px' },
  type: 'desktop' as const,
});

let activeStory: string | undefined;

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    viewport: {
      options: {
        w1024: desktop(1024),
        w1280: desktop(1280),
        w1440: desktop(1440),
        w1920: desktop(1920),
        narrow: {
          name: 'Narrow (390px)',
          styles: { width: '390px', height: '844px' },
          type: 'mobile',
        },
      },
    },
  },
  initialGlobals: {
    viewport: { value: 'w1440', isRotated: false },
    theme: 'dark',
  },
  globalTypes: {
    theme: {
      description: 'Color theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: ['dark', 'light'],
        dynamicTitle: true,
      },
    },
  },
  loaders: [
    async (context) => {
      await loadMsw(context);
      if (!navigator.serviceWorker.controller) {
        // A newly installed worker may control the manager before this iframe.
        return new Promise<Record<string, never>>(() => location.reload());
      }
      return {};
    },
  ],
  beforeEach() {
    activeStory = undefined;
    return () => {
      activeStory = undefined;
      MockDate.reset();
    };
  },
  decorators: [
    (Story, context) => {
      const key = `${context.id}:${JSON.stringify(context.args)}`;
      if (activeStory !== key) {
        activeStory = key;
        MockDate.set(PREVIEW_NOW);
        localStorage.clear();
        resetScenario(
          {
            state: context.args.state ?? 'ready',
            delayMs: context.args.delayMs ?? 0,
          },
          parseRoute(context.args.path ?? '/dashboard/basins').basinId
        );
      }
      document.documentElement.classList.toggle(
        'dark',
        context.globals.theme !== 'light'
      );
      return <Story key={key} />;
    },
  ],
};

export default preview;
