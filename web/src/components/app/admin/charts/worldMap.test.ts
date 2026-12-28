import { describe, expect, it } from 'vitest';
import { circleAt, mapCircles, offMap, placeName } from './worldMap';
import { COUNTRY_POINTS, MAP_HEIGHT, MAP_WIDTH } from './worldShapes';

const rows = [
  { country: 'GB', value: 100 },
  { country: 'US', value: 400 },
  { country: 'HK', value: 4 },
  { country: 'T1', value: 2 },
  { country: '??', value: 5 },
];

describe('the admin map', () => {
  it('has a point inside the map for every country, small ones included', () => {
    for (const code of ['HK', 'SG', 'MT', 'BH', 'PS', 'XK', 'GF', 'TV', 'MU']) expect(COUNTRY_POINTS, code).toHaveProperty(code);
    for (const [code, [x, y]] of Object.entries(COUNTRY_POINTS)) {
      expect(x >= 0 && x <= MAP_WIDTH && y >= 0 && y <= MAP_HEIGHT, code).toBe(true);
    }
  });

  it('puts Australia on the mainland, not on its outlying islands', () => {
    const [x, y] = COUNTRY_POINTS.AU!;
    const [, timor] = COUNTRY_POINTS.TL!;
    expect(y - timor).toBeGreaterThan(30);
    expect(x).toBeGreaterThan(COUNTRY_POINTS.ID![0]);
  });

  it('draws the busiest first, with area in proportion to the count', () => {
    const circles = mapCircles(rows);
    expect(circles.map((c) => c.country)).toEqual(['US', 'GB', 'HK']);
    expect(circles[1]!.size / circles[0]!.size).toBeCloseTo(0.5);
    expect(circles[2]!.size / circles[0]!.size).toBeCloseTo(0.1);
    // The US is left of the UK, and Hong Kong right of both.
    expect(circles[0]!.x).toBeLessThan(circles[1]!.x);
    expect(circles[2]!.x).toBeGreaterThan(circles[1]!.x);
    expect(mapCircles([])).toEqual([]);
  });

  it('counts what has no place on the map, and names it', () => {
    expect(offMap(rows)).toBe(7);
    expect(placeName('T1')).toBe('Tor');
    expect(placeName('??')).toBe('Unknown');
    expect(placeName('GB')).toBe('United Kingdom');
  });

  it('picks the smallest circle under the pointer, else the nearest within reach', () => {
    const circle = (country: string, x: number, size: number) => ({ country, name: country, value: 1, x, y: 50, size });
    const circles = [circle('BIG', 50, 20), circle('SMALL', 52, 2), circle('FAR', 80, 1)];
    expect(circleAt(circles, 52, 50, 2)?.country).toBe('SMALL');
    expect(circleAt(circles, 45, 50, 2)?.country).toBe('BIG');
    expect(circleAt(circles, 78.5, 50, 2)?.country).toBe('FAR');
    expect(circleAt(circles, 70, 50, 2)).toBeNull();
  });
});
