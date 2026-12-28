// A simplified drawing of the land between Afambo and Addis Ababa, made from approximate town positions.
// It is not an official map, so it shows no borders.
export type Pt = [number, number]
/** Longitude and latitude to drawing units: 100 units for one degree. */
export const at = (lon: number, lat: number): Pt => [(lon - 38) * 98.3, (13 - lat) * 100]
export const PLACES = { afambo: at(41.68, 11.44), asayita: at(41.44, 11.56), dubti: at(41.08, 11.73), semera: at(41.0, 11.79), addis: at(38.74, 9.03) }
export type Place = keyof typeof PLACES
const smooth = (p: Pt[]) => p.slice(1).reduce((d, b, i) => { const a = p[i], z = p[i - 1] ?? a, c = p[i + 2] ?? b, k = 6, f = (n: number) => n.toFixed(2); return `${d}C${f(a[0] + (b[0] - z[0]) / k)} ${f(a[1] + (b[1] - z[1]) / k)} ${f(b[0] - (c[0] - a[0]) / k)} ${f(b[1] - (c[1] - a[1]) / k)} ${f(b[0])} ${f(b[1])}` }, `M${p[0][0].toFixed(2)} ${p[0][1].toFixed(2)}`)
/** The road, in the direction the record travels. */
export const ROAD_POINTS: Pt[] = [PLACES.afambo, at(41.57, 11.52), PLACES.asayita, at(41.26, 11.67), PLACES.dubti, PLACES.semera, at(40.88, 11.62), at(40.76, 11.42), at(40.74, 11.0), at(40.62, 10.55), at(40.63, 10.17), at(40.4, 9.65), at(40.17, 9.1), at(39.92, 8.92), at(39.55, 8.72), at(39.27, 8.56), at(39.0, 8.74), PLACES.addis]
export const ROAD = smooth(ROAD_POINTS)
export const RIVER = smooth([at(38.15, 9.0), at(38.4, 8.72), at(38.75, 8.42), at(39.1, 8.4), at(39.42, 8.5), at(39.85, 8.8), at(40.14, 8.96), at(40.24, 9.35), at(40.4, 9.8), at(40.72, 10.2), at(40.69, 10.7), at(40.84, 11.1), at(40.86, 11.45), at(40.99, 11.68), at(41.16, 11.66), at(41.32, 11.55), at(41.5, 11.47), at(41.62, 11.36), at(41.7, 11.24), at(41.78, 11.18)])
export const LAKE = smooth([at(41.72, 11.24), at(41.8, 11.22), at(41.85, 11.16), at(41.83, 11.09), at(41.79, 11.1), at(41.75, 11.07), at(41.7, 11.12), at(41.69, 11.19), at(41.72, 11.24)]) + 'Z'
export const PLAIN = smooth([at(40.99, 11.68), at(41.16, 11.66), at(41.32, 11.55), at(41.5, 11.47), at(41.62, 11.36)])
// The two escarpments, drawn as layers of paper that rise away from the Afar lowland.
const WEST: Pt[] = [[39.98, 15], [39.9, 13.4], [39.92, 12.5], [39.86, 11.7], [40.02, 11.0], [40.06, 10.3], [39.96, 9.75], [39.66, 9.36], [39.3, 9.08], [38.98, 8.78], [38.5, 8.35], [37.9, 7.6], [37.2, 6.4], [36, 4], [33, -2]]
const EAST: Pt[] = [[36, -2], [37.7, 4.5], [38.35, 6.4], [38.9, 7.5], [39.5, 8.08], [40.05, 8.5], [40.5, 8.95], [41.1, 9.3], [41.8, 9.5], [42.7, 9.72], [43.8, 9.95], [45, 10.2], [46.2, 10.42]]
export const LAYERS = 6
const layer = (l: Pt[], n: number, dx: number, dy: number, end: string) => smooth(l.map(([x, y], i) => { const w = Math.sin(i * 1.9 + n * .5) * .05 * (1 + n * .1); return at(x + dx * n + w, y + dy * n + w * .7) })) + end
export const HIGH_WEST = Array.from({ length: LAYERS }, (_, n) => layer(WEST, n, -.13, .06, 'L-3000 1500L-3000 -900Z'))
export const HIGH_EAST = Array.from({ length: LAYERS - 1 }, (_, n) => layer(EAST, n, .05, -.12, 'L3000 60L3000 1800L-400 1800Z'))
