ALPHA AI V2.3 Research Build

Offline-first, Android-first PWA for analysing candle data you supply yourself.
Bengali + English. Free tools only. This is a research tool, not a trading bot.

## What works (each box was run on a real Android phone)
- Manual OHLC entry and CSV import / export (time,open,high,low,close)
- Timestamp, future-date and OHLC validation with clear error messages
- EMA 9/21, RSI 14, ATR 14, MACD 12/26/9
- WAIT is shown when data is missing, too short or stale
- JSON Backup / Restore (restore only adds, never deletes)
- Historical Backtest (next-candle direction of the EMA/RSI rule)
- Time Slot Scanner (Bangladesh time)
- Market Comparison (saved markets side by side)
- Walk-Forward Test (older half vs newer half)
- Real Data Import from Twelve Data (EUR/USD and GBP/USD Regular only)
- Data Quality Check (gaps, flat candles, closed-market candles)
- Strategy Report (.txt download)
- Level Test (support/resistance rejection, 1-5 candle horizons)
- Feed Check (looks for unusual candle construction in a data set)
- Trade Journal (your own demo trades; no deletion, no silent overwrite)
- Offline use and Android install (PWA)

## Files
index.html, indicators.js, backup.js, backtest.js, check.js, scanner.js,
pairs.js, walkforward.js, dataimport.js, quality.js, report.js, levels.js,
feedcheck.js, journal.js, sw.js, manifest.webmanifest, icon.svg,
alpha_csv_template.csv, README.txt

## Not implemented
- No Quotex connection, no live feed, no screen reading, no auto-trading
- No OTC candle source. Regular Forex data is NOT Quotex OTC data.
- No news filter, no multi-timeframe analysis, no market regime detection
- No push notifications, no floating overlay (a PWA cannot draw over other apps)

## Important limits
- OTC and Regular data are stored separately per market and timeframe.
- The app never invents prices, win rates or probabilities.
- CALL/PUT labels are rule candidates, not advice or profit guarantees.
- Backtest checks only the next candle direction. It ignores payout,
  expiry, delay and spread. Past results do not predict the future.
- Small samples (under 100 signals) mean nothing. Use verified data only.
- Break-even win rate = 1 / (1 + payout). At 85% payout it is 54.1%.

## Known data issue (found by testing)
Twelve Data free candles for EUR/USD showed unusual construction on the
tested sample: Open equals High or Low in over half of M1 candles, the
previous close often lies outside the next candle, and the wick direction
predicted the next close far too well (M1 about 81-94%, M5 about 60%).
This looks like a data-construction artifact, not a market edge. Wick,
level and candle-pattern rules cannot be validated on that feed.
Run Feed Check before trusting any candle-shape result.
Close-only results (EMA/RSI) showed no edge on the tested data
(M1 51.7%, M5 47.0%).

## Storage and security
- All data stays in this browser (localStorage). Clearing browser data
  deletes it. Use Download Backup for candles and Download CSV/JSON for the
  Trade Journal (the journal is not part of the candle backup).
- The Twelve Data key is stored in plain text in localStorage on this
  device. Do not use a shared device. Use Key clear when finished.
- No API key is stored in the GitHub repository.

## Test status
- Level Test, Feed Check, Trade Journal stats and the Report gap count were
  compared with independent Python calculations on deterministic data.
- Every box above was also opened on an Android phone.
- Journal results on real trades: not yet collected (demo trading planned).