import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { View } from '../../../lite/src/app';
import { MockDashboard } from '../MockDashboard';
import { argTypes, type StoryArgs, viewport } from './args';

/** The lite app's views at lite's widths, against fixture data. */
const meta: Meta<StoryArgs> = {
  title: 'Lite',
  args: { path: '/dashboard/basins', state: 'ready', delayMs: 0 },
  argTypes,
  render: ({ path, state }) => (
    <MockDashboard path={path} loading={state === 'loading'}>
      {(route) => (
        <main className="mx-auto w-full max-w-screen-2xl p-4">
          <View view={route.view} />
        </main>
      )}
    </MockDashboard>
  ),
};

export default meta;
type Story = StoryObj<StoryArgs>;

const SPLIT = '/dashboard/basins/analytics-prod';

export const Basins: Story = {};
export const BasinsEmpty: Story = { args: { state: 'empty' } };
export const BasinsLoading: Story = { args: { state: 'loading' } };
export const BasinsError: Story = { args: { state: 'error' } };
export const BasinsNarrow: Story = { globals: viewport('narrow') };

export const Split: Story = { args: { path: SPLIT } };
export const Split1280: Story = {
  name: 'Split at 1280px',
  args: { path: SPLIT },
  globals: viewport('w1280'),
};
export const Split1920: Story = {
  name: 'Split at 1920px',
  args: { path: SPLIT },
  globals: viewport('w1920'),
};
export const SplitEmptyBasin: Story = {
  args: { path: '/dashboard/basins/scratch-pad' },
};
export const SplitManyStreams: Story = {
  args: { path: '/dashboard/basins/iot-telemetry-eu-central' },
};
/** Every response takes 800ms; click between basins to watch the fades. */
export const SplitSlowNetwork: Story = { args: { path: SPLIT, delayMs: 800 } };
export const StreamsNarrow: Story = {
  args: { path: SPLIT },
  globals: viewport('narrow'),
};
export const SplitLight: Story = {
  args: { path: SPLIT },
  globals: { theme: 'light' },
};

export const CreateBasinDialog: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: /create basin/i })
    );
    await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
  },
};

export const CreateStreamDialog: Story = {
  args: { path: SPLIT },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: /create stream/i })
    );
    await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
  },
};
