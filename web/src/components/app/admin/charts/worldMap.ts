/** Pure rules for the admin map: which countries get a circle, how big, and what's left off. */
import { countryName } from '../pulse';
import { COUNTRY_POINTS, MAP_HEIGHT, MAP_WIDTH } from './worldShapes';

export interface CountryCount {
  country: string;
  value: number;
}

export interface MapCircle extends CountryCount {
  name: string;
  /** Percent of the map's width and height. */
  x: number;
  y: number;
  /** The circle's width as a percent of the map's. */
  size: number;
}

/** The busiest country's circle, as a percent of the map's width. */
const LARGEST = 9;

export const placeName = (code: string) => (code === 'T1' ? 'Tor' : countryName(code));

/** One circle per country on the map, biggest first so smaller ones are drawn over it. Area, not width, shows the count. */
export function mapCircles(rows: CountryCount[]): MapCircle[] {
  const placed = rows.filter((r) => r.value > 0 && Object.hasOwn(COUNTRY_POINTS, r.country)).sort((a, b) => b.value - a.value);
  const max = placed[0]?.value ?? 1;
  return placed.map((r) => {
    const [x, y] = COUNTRY_POINTS[r.country]!;
    return { ...r, name: placeName(r.country), x: (x / MAP_WIDTH) * 100, y: (y / MAP_HEIGHT) * 100, size: LARGEST * Math.sqrt(r.value / max) };
  });
}

/** How many have no place on the map: no country known, or Tor. */
export const offMap = (rows: CountryCount[]) => rows.reduce((n, r) => (Object.hasOwn(COUNTRY_POINTS, r.country) ? n : n + r.value), 0);

/** The circle a pointer at (x, y) percent means: the smallest it's inside, else the nearest within `reach` (percent of the width). */
export function circleAt(circles: MapCircle[], x: number, y: number, reach: number): MapCircle | null {
  const ratio = MAP_HEIGHT / MAP_WIDTH;
  let best: { circle: MapCircle; inside: boolean; rank: number } | null = null;
  for (const circle of circles) {
    const distance = Math.hypot(circle.x - x, (circle.y - y) * ratio);
    const inside = distance <= circle.size / 2;
    if (!inside && distance > reach) continue;
    const rank = inside ? circle.size : distance;
    if (!best || (inside && !best.inside) || (inside === best.inside && rank < best.rank)) best = { circle, inside, rank };
  }
  return best?.circle ?? null;
}
