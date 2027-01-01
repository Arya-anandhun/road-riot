// The five islands far out at sea: where they are, and the landmark on each. Every one has a runway; no bridge goes there.
export interface Isle { name: string; theme: string; x: number; z: number; r: number; ground: number; /** these mark it on the map until you zoom in */ far: true; mark: string; what: string; hex?: string; carSpot?: number[] }
const isle = (name: string, theme: string, x: number, z: number, r: number, ground: number, mark: string, what: string): Isle => ({ name, theme, x, z, r, ground, far: true, mark, what });
export const FAR_ISLES: Isle[] = [
  isle('Candy Isle', 'candy', 11500, -4400, 480, 0xf3a6c6, 'Giant Birthday Cake', 'A cake as tall as a tower. Please do not eat it'),
  isle('Dino Isle', 'dino', 14200, 3400, 500, 0x7f9a4e, 'Long-neck Dino', 'A dinosaur as big as a ship'),
  isle('Funfair Isle', 'carnival', 8600, 8800, 500, 0x86b45c, 'Giant Wheel', 'The biggest wheel in the world'),
  isle('Treetop Isle', 'bigtree', 3200, -10000, 480, 0x5e8c40, 'The Great Tree', 'One tree, as tall as a skyscraper'),
  isle('Star Isle', 'star', -3200, 10200, 480, 0x66789a, 'The Big Ear', 'A huge dish that listens to the stars'),
];
