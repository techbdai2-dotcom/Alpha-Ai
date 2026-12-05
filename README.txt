# ALPHA AI V1.0 — Offline Analysis Prototype

## Included
- `index.html`: responsive app shell, manual OHLC entry, CSV import/export, EMA 9/21 and RSI(14) starter analysis.
- `manifest.webmanifest`: PWA install metadata.
- `sw.js`: basic offline cache (requires HTTPS hosting or localhost).
- `alpha_csv_template.csv`: example CSV format (values are illustrative only).

## Important limitations
- No Quotex integration, no live feed, no screenshot OCR, no push notifications.
- OTC and Regular markets are stored separately in local browser storage.
- CSV parser in this prototype expects simple comma-separated rows and the exact headers `time,open,high,low,close`.
- Analysis labels are candidates, not trading instructions or profit guarantees.
- Do not use sample values as real market data.

## Run on Android
This PWA requires HTTPS hosting to install and enable the service worker. A simple next step is to upload these files to a GitHub repository and enable GitHub Pages. Open the resulting HTTPS site in Chrome on Android, then use Chrome menu > Add to Home screen / Install app (menu wording may vary).
