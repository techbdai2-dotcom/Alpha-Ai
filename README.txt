# ALPHA AI V2.3 Research Build

Offline-first, Android-first PWA for analysing candle data you supply yourself.
Bengali + English. Free tools only.

## What works (tested)
- Manual OHLC entry and CSV import / export (time,open,high,low,close)
- Timestamp, future-date and OHLC validation; clear error messages
- EMA 9/21, RSI 14, ATR 14, MACD 12/26/9
- WAIT is shown when data is missing, too short or stale
- JSON Backup / Restore (restore only adds, never deletes)
- Historical Backtest (next-candle direction of the EMA/RSI rule)
- Offline use and Android install (PWA)

## Files
index.html, indicators.js, backup.js, backtest.js, check.js,
sw.js, manifest.webmanifest, icon.svg, alpha_csv_template.csv, README.txt

## Not implemented
- No Quotex connection, no live feed, no screen reading, no auto-trading
- No pair scanner, no Bangladesh time-slot scanner yet
- No push notifications

## Important limits
- OTC and Regular data are stored separately per market and timeframe
- The app never invents prices, win rates or probabilities
- CALL/PUT labels are rule candidates, not advice or profit guarantees
- Backtest checks only the next candle direction. It ignores payout,
  expiry, delay and spread. Past results do not predict the future.
- Small samples (under 100 signals) mean nothing. Use verified data only.

## Editing safely
Change one file at a time. Old versions stay in GitHub History.
Keep a JSON backup before big changes.

## Android
Open the GitHub Pages link in Chrome, then menu > Add to Home screen / Install app.
