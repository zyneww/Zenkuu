# Sources & providers

ZENKUU relies exclusively on established market data providers and documents which upstream source powers each domain.

| Domain | Primary provider | Fallback / Companion |
|---|---|---|
| **Cryptocurrencies (prices, caps, categories, trending)** | CoinGecko | Binance (history & live stream) |
| **Live price stream & order book (major crypto)** | Binance WebSocket | — |
| **Stocks, ETFs, Indices, Commodities** | Yahoo Finance | — |
| **Forex & fiat conversions** | Frankfurter (ECB) | Yahoo Finance |
| **DeFi (TVL, protocols, yields, fees)** | DeFiLlama | — |
| **Sentiment (Fear & Greed)** | Alternative.me | — |
| **Financial news** | Multi-publisher RSS aggregation | Per-asset filtering |

{% hint style="info" %}
**CoinGecko attribution:** Cryptocurrency market data on ZENKUU is powered by [CoinGecko](https://www.coingecko.com).
{% endhint %}
