/**
 * Number formatting shared by every component, so one locale setting covers
 * the whole app. Formats are built once, not per render.
 */

const amountFormat = new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
})

const percentFormat = new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
})

const countFormat = new Intl.NumberFormat('en-US')

/** Compact units for axis ticks, largest first. */
const compactUnits = [
    { threshold: 1e12, suffix: 'T' },
    { threshold: 1e9, suffix: 'B' },
    { threshold: 1e6, suffix: 'M' },
    { threshold: 1e3, suffix: 'k' },
]

const compactFormat = new Intl.NumberFormat('en-US', {
    maximumSignificantDigits: 3,
})

/** A money-like amount with two decimals, e.g. 1,234.50. */
export function formatAmount(value: number): string {
    return amountFormat.format(value)
}

/** A rate as a percentage with two decimals, e.g. 18.00%. */
export function formatPercent(value: number): string {
    return percentFormat.format(value)
}

/** A plain integer count with thousands separators, e.g. 1,234. */
export function formatCount(value: number): string {
    return countFormat.format(value)
}

/**
 * An abbreviated magnitude for axis ticks, e.g. 1.23k, 60M, 1.9B. Keeps tick
 * labels short no matter how large the domain gets; below 1,000 it falls back
 * to the plain count format.
 */
export function formatCompact(value: number): string {
    const unit = compactUnits.find((u) => Math.abs(value) >= u.threshold)
    if (unit === undefined) return formatCount(value)
    return `${compactFormat.format(value / unit.threshold)}${unit.suffix}`
}
