/**
 * Draws src/components/app/admin/charts/worldShapes.ts, the admin map's land and each country's point.
 * The shapes only change if Natural Earth's do, so its packages aren't dependencies of the site. To run it:
 *   npm install --prefix <a temp folder> world-atlas@2 topojson-client@3 d3-geo@3 i18n-iso-countries@7
 *   node scripts/world-map.mjs <that folder>
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const from = createRequire(resolve(process.argv[2] ?? '.', 'package.json'));
const load = (name) => import(pathToFileURL(from.resolve(name)).href);
const { geoNaturalEarth1, geoPath } = await load('d3-geo');
const { feature } = await load('topojson-client');
const iso = from('i18n-iso-countries');
const outlines = from('world-atlas/countries-110m.json');
const detailed = from('world-atlas/countries-50m.json');

const ANTARCTICA = '010';
const WIDTH = 800;
const shown = { type: 'FeatureCollection', features: feature(outlines, outlines.objects.countries).features.filter((f) => f.id !== ANTARCTICA) };
const projection = geoNaturalEarth1().fitWidth(WIDTH, shown);
const path = geoPath(projection).digits(1);
const flat = geoPath(projection);
const [[, top], [, bottom]] = path.bounds(shown);
projection.translate([projection.translate()[0], projection.translate()[1] - top]);

// Each country's circle goes in the middle of its largest piece, so France isn't pulled toward Guiana nor the
// US toward Alaska. Pieces are gathered by code first: Australia's outlying islands come as a second Australia.
const pieces = {};
for (const { id, geometry } of feature(detailed, detailed.objects.countries).features) {
  const code = id && id !== ANTARCTICA && iso.numericToAlpha2(id);
  if (!code) continue;
  for (const coordinates of geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) (pieces[code] ??= []).push({ type: 'Polygon', coordinates });
}
const points = {};
for (const [code, all] of Object.entries(pieces)) {
  const biggest = all.sort((a, b) => flat.area(b) - flat.area(a))[0];
  points[code] = flat.centroid(biggest).map((v) => Math.round(v * 10) / 10);
}
// Too small for these outlines: longitude and latitude by hand.
const SMALL = { GF: [-53.1, 3.9], GI: [-5.35, 36.1], GP: [-61.55, 16.25], MQ: [-61, 14.65], RE: [55.5, -21.1], TV: [179.2, -8.5], XK: [20.9, 42.6], YT: [45.15, -12.8] };
for (const [code, at] of Object.entries(SMALL)) points[code] ??= projection(at).map((v) => Math.round(v * 10) / 10);

// Tuvalu is a little past the outlines' right edge.
for (const at of Object.values(points)) at[0] = Math.min(Math.max(at[0], 2), WIDTH - 2);

const sorted = Object.keys(points).sort();
writeFileSync(
  new URL('../src/components/app/admin/charts/worldShapes.ts', import.meta.url),
  `/**
 * The admin map's shapes, drawn by scripts/world-map.mjs: don't edit by hand. Natural Earth's outlines
 * (public domain) in its own projection, without Antarctica.
 */
export const MAP_WIDTH = ${WIDTH};
export const MAP_HEIGHT = ${Math.ceil(bottom - top)};

/** Every country's outline, as one SVG path. */
export const LAND = '${path(shown)}';

/** Where each country's circle goes, by ISO code: the middle of its largest piece. */
export const COUNTRY_POINTS: Readonly<Record<string, readonly [number, number]>> = {
${sorted.map((c) => `  ${c}: [${points[c].join(', ')}],`).join('\n')}
};
`,
);
console.log(`${sorted.length} countries, ${Math.ceil(bottom - top)} high`);
