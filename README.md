<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/order-flow-icon-dark.svg">
  <img src="docs/brand/order-flow-icon-light.svg" alt="Order Flow logo" width="96" height="96">
</picture>

# Order Flow

### See where the money is flowing across Indian F&O, live.

Every NSE and BSE F&O underlying, read from its future, on one board.<br>
Bulls rise above the zero line, bears fall below it, and every name runs on its own path to a card.

[![CI](https://github.com/MrChartist/order-flow/actions/workflows/ci.yml/badge.svg)](https://github.com/MrChartist/order-flow/actions/workflows/ci.yml)
[![License: PolyForm Noncommercial](https://img.shields.io/badge/license-PolyForm%20Noncommercial-16d98a.svg)](LICENSE)
![Node 22.18+](https://img.shields.io/badge/node-%E2%89%A522.18-informational.svg)
![No keys needed](https://img.shields.io/badge/keys-none%20needed-000000.svg)
![232 underlyings](https://img.shields.io/badge/F%26O%20underlyings-232-22A34A.svg)

**[Quick start](#quick-start)** · **[What's new](#whats-new)** · **[What you get](#what-you-get)** · **[The Flow desk](#the-flow-desk)** · **[Real NSE data](#the-nse-archive-real-sessions-with-no-keys)** · **[Connect any API](#connect-any-api)** · **[Guide on mrchartist.com](https://mrchartist.com/open-source/order-flow)**

</div>

<br>

![Order Flow replaying Friday 6 Nov 2026 from the NSE archive](docs/order-flow-light.webp)

<table>
  <tr>
    <td width="66%"><img src="docs/order-flow-dark.webp" alt="Order Flow, dark theme"></td>
    <td width="34%"><img src="docs/order-flow-phone.webp" alt="Order Flow on a phone"></td>
  </tr>
</table>

<sub>Real screenshots: the NSE archive session of Friday 6 Nov 2026, replayed with `npm run dev:archive`.</sub>

## Why Order Flow

An option chain shows you one stock. A heatmap shows you a colour. **Order Flow shows you the whole F&O market moving at once,** and tells you *why* each name stands where it does.

- **The whole market in one picture.** About 230 underlyings, each drawn from 0% at the open. The biggest movers are named; the rest form the crowd you can read at a glance.
- **Futures, not just price.** Price and open interest together give every name its build-up: long build-up, short covering, short build-up or long unwinding.
- **Where option writers stand.** Open interest by strike gives each name its support, its resistance and the zone where fresh positions were added.
- **A reason for every rank.** Pin any stock and see five checks of conviction: positions opened with the move, spot agrees, the last hour agrees, option writers lean the same way, the sector agrees.
- **Real data, no keys, any hour.** Build a session from NSE's own archive in one command, replay two recorded days, or run the simulated market. Plug in your own feed when you are ready.
- **Order flow in full.** The [Flow desk](#the-flow-desk) opens any name up: footprint, running delta, depth map, volume and market profile, sweeps, absorption, hidden size, gamma by strike, the order book and the tape, with alerts, practice orders and a scanner over every name.
- **Live, tick by tick.** With your Dhan account the board moves as trades happen, not once a minute.
- **Nothing missed.** The radar lists every open-interest surge, fast move, volume burst and broken level as it happens; the time machine takes the whole board back to any minute of the day.
- **Yours, on your computer.** A private server that only your machine can reach, an open codebase you can read, change and extend.

## Quick start

```bash
git clone https://github.com/MrChartist/order-flow.git
cd order-flow
npm install
npm run dev:archive      # a real NSE + BSE session (6 Nov 2026), replayed live
```

Open **http://127.0.0.1:5195**. That is it: no account, no keys, no broker. Requires Node 22.18 or newer.

| Want | Run |
|---|---|
| The latest real session from the exchanges' archive | `npm run fetch:nse`, then `npm run dev:archive` |
| A real day recorded minute by minute (30 Oct 2026) | `npm run dev:recorded` |
| The simulated market (always moving, priced near real levels) | `npm run dev` |
| Live data from your Dhan account | `MF_PROVIDER=dhan` (see [Live with Dhan](#live-with-dhan)) |
| Any of 41 brokers through API Bridge | `MF_PROVIDER=bridge` (see [API Bridge](#any-of-41-brokers-through-api-bridge)) |
| Your own data feed | `MF_PROVIDER=http` (see [Connect any API](#connect-any-api)) |
| One production process (API and page together) | `npm run build && npm start` → http://127.0.0.1:8787 |

## What's new

January 2027:

- **The [Flow desk](#the-flow-desk):** the order-flow tools of the professional platforms for every F&O name, in six charts, with the order book and the tape beside them. On its own page too (`?desk=RELIANCE`).
- **Bars that close on what traded:** by volume, trades, range, delta or seconds, for the footprint and the candles.
- **The order book read for you:** large orders and how each ended, hidden size, what was added and pulled, and its balance through the day. Sweeps, and delta split into large and small trades.
- **Your own marks:** measure any stretch, start an average at any bar, draw price lines, and be alerted on the chart, by sound or on the desktop.
- **Practice orders:** buy and sell on the tape with no money, from a ticket or the ladder. Nothing is sent to a broker.
- **The whole market's order flow:** a heat map of who led each quarter of an hour, and a scanner of what just happened in every name.
- **The `http` provider keeps open, high, low and volume.** They were dropped before, so VWAP, volume signals and order flow had nothing to work from.
- **Priced-in move and ATM IV in a replay** are read at the price the closing premiums were set at, not at the replay's moving spot.

December 2026:

- **Live with Dhan.** Every future ticks over one WebSocket; the page updates twice a second.
- **Any of 41 brokers** through [API Bridge](#any-of-41-brokers-through-api-bridge).
- **Four views:** the board, a sortable **Screener**, **Options** (unusual activity across the market) and **Radar** (breadth through the day, and every surge, burst and broken level as it happens).
- **A stock in full, on the whole of [Chartist Lite](https://github.com/MrChartist/Lite_Charts):** 16 chart types, 86 indicators, 53 drawing tools and price alerts, with VWAP, open interest, the put and call walls and the option ladder.
- **The chart in its own tab:** the arrow beside the close button opens it as a full page (`?chart=RELIANCE`), to bookmark or put on a second screen.
- **Order blocks:** the last opposite candle before price breaks structure, marked as a zone until price closes through it. On by default; its settings are behind the gear beside `OB`.
- **Time machine**, search (`Ctrl K`), a watchlist, desktop alerts and CSV files.
- **Quicker.** On screen in about a second, and only what changed is redrawn.
- **Upstox** stays under its rate limits, and `npm run dev` works on Windows with Node in `Program Files`.

## What you get

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>The board</h3>
      Sectors and the day's chart on the left; the bullish half over the bearish half on the right. Every bullish line squeezes through a green tunnel, every bearish one through a red tunnel, then fans out to its tile.
    </td>
    <td width="50%" valign="top">
      <h3>A stock in full</h3>
      Click any tile for the short reading, then <b>Full chart</b>: the Chartist Lite workspace (indicators, order blocks, drawing tools, alerts) with VWAP, volume, open interest and buys less sells, the put and call walls, max pain, PCR, the priced-in move and the option ladder.
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <h3>The Flow desk</h3>
      One name's order flow in full: what was bought and sold at every price inside each bar, the order book through time, where volume and time gathered, large trades as they print, and what option positions may do to the price. <a href="#the-flow-desk">Every tool on it</a>.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Real NSE and BSE data</h3>
      <code>npm run fetch:nse</code> turns the exchanges' public end-of-day F&amp;O files into a session the board replays: real closing chains, real futures open, high, low, close and open interest.
    </td>
    <td width="50%" valign="top">
      <h3>Any API in a few settings</h3>
      Point the built-in <code>http</code> provider at your service. If its answers have their own shape, one small map file translates them. No adapter to write.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Screener and radar</h3>
      The same market as a table you can sort, filter and save as CSV; and breadth through the day over a list of what just happened, with desktop alerts for the stocks you star.
    </td>
    <td width="50%" valign="top">
      <h3>Time machine</h3>
      Drag the line under the board to any minute of the session, or press play and watch the day build up. Read the day, the last hour or the last 15 minutes.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Unusual options</h3>
      Every option traded today, across the market. See what traded many times its open interest, where money is opening or closing positions, and who was likely behind it.
    </td>
    <td width="50%" valign="top">
      <h3>Nifty 50 or All F&amp;O</h3>
      One switch between the NIFTY 50 constituents and every F&amp;O underlying, with sector medians and the spread of the day.
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <h3>Made to look at</h3>
      White and dark themes, a phone layout, company logos on every tile, and the Mr. Chartist website's own type.
    </td>
  </tr>
</table>

![Options: every contract traded today, unusual volume first](docs/order-flow-options.webp)

![A stock in full: candles, open interest, the put and call walls, the option ladder and why it ranks where it does](docs/order-flow-detail.webp)

<table>
  <tr>
    <td width="50%"><img src="docs/order-flow-screener.webp" alt="The screener: every name in one sortable table"></td>
    <td width="50%"><img src="docs/order-flow-radar.webp" alt="The radar: breadth through the day, and what happened, newest first"></td>
  </tr>
</table>

## The Flow desk

![The Flow desk: a footprint of NIFTY, with the session's profile, the running delta, the order book and the tape](docs/flow-desk-footprint.webp)

<table>
  <tr>
    <td width="50%"><img src="docs/flow-desk-candles.webp" alt="Candles with large trades, absorption and divergence over volume, delta and running delta"></td>
    <td width="50%"><img src="docs/flow-desk-depth.webp" alt="The depth map: the order book through time, with the price and large trades over it"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/flow-desk-profile.webp" alt="Market profile letters, volume by side and delta by price"></td>
    <td width="50%"><img src="docs/flow-desk-strikes.webp" alt="Open interest, net gamma and implied volatility by strike"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/flow-desk-heat.webp" alt="The heat map: each quarter of an hour's delta as a share of volume, for every name"></td>
    <td width="50%"><img src="docs/flow-desk-scan.webp" alt="The scanner: absorption, divergence, exhaustion, stacked imbalances and large trades in every name, newest first"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/flow-desk-practice.webp" alt="Practice orders: a position with its target and stop on the chart, orders on the ladder, and what was added and pulled"></td>
    <td width="50%"><img src="docs/flow-desk-market.webp" alt="The market map: every name by price change against delta, with the most bought, the most sold and those that moved against their trades"></td>
  </tr>
</table>

<sub>The NSE archive session of Friday 6 Nov 2026. Each future's open, high, low and close and the option figures are the exchange's; the path between them is rebuilt, and the trades and the order book are <b>modelled</b>, and the desk says so on the chart: see <a href="#what-the-numbers-are-made-of">what the numbers are made of</a>.</sub>

Open it from the **Flow desk** tab, from a stock's detail, or as its own page with `?desk=RELIANCE`. **Layers** turns each tool on and off, sets the height of the rows, and offers blue and orange for the two sides in place of green and red. The question mark explains every tool in a sentence. The time line takes the whole desk back to any minute, and the arrow saves what is shown as CSV.

### Every tool on it

| Tool | What it shows | Where |
|---|---|---|
| **Footprint** | Lots sold at the bid and bought at the ask at every price inside each bar; or their delta; or the volume | Footprint |
| **Bars by volume, trades, range, delta or seconds** | A bar closes when that much has traded, so busy stretches open up and quiet ones fold together. Three sizes that suit each name | Footprint, Candles |
| **Busiest cells** | The top 1 or 3 in 100 cells on screen, boxed | Footprint (Layers) |
| **Imbalance** | A price where one side traded 3 times the other, read on the diagonal (2 to 5 times, your choice) | Footprint |
| **Stacked imbalance** | Three or more of them in a row: a zone, drawn until price trades through it | Footprint, Candles |
| **Unfinished auction** | Both sides still trading at a bar's very high or low | Footprint |
| **Figures for each bar** | Delta, delta %, the most and least it reached, volume, open interest change | under the chart |
| **Delta, running delta (CVD)** | Bought less sold, bar by bar and since the open | under the chart |
| **Speed of the tape** | Trades a minute against the usual | under the chart, Tape |
| **Large trades** | Bubbles sized by lots; a solid ring bought, a broken ring sold | Candles, Depth map |
| **Absorption, exhaustion, divergence** | One side pushing with no result; a new extreme on hardly any trade; price and running delta parting | Candles, Events |
| **Sweeps** | One side taking three or more prices in a row within moments; the day's 12 largest | Candles, Events |
| **Delta by trade size** | Running delta of the large trades and of the small ones, each about a third of the volume | under the chart (Layers) |
| **Depth map** | The order book through time: what waited at each price, and for how long | Depth map |
| **Large orders** | The largest that stood in the book, with their lots and how each ended: pulled before price came, or traded through | Depth map, Events |
| **Hidden size** | Far more traded at a price than the book ever showed there, and the price held (an iceberg order looks like this) | Candles, Events |
| **Book balance** | The buyers' share of everything waiting, through the day | under the chart |
| **Order book ladder** | What waits at each price now, with what traded there in the last five minutes, or what was added and pulled in the last 30 seconds | beside the chart |
| **Tape** | Every trade, with size filters | beside the chart |
| **Volume profile** | Volume by price and side, over the session or what is on screen; heavy and thin prices | Profile, and beside the charts |
| **POC and value area** | The most traded price, and the prices holding 70% of the volume | every chart |
| **Moving value area** | Where the POC and value area stood at each moment | Footprint, Candles (Layers) |
| **Untouched POCs** | The busiest price of a half hour, until price trades there again | Footprint, Candles (Layers) |
| **Yesterday** | Its high, low, close and POC, where the source still has that session | every chart |
| **Market profile (TPO)** | A letter for each half hour a price was visited; first hour, single prints, poor highs and lows | Profile |
| **Delta by price** | Who was ahead at each price | Profile |
| **VWAP and its bands** | The average traded price, with one and two deviations | Footprint, Candles |
| **Average from a bar** | A VWAP counted from any bar you press (an anchored VWAP), up to four | Footprint, Candles (`V`) |
| **Measure** | Drag across a stretch for its volume, delta, range and its own profile | every chart (`M`) |
| **Price lines** | Your levels, kept for each name | every chart (`L`) |
| **Alerts** | Price crossing a line, large trades, any of the moments above, or anything in a starred name: on the chart, by sound, on the desktop | beside the chart |
| **Practice orders** | Market, limit and stop orders with a target and a stop, filled from this tape | beside the chart, ladder |
| **Option walls, gamma flip** | The strikes with the most open interest, and the price where hedging turns from calming moves to feeding them | every chart, Strikes |
| **Net gamma, IV by strike** | What hedgers must trade for a 1% move, and the volatility smile | Strikes |
| **Market map** | Every name by price change against delta: who moved, and whether the trades agreed | Market |
| **Heat map** | Each quarter of an hour's delta as a share of its volume, for every name and sector | Market |
| **Scanner** | Absorption, divergence, exhaustion, stacked imbalances, delta turns and large trades in every name, newest first. Press one to open the name at that moment | Market |

### Practice orders

Practice is for learning to read the tape with something at stake but no money. A market order takes the book as it stands. A limit order waits behind the lots already at its price and fills as they trade; a stop fires when price trades through it. The position, its orders and its profit are kept in your browser for the session, for each name, and can be saved as CSV.

It is not trading. **Order Flow has no way to send an order to a broker:** its server only answers reads. Practice leaves out brokerage, taxes and charges, assumes your order changes nothing for anybody else, and needs a source with trades, so it is off for estimated ones.

### What the numbers are made of

Order flow needs every trade and the order book. Few sources give them, so the desk always says which of these it is showing:

| Badge | Sources | Trades | Order book |
|---|---|---|---|
| **Live trades** | Dhan | Real, each set against the bid and ask that stood. The feed sends a few updates a second, so trades between two updates count as one | Five levels; 20 for NSE names open on the desk with `DHAN_DEPTH=20` |
| **Estimated** | API Bridge, Upstox, any JSON API that gives volume | Each minute's real volume, split into bought and sold by how far price moved in it. No tape, imbalances, sweeps, practice or large trades: a candle cannot show them. Bars by volume, range and delta are built from whole minutes | none |
| **Modelled trades** | Demo, recorded, archive | Simulated to fit the session's prices, never looking ahead of the clock | Simulated |

Use a modelled session to learn the tools, **not to judge that day**: the prices are the session's own (simulated in the demo), the trades inside them are not.

Gamma takes dealers to be long the calls and short the puts. That is the usual convention, and an assumption: nobody publishes who holds what.

## How it works

```
  a provider              the server                         the page
┌──────────────┐   ┌──────────────────────────────┐   ┌───────────────────────────┐
│ demo         │   │ every minute: each name's    │   │ board, screener, options, │
│ NSE archive  │──▶│ option chain → market file   │──▶│ radar, detail, time line; │
│ Dhan, Bridge │   │ all futures in one file,     │   │ redrawn as each trade or  │
│ any JSON API │   │ then only what changed; live │   │ minute lands              │
│ your broker  │   │ ticks pushed to the page     │   │                           │
└──────────────┘   └──────────────────────────────┘   └───────────────────────────┘
                          127.0.0.1 only                 reads only its own server
```

A provider answers three questions (expiries, an option chain, futures). The server reads every underlying, builds one compact market file a minute, keeps all futures ready in one compressed file and, from a live source, pushes each change to the page. The page ranks each name by its futures move, reads its build-up and levels, and draws the board. No key ever reaches the browser.

## Your to-do list

Pick how far you want to go. Each step stands on its own.

**1. See it working (2 minutes, no keys)**
- [ ] `npm install`
- [ ] `npm run dev:archive` and open http://127.0.0.1:5195
- [ ] Try the **Nifty 50 / All F&O** switch, the theme switch, and click a card to pin its detail

**2. Replay the latest real session (1 minute, no keys)**
- [ ] `npm run fetch:nse` downloads the latest NSE and BSE F&O bhavcopy and builds a session
- [ ] `npm run dev:archive`: the status line says `NSE archive <date> · replay`

**3. Use your own live data**
- [ ] `cp .env.example .env`
- [ ] Any JSON API: set `MF_PROVIDER=http` and `MF_HTTP_BASE_URL` (see [Connect any API](#connect-any-api)); or Dhan (`dhan`, see [Live with Dhan](#live-with-dhan)); or [API Bridge](#any-of-41-brokers-through-api-bridge) (`bridge`); or Upstox (`upstox`, plus `UPSTOX_ACCESS_TOKEN`); or write a full adapter with [PROVIDERS.md](PROVIDERS.md) and its ready-made prompt for an AI coding assistant
- [ ] `npm run check:provider` and fix anything marked `FIX`
- [ ] `npm run dev`: the status line now names your source

**4. Keep your own sessions**
- [ ] After a session, `npm run record -- YYYY-MM-DD` saves it to `data/recorded/`
- [ ] `MF_RECORDED_DATE=YYYY-MM-DD npm run dev:recorded` replays it

**5. Put it online, safely**
- [ ] `npm run build`
- [ ] Either keep `HOST=127.0.0.1` behind a reverse proxy with HTTPS and sign-in, or set `HOST=0.0.0.0` **and** `MF_BASIC_AUTH=user:password` (HTTPS in front all the same)
- [ ] Keep `.env` out of git (it already is) and read the [Security](#security) section
- [ ] `npm start`

## Reading the board

| Part | What it shows |
|---|---|
| **Status line** (top left) | The data source (`Demo market · live`, `Upstox`, …), how the market splits (`70 up · 92 flat · 65 down of 227`) and whether the board is live, replaying or looking back at an earlier minute. |
| **Spread strip** | Every underlying as a dot, placed by its move: the shape of the day at a glance. NIFTY is the diamond. |
| **Chart** | Each name's futures move through the session, from 0% at the open. Bold lines are the biggest movers each side; the white dotted line is NIFTY. A name whose future has not been read yet runs dashed from the open to its spot move until it lands. |
| **Sector pills** | Each sector's median move, leader at the top, laggard at the bottom; the small bar under each is its up/flat/down split. Hover one to light its stocks. |
| **Tunnels** | Every bullish line squeezes through the green tunnel at the top, every bearish one through the red tunnel at the bottom, then fans out to its card. |
| **The bar** | The zero line, carried on between the halves. Flat names end in it. |
| **Tiles** | One per name, ranked by the move. The colour deepens with the size of the move; the dot is the build-up (filled: new positions, hollow: positions closing). A tile flashes when its move changes. |
| **Tall tiles** | The strongest readings each side, with option open interest by strike around spot (puts left, calls right). |
| **Big cards** | The same names in full: the move, the futures price, conviction (how many checks hold), support, resistance and the zone where open interest was added, with 5-minute candles. |
| **Hover / click** | Hover any tile, card or line to light its path and open its detail; click to pin it. |
| **Nifty 50 / All F&O** | The universe: the NIFTY 50 constituents (`src/features/market-flow/nifty50.ts`) or all 232 F&O underlyings. Remembered per browser. |
| **Board / Flow desk / Screener / Options / Radar** | Five views of the same market. [Flow desk](#the-flow-desk) is one name's order flow in full. Screener is the board as a table. Radar has the market's breadth through the day (click it to go to that minute) and the moments; its number is what happened in the last 15 minutes. |
| **Options** | Every contract traded today in each name's nearest expiry. **Unusual** traded at least 5 times yesterday's open interest and ₹1 crore of premium; **Opened** and **Closed** rank by the money in new and closed positions. **Likely** is read from price and open interest together (price up on new calls: calls bought; price down: calls written): an inference, not a record of who traded. |
| **Day / 1h / 15m** | The window every move and build-up is measured over. |
| **Search** | `Ctrl K`, `⌘K` or `/`: type a few letters, Enter opens the full detail. |
| **Star** | Puts a stock on your watchlist, kept in this browser. Radar can show only those, and alert you on them. |
| **Time line** (bottom) | Any earlier minute of the session: drag it, or press play. **Latest** returns to now. Option levels are always the latest reading. |
| **Theme switch** | White (the default) or dark; your choice is remembered. |

Build-up, from a future's price and open interest together:

| Price | Open interest | Reads as |
|---|---|---|
| up | up | Long build-up |
| up | down | Short covering |
| down | up | Short build-up |
| down | down | Long unwinding |

## Data

The page reads only from its own server. Where the server gets its numbers is a **provider**:

| Provider | `MF_PROVIDER` | Status |
|---|---|---|
| Demo market | `demo` (default) | Built in. A simulated, always-live session for every F&O underlying, priced near the newest real session on disk. |
| NSE archive | `archive` | Built in. Real sessions from the exchanges' public F&O bhavcopy (`npm run fetch:nse`; 6 Nov 2026 ships with the repo), replayed live. `npm run dev:archive`. |
| Recorded sessions | `recorded` | Built in. Real sessions (29 and 30 Oct 2026 ship with the repo) replayed live, minute by minute. `npm run dev:recorded`. |
| Any JSON API | `http` | Built in. Point `MF_HTTP_BASE_URL` at any API; reshape its JSON with an optional map file. See [Connect any API](#connect-any-api). |
| Dhan | `dhan` | Built in and checked against a live account. Live ticks for every future, option quotes in batches. See [Live with Dhan](#live-with-dhan). |
| API Bridge | `bridge` | Built in; checked against the Bridge's demo mode only. See [API Bridge](#any-of-41-brokers-through-api-bridge). |
| Upstox | `upstox` | Built in; the provider check passed on a live account. Its rate limits make the whole market go round in some minutes; see [Upstox](#upstox). |
| Your broker | `<id>` | Copy `server/providers/template.mjs` and follow [PROVIDERS.md](PROVIDERS.md). |

### The demo market

Every number is generated and deterministic: the same session plays out the same way on every machine. It has a market mood, a mood per sector and each stock's own move. Futures carry a basis and an open-interest build-up that agrees with the move most of the time. Option chains are priced with Black-Scholes on a volatility smile, with open interest on round strikes. In market hours it follows the real clock. Outside them it replays the latest session in real time from 09:20 to 15:30 and round again, so the board is always moving. **Demo prices are not real quotes.**

### The NSE archive: real sessions with no keys

`npm run fetch:nse` builds a session from the exchanges' own end-of-day F&O files, then `npm run dev:archive` replays it. The flow:

```
 NSE + BSE archive          parse                  build                       replay
┌──────────────────┐   ┌──────────────┐   ┌─────────────────────────┐   ┌──────────────────┐
│ F&O bhavcopy     │──▶│ one row per  │──▶│ chains: real closing OI │──▶│ data/archive/    │──▶ the board
│ (UDiFF CSV) for  │   │ contract:    │   │  by strike, prev OI,    │   │  <date>.json.gz  │    (archive
│ the day and the  │   │ futures and  │   │  premiums, volume       │   │                  │     provider)
│ day before       │   │ options      │   │ futures: real O/H/L/C,  │   │ same format as a │
└──────────────────┘   └──────────────┘   │  prev close, OI; the    │   │ recorded session │
                                          │  1-minute path rebuilt  │   └──────────────────┘
                                          └─────────────────────────┘
```

- **Download.** NSE's `BhavCopy_NSE_FO_…csv.zip` and BSE's `BhavCopy_BSE_FO_…CSV` for the day (the latest published one by default, or `npm run fetch:nse -- 2026-11-06`) and for the session before it. Files are cached in `data/archive/.cache` (git ignores it).
- **Chains.** Each underlying's nearest live expiry, 30 strikes either side of spot: the real closing open interest, previous open interest (OI minus its change), premiums, previous close and volume in units. Spot is the exchange's underlying price.
- **Futures.** The nearest three months with their real open, high, low, close, previous close and open interest. A bhavcopy is end of day, so the minute path between them is **rebuilt**: it opens at the real open, touches the real high and low and closes at the real close, with a market-wide component every name shares, so the board moves as one market. Open interest moves from the previous OI to the real closing OI. The same file builds the same path on every machine.
- **What is real.** Every closing number, build-up, support, resistance and zone on the board is the exchange's own. Only the shape of the line between the open and the close is rebuilt; use `recorded` (or your own feed) for real minute-by-minute paths.

The demo market reads its price levels from the newest session on disk, so after `npm run fetch:nse` even `npm run dev` sits at real prices. Terms of the data: [data/archive/README.md](data/archive/README.md).

### Recorded sessions

`data/recorded/` holds two real sessions, Thursday 29 and Friday 30 October 2026: every underlying's near and next-month futures, minute by minute with open interest, and its option chain. The `recorded` provider replays one in real time from 09:20 to 15:30 and round again (`MF_RECORDED_DATE` picks the day; the newest by default), so every move, build-up and candle on the board is that day's real one. The chains are a single snapshot taken after Friday's close, shared by both days; each chain's spot follows the day's futures. Where the data came from and its terms: [data/recorded/README.md](data/recorded/README.md). Record your own days with `npm run record`.

### Live with Dhan

You need a Dhan account with the Data APIs plan.

```bash
cp .env.example .env
# set MF_PROVIDER=dhan, DHAN_CLIENT_ID and DHAN_ACCESS_TOKEN
npm run build && npm start      # http://127.0.0.1:8787
```

- **Live.** Every future streams over one WebSocket and the page is updated twice a second. If the socket is refused, quotes are read every couple of seconds instead, and the status line says so. Dhan allows few sockets per account: other tools using yours may push this one out.
- **First start.** The board is up in a few seconds. The day's earlier minutes take three to five minutes to fill in. They are kept on disk: a restart shows them at once and checks them in the background.
- **Options.** Strikes near the money, and those with heavy open interest, are read every minute; the far ones take turns.
- **Buys and sells.** Counted from the live trades since the server started, and kept on disk for a restart. Dhan has no history of them, so start the server before 09:15 to have the whole day; the Flow desk estimates the minutes it missed from their candles.
- **The order book.** Five levels for every future. `DHAN_DEPTH=20` adds Dhan's 20-level feed for the NSE names open on the Flow desk, over one more connection. The Flow desk's trades, book and 20-level feed follow Dhan's published packet layout and are tested against it, but have not yet run on a live account.
- **The token lasts a day.** When it runs out the page tells you; paste a new one into `.env` and it is picked up within half a minute, no restart.
- **Market data only.** Nothing here can place an order or read your funds.

### Any of 41 brokers through API Bridge

[API Bridge](https://github.com/MrChartist/Api-Bridge) is a separate local program that signs in to your broker and gives every tool one API. Start it, connect a broker there, then:

```bash
MF_PROVIDER=bridge npm run dev      # MCB_URL and MCB_API_KEY in .env if yours are not the defaults
```

Order Flow only calls its HTTP API for market data. Prices are read in batches every minute; option chains are renewed in turn, as fast as your broker's limit allows, so where that is low, support and resistance can be some minutes old. Shorten `public/underlyings.json` to the names you follow to speed that up. If a broker gives no open-interest history, the day's build-up is left out, not guessed.

### Upstox

```bash
cp .env.example .env
# set MF_PROVIDER=upstox and UPSTOX_ACCESS_TOKEN=...
npm run check:provider      # checks the provider against the contract
npm run dev
```

Upstox allows about 1,000 requests an API every 30 minutes, so a full round of the market takes about 7 minutes, and the futures longer. Shorten `public/underlyings.json` to about 30 names to have every one each minute.

### Another broker

For any other broker, [PROVIDERS.md](PROVIDERS.md) has the contract, a step-by-step checklist and a prompt you can hand to an AI coding assistant to write the adapter for you.

## Connect any API

The `http` provider connects Order Flow to any JSON API with settings alone: a bridge in front of your broker, a data vendor, your own database or a service you already run.

```bash
MF_PROVIDER=http
MF_HTTP_BASE_URL=http://127.0.0.1:9000
# optional
MF_HTTP_TOKEN=...                                    # sent as Authorization: Bearer ...
MF_HTTP_HEADERS={"x-api-key":"..."}                  # any other headers, as JSON
MF_HTTP_EXPIRIES=/expiries/{symbol}                  # the three paths, as templates
MF_HTTP_CHAIN=/chain/{symbol}?expiry={expiry}
MF_HTTP_FUTURES=/futures/{symbol}?session={session}
MF_HTTP_MAP=./my-api-map.mjs                         # reshape another API's JSON
```

1. **See the shapes.** `node examples/http-api-server.mjs` serves the three routes from the session on disk; open `http://127.0.0.1:9000/chain/NIFTY` to see exactly what Order Flow expects.
2. **Point it at your API.** If your API already answers in those shapes, set `MF_HTTP_BASE_URL` (and the paths, which take `{symbol}`, `{exch}`, `{kind}`, `{apiKey}`, `{expiry}` and `{session}`).
3. **Or map it.** If your API has its own shapes, copy [`examples/http-map.example.mjs`](examples/http-map.example.mjs), change its three small functions, and set `MF_HTTP_MAP`. No provider code to write.
4. **Check it.** `MF_PROVIDER=http npm run check:provider`, then `npm run dev`.

Answers are normalised for you: ISO dates and epoch seconds become milliseconds, `{ data: … }` and `{ result: … }` wrappers are unwrapped, OHLC candle rows are read as they are, candles are sorted, and missing option fields become `null`. Requests are throttled (`MF_HTTP_RPS`, 10 a second by default).

## Configuration

Copy `.env.example` to `.env`.

| Variable | Default | Used by |
|---|---|---|
| `MF_PROVIDER` | `demo` | Server: which provider feeds the board (`demo`, `archive`, `recorded`, `dhan`, `bridge`, `http`, `upstox`, …) |
| `MF_RECORDED_DATE` | newest | Server: the recorded day to replay |
| `MF_ARCHIVE_DATE` | newest | Server: the archive day to replay (`npm run fetch:nse` builds them) |
| `MF_HTTP_BASE_URL` | | `http` provider: your API (see [Connect any API](#connect-any-api) for the other `MF_HTTP_*` settings) |
| `PORT` | `8787` | Server port (the dev page proxies `/api` to it) |
| `HOST` | `127.0.0.1` | Server: who can reach it. `127.0.0.1` is this machine only |
| `MF_BASIC_AUTH` | | Server: `user:password` puts every route behind a password |
| `MF_CORS_ORIGIN` | | Server: one other origin allowed to read the API |
| `MF_DATA_DIR` | `server/data` | Server: today's minute snapshots, for the 15m and 1h windows |
| `DHAN_CLIENT_ID`, `DHAN_ACCESS_TOKEN` | | Dhan provider |
| `DHAN_FEED` | `on` | Dhan provider: `off` reads quotes instead of the live socket |
| `DHAN_DEPTH` | `5` | Dhan provider: `20` for twenty book levels of the NSE names open on the Flow desk |
| `MCB_URL`, `MCB_API_KEY` | `http://127.0.0.1:4300` | API Bridge provider |
| `UPSTOX_ACCESS_TOKEN` | | Upstox provider |
| `VITE_API_BASE` | same origin | Page: only when the page is hosted apart from the server |

## Server API

All responses are JSON. The page uses these; so can anything else.

| Route | Returns |
|---|---|
| `GET /api/status` | `{ provider: { id, label, alwaysLive }, ready, clock, session, market: { at, date, series }, lastBuild, lastError, universe }` |
| `GET /api/market` | The market file: every underlying's nearest-expiry option chain in a compact form (schema 1, see `server/marketFile.mjs`). Rebuilt every minute while the market moves. `503` until the first build. |
| `GET /api/market/<date>/<HHMM>` | An earlier minute of today's market file. |
| `GET /api/futures?since=<version>` | Every underlying's futures in one packed file (`unpackSeries` in `src/lib/futuresSeries.ts` reads it); with `since`, only what changed after that version. |
| `GET /api/stream` | Server-sent events: `ticks` (live prices, only what moved), `market` (a new market file is ready), `feed` (state of the live connection). |
| `GET /api/futures/<SYMBOL>?session=YYYY-MM-DD` | `{ symbol, session, months: [{ date, prevClose, prevOi, candles: [{ at, close, oi }] }] }`, nearest month first. |
| `GET /api/flow?until=<ms>` | Every underlying's units bought and sold: the day, the last hour, the last 15 minutes, the largest trades; with `until`, as it stood then. |
| `GET /api/flow/<SYMBOL>` | Its tape for the session: volume by price and side each minute, the order book and its history, the largest and latest trades, and `kind`: `trades`, `estimated`, `modelled` or `none`. |
| `GET /api/flow/<SYMBOL>/trades` | Every trade of the session so far, packed in columns; none where the source has no trades. |
| `GET /api/flow/<SYMBOL>/before` | The session before: its high, low, close, POC and value area; `null`s where the source no longer has it. |
| `GET /api/flow/scan?until=<ms>` | Order-flow moments across every name, newest first, on closed five-minute bars. `pending` says how many names are still to be read. |
| `GET /api/flow/<SYMBOL>/stream` | Server-sent events: `tape` (the same, once), then `trades` (each new trade and the book). |

## Security

Order Flow is private by default.

- **Reach.** The server listens on `127.0.0.1`, so only this machine can open it. To share it, set `HOST=0.0.0.0` **and** `MF_BASIC_AUTH=user:password`, or keep it on `127.0.0.1` behind a reverse proxy (nginx, Caddy, Cloudflare Access) that handles HTTPS and sign-in. With an open host and no password, the server warns at start.
- **HTTPS.** The server speaks plain HTTP. Anything beyond your own machine should go through a proxy with HTTPS, especially with a password on (Basic auth sends it with every request).
- **Read-only.** Only `GET` and `HEAD`, only the routes listed above. Nothing a visitor sends is stored or passed to a shell. Static files are served from `dist/` only; any other path gets the page.
- **Provider quota.** `/api/futures` serves only the current session and keeps each answer for a minute, so a visitor cannot make the server spend your broker's quota on history or in bursts. Chains are read by the server on its own schedule, never on a visitor's request.
- **Browser.** Strict headers on every answer: a Content-Security-Policy allowing only this origin, no framing, no MIME sniffing, no referrer. No cross-origin reads unless `MF_CORS_ORIGIN` names one. The page loads nothing from other sites (fonts and logos are bundled).
- **Secrets.** Broker credentials come from environment variables (`.env`, which git ignores) and are never logged or sent to the page. Provider errors are logged on the server; the page sees a plain message.
- **Robustness.** A malformed request gets an error answer, never a crash; slow clients are timed out.
- **Dependencies.** `npm audit` reports no known vulnerabilities at the time of writing; run it before you deploy.

## Development

```bash
npm test                 # unit and component tests (vitest)
npm run lint             # eslint
npm run check:provider   # the configured provider against the contract
npm run record -- DATE   # record a session from the configured provider
npm run fetch:nse        # build the latest session from the NSE and BSE archive
npm run dev:web          # the page only, if the server is already running
```

## Project layout

```
server/
  index.mjs              the server: collector, API routes, static hosting
  futuresBoard.mjs       all futures in one file, then only the changes
  marketFile.mjs         chains → the market file the page reads
  flow/                  the tape: trades and book folded by minute and price, and the model for replays
  checkProvider.mjs      npm run check:provider
  providers/
    types.mjs            the provider contract
    demo.mjs             the built-in demo market
    recorded.mjs         replays recorded and archive sessions
    dhan.mjs             Dhan: quotes, history, option batches
    dhanFeed.mjs         Dhan's live WebSocket feed
    bridge.mjs           API Bridge client
    http.mjs             any JSON API, by settings and an optional map
    upstox.mjs           Upstox adapter
    template.mjs         start here for another broker
src/
  features/market-flow/  the board: page, diagram, tiles, cards, model, feed
  features/flow-desk/    the Flow desk: footprint, depth map, profiles, strikes, market map
  features/options-scanner/  the market-file model and futures maths it builds on
  vendor/lite-charts/    Chartist Lite, the chart in the detail (Apache-2.0)
  lib/marketSession.ts   NSE/BSE sessions and holidays, shared with the server
  lib/orderFlow.ts       the tape's shapes and sums, shared with the server
public/
  underlyings.json       the F&O universe: symbol, lot, kind, sector
  brand/underlyings/     company logos (see below)
data/archive/            sessions built from the NSE and BSE F&O bhavcopy (npm run fetch:nse)
data/recorded/           two real sessions (see its README for source and terms)
examples/                a reference API and a map for the http provider
scripts/                 dev runner, archive builder, session recorder, logo fetchers
```

## Contributing

Pull requests are welcome, especially adapters for more brokers. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; for a new broker, [PROVIDERS.md](PROVIDERS.md) has everything. Report security issues privately, as described in [SECURITY.md](SECURITY.md).

Thanks to [mohan9a](https://github.com/mohan9a) for the Upstox rate limits and [prasadkulkarni2407-max](https://github.com/prasadkulkarni2407-max) for the Windows and NSE archive reports.

## Logos and fonts

Company marks in `public/brand/underlyings/` come from Wikimedia Commons (freely licensed or below the threshold of originality) and, where Commons has none, from each company's own website icon (`scripts/fetch-site-icons.mjs`). Every mark was reviewed by eye; names without a confident match show a two-letter monogram instead. Marks are trademarks of their owners, shown only to identify the instrument, and are not covered by the Order Flow licence.

The interface is set in the Mr. Chartist website's own type, so the board reads as part of [mrchartist.com](https://mrchartist.com): Chartist Sans for headings, Chartist Sans Flex for text and figures, and Chartist Serif for the one accent word (renamed copies of Plus Jakarta Sans, Google Sans Flex and Instrument Serif, all under the SIL Open Font License 1.1, bundled in `src/assets/fonts/` with their licences). Details in [NOTICE.md](NOTICE.md).

## Disclaimer

Order Flow is an analysis view, not investment advice. In demo mode every number is simulated. Archive sessions carry the exchanges' real closing figures with a rebuilt intraday path. With a broker connected, figures are as accurate as that broker's feed.

## License

Order Flow is **free for personal, non-commercial use** under the [PolyForm Noncommercial License 1.0.0](LICENSE): use it, study it, change it for yourself. **Commercial use** (in a business, a paid product or service, or for trading on behalf of others) needs a separate licence: get in touch through [mrchartist.com](https://mrchartist.com).

Required Notice: Copyright (c) 2026 Mr. Chartist (https://mrchartist.com)

Third-party parts (logos, fonts, recorded data, dependencies) keep their own terms; see [NOTICE.md](NOTICE.md).

## About

Order Flow is made by **[Mr. Chartist](https://mrchartist.com)**, who builds charting and market-analysis tools for Indian traders. More free tools: [mrchartist.com/open-source](https://mrchartist.com/open-source).

If Order Flow helps you read the market, **star the repository** and share it with a trader who would like it.

[Website](https://mrchartist.com) · [X](https://x.com/Mr_Chartist) · [YouTube](https://www.youtube.com/mr_chartist) · [Instagram](https://instagram.com/mrchartist) · [LinkedIn](https://www.linkedin.com/in/rohit-mrchartist/) · [GitHub](https://github.com/MrChartist)
