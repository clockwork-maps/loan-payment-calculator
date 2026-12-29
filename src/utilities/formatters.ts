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
