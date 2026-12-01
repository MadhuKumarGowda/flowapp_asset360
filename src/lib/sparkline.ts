import type { TrendPoint } from '../services/AssetDataService';

/** Builds an SVG path ("M x y L x y ...") that fits the points into a width x height box. */
export function buildSparklinePath(points: TrendPoint[], width: number, height: number): string {
  if (points.length < 2) return '';
  const firstTime = points[0].timestamp;
  const timeSpan = points[points.length - 1].timestamp - firstTime || 1;
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const valueSpan = max - min;

  return points
    .map((point, index) => {
      const x = ((point.timestamp - firstTime) / timeSpan) * width;
      const y = valueSpan === 0 ? height / 2 : height - ((point.value - min) / valueSpan) * height;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
}
