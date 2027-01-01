/** The desk's colours as the stylesheet has them (flow-desk.css), read off for the canvas. */
export type Rgb = readonly [number, number, number];
export interface Inks {
  text: string; muted: string; surface: string; hair: string; grid: string;
  buy: string; sell: string; buyInk: string; sellInk: string;
  volume: string; average: string;
  /** Almost nothing waiting to the most waiting. */
  heat: Rgb[];
  font: string;
}

const HEAT_STEPS = 32;
const NAMES = ['text', 'muted', 'surface', 'hair', 'grid', 'buy', 'sell', 'buy-ink', 'sell-ink', 'volume', 'average', 'heat-0', 'heat-1', 'heat-2', 'heat-3', 'heat-4'] as const;

export function rgbOf(color: string): Rgb {
  const figures = color.match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number) ?? [];
  const [r = 128, g = 128, b = 128] = figures;
  return color.startsWith('color(') ? [r * 255, g * 255, b * 255] : [r, g, b];
}

/** Resolves every token on `host`: a custom property alone may still hold a colour-mix no canvas understands. */
export function readInks(host: HTMLElement): Inks {
  const probe = document.createElement('i');
  probe.style.display = 'none';
  host.append(probe);
  const read = {} as Record<typeof NAMES[number], string>;
  for (const name of NAMES) { probe.style.color = `var(--fd-${name}, rgb(128, 128, 128))`; read[name] = getComputedStyle(probe).color || 'rgb(128, 128, 128)'; }
  probe.remove();
  const stops = [0, 1, 2, 3, 4].map(n => rgbOf(read[`heat-${n}` as 'heat-0']));
  const heat = Array.from({ length: HEAT_STEPS }, (_, i) => {
    const at = (i / (HEAT_STEPS - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(at));
    return [0, 1, 2].map(c => Math.round(stops[k][c] + (stops[k + 1][c] - stops[k][c]) * (at - k))) as unknown as Rgb;
  });
  return {
    text: read.text, muted: read.muted, surface: read.surface, hair: read.hair, grid: read.grid, buy: read.buy, sell: read.sell, buyInk: read['buy-ink'], sellInk: read['sell-ink'],
    volume: read.volume, average: read.average, heat, font: getComputedStyle(host).fontFamily || 'sans-serif',
  };
}
