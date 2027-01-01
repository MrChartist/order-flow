import { clockOf } from '../market-flow/marketFlowModel';

/** Figures as the desk writes them: lots, never grouped, short once they are long. */
export function compact(value: number): string {
  const size = Math.abs(value);
  const text = size >= 1e7 ? `${trim(size / 1e7, 2)}Cr` : size >= 1e5 ? `${trim(size / 1e5, 2)}L` : size >= 1e4 ? `${trim(size / 1e3, 1)}k` : String(Math.round(size));
  return value < 0 && text !== '0' ? `−${text}` : text;
}
const trim = (value: number, digits: number) => value.toFixed(value >= 100 ? 0 : digits).replace(/\.0+$|(\.\d*?)0+$/, '$1');
export const signed = (value: number): string => (Math.round(value) > 0 ? `+${compact(value)}` : compact(value));
export const lotsOf = (units: number, lot: number): string => compact(units / lot);
export const signedLots = (units: number, lot: number): string => signed(units / lot);
/** Buys less sells as a share of the volume. */
export const deltaShare = (buy: number, sell: number): number => (buy + sell > 0 ? ((buy - sell) / (buy + sell)) * 100 : 0);
export const pct = (value: number, digits = 1): string => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(digits)}%`;
/** A price as the axis needs it: no paise when the rows are whole rupees. */
export const priceText = (price: number, step = 0): string => price.toFixed(step >= 1 && Number.isInteger(step) ? (Number.isInteger(Math.round(price * 100) / 100) ? 0 : 2) : 2);
const seconds = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
export const clockSeconds = (at: number) => seconds.format(at);
export const spanText = (at: number, minutes: number) => `${clockOf(at)}–${clockOf(at + minutes * 60_000)}`;
