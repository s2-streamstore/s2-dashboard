import type { Meta, StoryObj } from '@storybook/react-vite';
import type { DashboardSlots } from '@s2-dev/dashboard';
import { View } from '../../../lite/src/app';
import { MockDashboard } from '../MockDashboard';
import { argTypes, type StoryArgs, viewport } from './args';

function Placeholder({ label }: { label: string }) {
  return (
    <div className="text-muted-foreground border-border flex h-48 items-center justify-center rounded-md border border-dashed text-sm">
      {label} (provided by s2.dev)
    </div>
  );
}

const SLOTS: DashboardSlots = {
  BasinMetrics: ({ basinId }) => (
    <Placeholder label={`Metrics for ${basinId}`} />
  ),
  PrivateConnectivity: () => <Placeholder label="Private connectivity" />,
};

/**
 * The split view with s2.dev's tab slots filled, at s2.dev's widths. s2.dev's
 * own shell and CSS are not included; check those in its Vercel preview.
 */
const meta: Meta<StoryArgs> = {
  title: 'Cloud slots',
  args: {
    path: '/dashboard/basins/analytics-prod',
    state: 'ready',
    delayMs: 0,
  },
  argTypes,
  globals: viewport('w1920'),
  render: ({ path, state }) => (
    <MockDashboard path={path} loading={state === 'loading'} slots={SLOTS}>
      {(route) => (
        <main className="w-full p-4">
          <View view={route.view} />
        </main>
      )}
    </MockDashboard>
  ),
};

export default meta;
type Story = StoryObj<StoryArgs>;

export const Split: Story = {};
export const Split1440: Story = {
  name: 'Split at 1440px',
  globals: viewport('w1440'),
};
