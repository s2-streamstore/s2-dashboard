import type { FixtureState } from '../mocks/handlers';

export interface StoryArgs {
  path: string;
  state: FixtureState;
  delayMs: number;
}

export const argTypes = {
  path: { control: 'text' },
  state: {
    control: 'inline-radio',
    options: ['ready', 'empty', 'loading', 'error'],
  },
  delayMs: { control: { type: 'number', min: 0, step: 100 } },
} as const;

export const viewport = (value: string) => ({
  viewport: { value, isRotated: false },
});
