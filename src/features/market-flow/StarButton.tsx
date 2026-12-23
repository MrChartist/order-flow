import { StarIcon } from '@/assets/svg/icons';
import { toggleStar, useWatchlist } from './watchlist';

/** Keeps a name on the watchlist, or takes it off. */
export function StarButton({ symbol, size = 16 }: { symbol: string; size?: number }) {
  const on = useWatchlist().has(symbol);
  return (
    <button type="button" className={`mf-star${on ? ' is-on' : ''}`} aria-pressed={on} aria-label={`${symbol} on the watchlist`} title={on ? 'Remove from watchlist' : 'Add to watchlist'}
      onClick={event => { event.stopPropagation(); toggleStar(symbol); }}>
      <StarIcon size={size} weight={on ? 'fill' : 'regular'} aria-hidden="true" />
    </button>
  );
}
