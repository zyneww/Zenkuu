# Asset page anatomy

Every tracked asset has a dedicated **three-column** layout on wide screens, balancing data density with fast visual scanning.

## 1. Left rail (Identity & fundamentals)

* **Identity header** — Logo, full name, ticker, market cap rank, and primary price (streamed live via Binance WebSocket for major crypto pairs).
* **24h range bar** — Visual bar placing the current price between the 24-hour low and high.
* **Follow button** — One-click watchlist toggle.
* **Key metrics** — Fundamentals (market cap, 24h volume, FDV, Cap/FDV), historical extremes (ATH / ATL or 52-week high/low), multi-period changes, and built-in converter.

## 2. Center workspace (Analysis & charts)

* **Navigation tabs** — Smooth switch between *Overview*, *Metrics* (full per-metric catalog), and *Historical data* (exportable OHLCV table).
* **Liquidity & supply gauges** — Liquidity score, circulating-to-total supply ratio, and relative position vs. ATH.
* **Interactive chart** — Native ZENKUU chart or TradingView engine (covered on the next page).
* **Peer comparison & markets** — Side-by-side comparison with similar assets and volume breakdown by exchange.

## 3. Right sidebar (Collapsible Insights panel)

The right panel contains two tabs:
* **News** — Recent articles specifically mentioning the asset, with a lead story and chronological feed.
* **Similar** — Peer assets in the same class for rapid navigation.

Collapse the sidebar to a `48px` rail or expand it to `288px` with a smooth animated transition; your state is remembered automatically.
