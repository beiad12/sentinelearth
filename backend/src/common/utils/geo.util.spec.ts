import { distanceKm } from './geo.util';

describe('distanceKm', () => {
  it('returns ~0 for the same point', () => {
    expect(distanceKm(35.6895, 139.6917, 35.6895, 139.6917)).toBeCloseTo(0, 5);
  });

  it('computes the known great-circle distance between Tokyo and San Francisco (~8280km)', () => {
    const distance = distanceKm(35.6895, 139.6917, 37.7749, -122.4194);
    expect(distance).toBeGreaterThan(8100);
    expect(distance).toBeLessThan(8400);
  });

  it('is symmetric', () => {
    const a = distanceKm(51.5074, -0.1278, 48.8566, 2.3522);
    const b = distanceKm(48.8566, 2.3522, 51.5074, -0.1278);
    expect(a).toBeCloseTo(b, 8);
  });
});
