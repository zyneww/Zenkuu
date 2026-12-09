import type { AssetClass, AssetDetail, AssetProfile } from '@zenkuu/data'

export interface ComputedGauge {
  id: string
  label: string
  score: number
  displayValue: string
  deltaLabel?: string
  deltaPositive?: boolean
  caption: string
  scaleLabels: [string, string, string]
}

export interface CycleArcSummary {
  score: number
  grade: 'A' | 'B' | 'C' | 'D'
  label: string
  caption: string
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Calcule des indices synthétiques inspirés de RootData (barres graduées + jauge arc)
 * à partir des SEULES données réelles publiées par les sources (zéro donnée inventée).
 */
export function computeAssetGauges(
  asset: AssetDetail,
  assetClass: AssetClass,
  profile: AssetProfile | null,
): { bars: ComputedGauge[]; arc: CycleArcSummary | null } {
  const bars: ComputedGauge[] = []

  if (
    typeof asset.volume24h === 'number' &&
    asset.volume24h > 0 &&
    typeof asset.marketCap === 'number' &&
    asset.marketCap > 0
  ) {
    const turnoverPct = (asset.volume24h / asset.marketCap) * 100
    const score = Math.round(clamp(45 + Math.log10(Math.max(turnoverPct, 0.01)) * 28, 5, 100))
    const rankCaption =
      asset.rank !== undefined
        ? `Rang marché : #${asset.rank}`
        : `Rotation 24 h : ${turnoverPct.toFixed(2)} %`
    bars.push({
      id: 'liquidity',
      label: 'Indice de liquidité',
      score,
      displayValue: String(score),
      ...(typeof asset.change24h === 'number'
        ? {
            deltaLabel: `${asset.change24h >= 0 ? '+' : ''}${asset.change24h.toFixed(2)}% (24h)`,
            deltaPositive: asset.change24h >= 0,
          }
        : {}),
      caption: rankCaption,
      scaleLabels: ['0', '50', '100'],
    })
  } else if (
    typeof asset.high24h === 'number' &&
    typeof asset.low24h === 'number' &&
    asset.high24h > asset.low24h &&
    asset.low24h > 0
  ) {
    const pos24h = Math.round(
      clamp(((asset.price - asset.low24h) / (asset.high24h - asset.low24h)) * 100, 0, 100),
    )
    const spreadPct = ((asset.high24h - asset.low24h) / asset.low24h) * 100
    bars.push({
      id: 'intraday-range',
      label: 'Position séance 24 h',
      score: pos24h,
      displayValue: `${pos24h}%`,
      ...(typeof asset.change24h === 'number'
        ? {
            deltaLabel: `${asset.change24h >= 0 ? '+' : ''}${asset.change24h.toFixed(2)}% (24h)`,
            deltaPositive: asset.change24h >= 0,
          }
        : {}),
      caption: `Amplitude du jour : ${spreadPct.toFixed(2)} %`,
      scaleLabels: ['Bas', 'Milieu', 'Haut'],
    })
  }

  if (
    typeof asset.circulatingSupply === 'number' &&
    asset.circulatingSupply > 0 &&
    typeof (asset.maxSupply ?? asset.totalSupply) === 'number' &&
    (asset.maxSupply ?? asset.totalSupply ?? 0) > 0
  ) {
    const cap = (asset.maxSupply ?? asset.totalSupply) as number
    const issuedPct = Math.round(clamp((asset.circulatingSupply / cap) * 100, 1, 100))
    bars.push({
      id: 'supply-ratio',
      label: 'Indice d’offre en circulation',
      score: issuedPct,
      displayValue: `${issuedPct}%`,
      ...(typeof asset.change7d === 'number'
        ? {
            deltaLabel: `${asset.change7d >= 0 ? '+' : ''}${asset.change7d.toFixed(2)}% (7j)`,
            deltaPositive: asset.change7d >= 0,
          }
        : {}),
      caption: asset.maxSupply
        ? 'Part émise sur plafond maximal'
        : 'Part en circulation sur offre totale',
      scaleLabels: ['0%', '50%', '100%'],
    })
  } else if (typeof asset.change30d === 'number' || typeof asset.change7d === 'number') {
    const refChange = asset.change30d ?? asset.change7d ?? 0
    const momentum = Math.round(clamp(50 + refChange * 1.4, 5, 100))
    bars.push({
      id: 'momentum',
      label: 'Indice de momentum',
      score: momentum,
      displayValue: String(momentum),
      deltaLabel: `${refChange >= 0 ? '+' : ''}${refChange.toFixed(2)}% (${asset.change30d !== undefined ? '30j' : '7j'})`,
      deltaPositive: refChange >= 0,
      caption:
        profile?.trailingPE !== undefined
          ? `PER constaté : ${profile.trailingPE.toFixed(1)}×`
          : profile?.expenseRatio !== undefined
            ? `Frais annuels : ${profile.expenseRatio.toFixed(2)} %`
            : 'Basé sur la variation constatée',
      scaleLabels: ['Baissier', 'Neutre', 'Haussier'],
    })
  }

  let arc: CycleArcSummary | null = null
  if (
    typeof asset.ath === 'number' &&
    typeof asset.atl === 'number' &&
    asset.ath > asset.atl &&
    asset.price > 0
  ) {
    const rawPct = Math.round(
      clamp(((asset.price - asset.atl) / (asset.ath - asset.atl)) * 100, 1, 100),
    )
    const grade: CycleArcSummary['grade'] =
      rawPct >= 75 ? 'A' : rawPct >= 50 ? 'B' : rawPct >= 25 ? 'C' : 'D'
    const label =
      rawPct >= 75
        ? 'Zone haute'
        : rawPct >= 50
          ? 'Milieu haut'
          : rawPct >= 25
            ? 'Zone médiane'
            : 'Zone basse'
    const fromHigh = ((asset.price - asset.ath) / asset.ath) * 100
    const scope = assetClass === 'crypto' ? 'ATH' : '52s'
    arc = {
      score: rawPct,
      grade,
      label,
      caption: `${fromHigh.toFixed(1)}% vs ${scope}`,
    }
  }

  return { bars: bars.slice(0, 2), arc }
}
