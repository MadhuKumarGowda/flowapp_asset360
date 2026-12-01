import { describe, expect, it } from 'vitest';

import { buildSparklinePath } from './sparkline';

describe(buildSparklinePath.name, () => {
  it('returns an empty path for fewer than two points', () => {
    expect(buildSparklinePath([], 100, 20)).toBe('');
    expect(buildSparklinePath([{ timestamp: 1, value: 5 }], 100, 20)).toBe('');
  });

  it('scales points into the box with the max at the top', () => {
    // Arrange
    const points = [
      { timestamp: 0, value: 0 },
      { timestamp: 10, value: 10 },
    ];

    // Act
    const path = buildSparklinePath(points, 100, 20);

    // Assert
    expect(path).toBe('M0.00 20.00 L100.00 0.00');
  });

  it('draws a flat line at mid height when all values are equal', () => {
    const points = [
      { timestamp: 0, value: 3 },
      { timestamp: 10, value: 3 },
    ];

    expect(buildSparklinePath(points, 100, 20)).toBe('M0.00 10.00 L100.00 10.00');
  });
});
