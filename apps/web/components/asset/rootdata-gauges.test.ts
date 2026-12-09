import { describe, expect, it } from 'vitest'

import type { AssetDetail } from '@zenkuu/data'

import { computeAssetGauges } from './rootdata-gauges'

describe('computeAssetGauges', () => {
  it('calcule les jauges réelles pour une crypto (liquidité, offre, arc ATH/ATL)', () => {
    const solana: AssetDetail = {
      id: 'solana',
      symbol: 'sol',
      name: 'Solana',
      assetClass: 'crypto',
      price: 150,
      currency: 'eur',
      marketCap: 70_000_000_000,
      volume24h: 3_500_000_000,
      change24h: 4.2,
      change7d: 11.5,
      circulatingSupply: 460_000_000,
      totalSupply: 580_000_000,
      ath: 250,
      atl: 1,
      rank: 5,
      lastUpdated: new Date().toISOString(),
    }

    const { bars, arc } = computeAssetGauges(solana, 'crypto', null)
    expect(bars).toHaveLength(2)
    expect(bars[0]?.id).toBe('liquidity')
    expect(bars[0]?.score).toBeGreaterThanOrEqual(5)
    expect(bars[0]?.score).toBeLessThanOrEqual(100)
    expect(bars[1]?.id).toBe('supply-ratio')
    expect(bars[1]?.displayValue).toBe('79%')
    expect(arc).not.toBeNull()
    expect(arc?.grade).toBe('B')
  })

  it('s’adapte proprement à une matière première sans capitalisation ni offre', () => {
    const gold: AssetDetail = {
      id: 'gc-f',
      symbol: 'GC=F',
      name: 'Or',
      assetClass: 'commodity',
      price: 2650,
      currency: 'usd',
      high24h: 2680,
      low24h: 2610,
      change24h: 0.85,
      ath: 2790,
      atl: 1980,
      lastUpdated: new Date().toISOString(),
    }

    const { bars, arc } = computeAssetGauges(gold, 'commodity', null)
    expect(bars.length).toBeGreaterThanOrEqual(1)
    expect(bars[0]?.id).toBe('intraday-range')
    expect(arc).not.toBeNull()
    expect(arc?.caption).toContain('52s')
  })
})
