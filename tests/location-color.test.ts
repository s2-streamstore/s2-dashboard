import { describe, expect, it } from 'vitest';
import { locationColorClass } from '../packages/dashboard/src/lib/location-color';

describe('locationColorClass', () => {
  it('matches the same region regardless of provider prefix or separator', () => {
    expect(locationColorClass('aws-us-east-1')).toBe(
      locationColorClass('aws:us-east-1')
    );
    expect(locationColorClass('aws-us-east-1')).toContain('text-[');
  });

  it('uses distinct colors for common regions', () => {
    const colors = new Set([
      locationColorClass('aws-us-east-1'),
      locationColorClass('aws-eu-north-1'),
      locationColorClass('aws-us-west-2'),
      locationColorClass('aws-eu-central-1'),
    ]);
    expect(colors.size).toBe(4);
  });

  it('falls back to muted text for missing locations', () => {
    expect(locationColorClass(null)).toBe('text-muted-foreground');
    expect(locationColorClass('  ')).toBe('text-muted-foreground');
  });

  it('colors unknown regions deterministically', () => {
    expect(locationColorClass('custom-region-a')).toBe(
      locationColorClass('custom-region-a')
    );
    expect(locationColorClass('custom-region-a')).not.toBe(
      'text-muted-foreground'
    );
  });
});
