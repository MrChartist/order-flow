import { useRef, useState } from 'react';
import { SlidersHorizontalIcon } from '@/assets/svg/icons';
import { useOutsideDismiss } from '@/components/common/useOutsideDismiss';
import { DEFAULT_PREFS, LAYERS, PANES, RATIOS, type DeskPrefs, type LayerKey, type PaneKey, type SetPrefs } from './deskPrefs';
import { isTimed } from './FlowCanvas';
import { MERGES } from './profile';
import { priceText } from './deskText';

const LAYER_TEXT: Record<LayerKey, string> = {
  profile: 'Volume profile at the side', value: 'Value area and POC', vwap: 'VWAP', bands: 'VWAP bands (1 and 2 deviations)', imbalances: 'Imbalances', zones: 'Stacked imbalance zones',
  big: 'Large trades', events: 'Absorption, sweeps, divergence…', walls: 'Large orders in the book', options: 'Option walls and gamma flip',
  developing: 'How the POC and value area moved', naked: 'POCs not traded again', before: 'Yesterday’s high, low, close, POC',
};
const PANE_TEXT: Record<PaneKey, string> = { volume: 'Volume by side', delta: 'Delta', cvd: 'Running delta (CVD)', sizes: 'Running delta, large and small trades', book: 'Balance of the order book', pace: 'Speed of the tape', figures: 'Figures for each bar' };
/** Layers that a mode has no place for are left out of its menu. */
const HIDDEN: Record<string, readonly LayerKey[]> = { depth: ['profile', 'value', 'developing', 'naked', 'vwap', 'bands', 'imbalances', 'zones', 'events'], candles: ['imbalances', 'walls'], footprint: ['walls'] };

/** What the chart draws, and how: one menu. */
export function DeskLayers({ prefs, set, band }: { prefs: DeskPrefs; set: SetPrefs; band: number }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useOutsideDismiss(open, panel, () => setOpen(false), { triggers: [trigger] });
  const { mode } = prefs;
  const timed = isTimed(mode);
  const rows = (merge: number) => `${priceText(merge * band, merge * band)} a row`;
  return (
    <span className="mf-layers">
      <button ref={trigger} type="button" className={`mf-btn${open ? ' is-on' : ''}`} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(held => !held)}><SlidersHorizontalIcon size={14} aria-hidden="true" />Layers</button>
      {open && (
        <div ref={panel} className="mf-layers__panel" role="dialog" aria-label="What the chart shows" onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); trigger.current?.focus(); } }}>
          {timed && (
            <fieldset>
              <legend>On the chart</legend>
              {LAYERS.filter(key => !HIDDEN[mode]?.includes(key)).map(key => (
                <label key={key}><input type="checkbox" checked={prefs.layers[key]} onChange={event => set({ layers: { ...prefs.layers, [key]: event.target.checked } })} />{LAYER_TEXT[key]}</label>
              ))}
            </fieldset>
          )}
          {timed && (
            <fieldset>
              <legend>Under the chart</legend>
              {PANES.map(key => (
                <label key={key}><input type="checkbox" checked={prefs.panes[mode].includes(key)}
                  onChange={event => set({ panes: { ...prefs.panes, [mode]: PANES.filter(item => (item === key ? event.target.checked : prefs.panes[mode].includes(item))) } })} />{PANE_TEXT[key]}</label>
              ))}
            </fieldset>
          )}
          <fieldset className="is-choices">
            <legend>How it is drawn</legend>
            {mode !== 'depth' && <label>Row height<select className="mf-field" value={prefs.merge} onChange={event => set({ merge: Number(event.target.value) })}><option value={0}>Fits the window</option>{MERGES.filter(merge => merge <= 50).map(merge => <option key={merge} value={merge}>{rows(merge)}</option>)}</select></label>}
            {mode === 'footprint' && <label>Imbalance from<select className="mf-field" value={prefs.ratio} onChange={event => set({ ratio: Number(event.target.value) })}>{RATIOS.map(ratio => <option key={ratio} value={ratio}>{ratio} times the other side</option>)}</select></label>}
            {mode === 'footprint' && <label>Mark busiest cells<select className="mf-field" value={prefs.heavy} onChange={event => set({ heavy: Number(event.target.value) as DeskPrefs['heavy'] })}><option value={0}>No</option><option value={1}>Top 1 in 100</option><option value={3}>Top 3 in 100</option></select></label>}
            {timed && mode !== 'depth' && <label>Side profile shows<select className="mf-field" value={prefs.beside} onChange={event => set({ beside: event.target.value as DeskPrefs['beside'] })}><option value="sides">Volume by side</option><option value="delta">Delta</option></select></label>}
            {timed && mode !== 'depth' && <label>Side profile covers<select className="mf-field" value={prefs.scope} onChange={event => set({ scope: event.target.value as DeskPrefs['scope'] })}><option value="session">The whole session</option><option value="view">What is on screen</option></select></label>}
            <label>Side colours<select className="mf-field" value={prefs.alt ? 'alt' : 'usual'} onChange={event => set({ alt: event.target.value === 'alt' })}><option value="usual">Green and red</option><option value="alt">Blue and orange</option></select></label>
          </fieldset>
          <button type="button" className="mf-btn" onClick={() => set({ ...DEFAULT_PREFS, mode })}>Put everything back</button>
        </div>
      )}
    </span>
  );
}
