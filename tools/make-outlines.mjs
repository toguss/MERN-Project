// Generates one SVG outline per UN member state + a ready-to-paste countries.js
import fs from 'fs';
import { createRequire } from 'module';
import { feature } from 'topojson-client';
import { geoPath, geoAzimuthalEqualArea, geoCentroid, geoArea } from 'd3-geo';
import countries from 'i18n-iso-countries';

const require = createRequire(import.meta.url);
countries.registerLocale(require('i18n-iso-countries/langs/en.json'));
// 10m is the most detailed Natural Earth dataset
const topo10 = require('world-atlas/countries-10m.json');

const MIN_PIECE_PX = 35;   // biggest island must be at least this wide (frame is 400px)
const OUT_DIR = process.argv[2] || './outlines';

// The 193 UN member states (ISO 3166-1 alpha-2)
const UN_CODES = `AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI
CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR
GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA
LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE
NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO
ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW`
  .split(/\s+/);

// Shorter / friendlier display names
const NAMES = {
  BS: 'Bahamas', BO: 'Bolivia', BN: 'Brunei', CV: 'Cape Verde', CD: 'DR Congo', CG: 'Republic of the Congo',
  CI: "Ivory Coast", CZ: 'Czechia', SZ: 'Eswatini', FM: 'Micronesia', IR: 'Iran', KP: 'North Korea',
  KR: 'South Korea', LA: 'Laos', MD: 'Moldova', MK: 'North Macedonia', RU: 'Russia', KN: 'Saint Kitts and Nevis',
  LC: 'Saint Lucia', VC: 'Saint Vincent and the Grenadines', ST: 'Sao Tome and Principe', SY: 'Syria',
  TZ: 'Tanzania', TL: 'East Timor', TR: 'Turkey', VE: 'Venezuela', VN: 'Vietnam', GB: 'United Kingdom',
  US: 'United States', GM: 'Gambia', MM: 'Myanmar', PS: 'Palestine',
};

// Too small for the source data to give a recognisable shape: flag mode only
const FLAG_ONLY = new Set(['MC', 'NR', 'SM']);

// Draw only the main landmass (hides overseas territories and far-off islands)
const MAINLAND_ONLY = new Set(['FR', 'US', 'NO', 'ES', 'PT', 'NL', 'DK', 'GB', 'CL', 'EC']);

const polyArea = (coords) => geoArea({ type: 'Polygon', coordinates: coords });
const touchesDateLine = (coords) => coords[0].some(([lon]) => Math.abs(lon) > 179.9);

function prune(geometry, code) {
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const items = polys.map((coords) => {
    let area = polyArea(coords);
    if (area > 2 * Math.PI) {             // wound backwards: d3 would fill the whole globe
      coords = coords.map((ring) => [...ring].reverse());
      area = polyArea(coords);
    }
    return { coords, area };
  });
  const max = Math.max(...items.map((p) => p.area));
  const total = items.reduce((s, p) => s + p.area, 0);

  let keep;
  if (MAINLAND_ONLY.has(code)) {
    keep = items.filter((p) => p.area === max);
  } else if (max < total * 0.5) {
    keep = items;                         // island nation: keep every island
  } else {
    keep = items.filter(                  // mainland country: drop tiny far-off specks,
      (p) => p.area >= max * 0.005 ||     // but keep slivers cut off by the date line
             (p.area >= max * 0.0005 && touchesDateLine(p.coords))
    );
  }
  return { type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: keep.map((p) => p.coords) } };
}

// numeric ISO id -> feature. Some ids are shared (Australia and Ashmore & Cartier),
// so when there is a clash keep the bigger one.
function indexByCode(topo) {
  const map = {};
  for (const f of feature(topo, topo.objects.countries).features) {
    const a2 = f.id ? countries.numericToAlpha2(f.id) : undefined;
    if (!a2) continue;
    if (!map[a2] || geoArea(f) > geoArea(map[a2])) map[a2] = f;
  }
  return map;
}
const byCode = indexByCode(topo10);
const pick = (code) => byCode[code];

fs.mkdirSync(OUT_DIR, { recursive: true });
const entries = [];

for (const code of UN_CODES) {
  const name = NAMES[code] || countries.getName(code, 'en', { select: 'alias' }) || code;
  const f = pick(code);
  if (FLAG_ONLY.has(code)) { entries.push({ code, name, outline: false }); continue; }
  if (!f) { console.log('NO SHAPE:', code, name); entries.push({ code, name, outline: false }); continue; }

  const shape = prune(f.geometry, code);
  const [lon, lat] = geoCentroid(shape);
  const projection = geoAzimuthalEqualArea().rotate([-lon, -lat]).fitExtent([[12, 12], [388, 288]], shape);
  const path = geoPath(projection).digits(2);
  const d = path(shape);

  // size on screen of the biggest piece; if it is a speck, the outline is useless as a quiz question
  const biggest = shape.geometry.coordinates
    .map((c) => ({ c, a: polyArea(c) })).sort((x, y) => y.a - x.a)[0].c;
  const [[x0, y0], [x1, y1]] = path.bounds({ type: 'Polygon', coordinates: biggest });
  if (Math.max(x1 - x0, y1 - y0) < MIN_PIECE_PX) {
    console.log('TOO SMALL (flag-only):', code, name);
    entries.push({ code, name, outline: false });
    continue;
  }
  if (!d) { console.log('EMPTY PATH:', code, name); entries.push({ code, name, outline: false }); continue; }

  fs.writeFileSync(
    `${OUT_DIR}/${code.toLowerCase()}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">` +
    `<path d="${d}" fill="#4a90d9" stroke="#1d3f66" stroke-width="1" stroke-linejoin="round"/></svg>`
  );
  entries.push({ code, name, outline: true });
}

const lines = entries.map((e) => `  { code: '${e.code}', name: ${JSON.stringify(e.name)}${e.outline ? ', outline: true' : ''} },`);
fs.writeFileSync('countries.generated.js', 'export const COUNTRIES = [\n' + lines.join('\n') + '\n];\n');
console.log('UN codes:', UN_CODES.length, '| unique:', new Set(UN_CODES).size, '| outlines:', entries.filter((e) => e.outline).length);
