# Signal — Crypto Analysis Dashboard

A lightweight, responsive dashboard for exploring crypto market prices and common technical indicators. It runs as a static site with no build step.

## Features

- BTC, ETH, SOL, and BNB markets quoted in USDT
- Price history at four selectable time ranges
- 24 hour price change, high, and quote volume
- EMA 20, SMA 50, and RSI 14 calculations
- Automatic illustrative sample data when the market API is unavailable
- Responsive layout for desktop and mobile

## Run locally

Open `index.html` in a modern browser. If your browser blocks API requests from local files, serve the folder over HTTP:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

The live view uses Binance's public market data API and does not require an account or API key. Network or rate-limit errors fall back to generated sample data, clearly marked as demo mode.

## Indicators

RSI uses the last 14 close-to-close changes. EMA 20 and SMA 50 are calculated from the loaded candle series. These are descriptive historical calculations, not forecasts or trading signals.

## Disclaimer

For education and research only. Cryptocurrency markets are volatile; this dashboard does not provide financial advice or recommendations.

![crypto-analysis preview](preview.svg)
