/**
 * The graphing edge: turns core results into an SVG with d3. Imports the core
 * but nothing imports this module back.
 */

import * as d3 from 'd3'

import { paymentLadder, simulatePaymentSeries } from 'src/core/loans.ts'
import type { LoanRequest, PaycalcSeries } from 'src/core/types.ts'

/**
 * The graph plots every GRAPH_LADDER_MODULUS-th ladder payment plus the first,
 * so the curves stay readable at chart size.
 */
export const GRAPH_LADDER_MODULUS = 10

/** Fraction of the chart box the axes span; the rest is margin. */
const PLOT_FRACTION = 0.8

/** Payment amounts the graph plots: a readable subset of the full ladder. */
export function graphLadder(request: LoanRequest): number[] {
    return paymentLadder(request).filter(
        (_, i) => i === 0 || (i + 1) % GRAPH_LADDER_MODULUS === 0,
    )
}

/** Series for the plotted payments only. */
export function graphSeries(
    request: LoanRequest,
    rate: number,
): PaycalcSeries[] {
    return graphLadder(request).map((payment) =>
        simulatePaymentSeries(request, rate, payment),
    )
}

/**
 * Redraw the loan curves in the given svg element. The element is passed in
 * rather than looked up, so the caller owns the DOM id.
 */
export function renderPaymentsGraph(
    request: LoanRequest,
    rate: number,
    chart: SVGSVGElement,
): void {
    const series = graphSeries(request, rate)
    const selection: d3.Selection<SVGSVGElement, unknown, null, undefined> =
        d3.select(chart)
    selection.selectAll('*').remove()
    if (series.length === 0) return

    const bounds = chart.getBoundingClientRect()
    const costScale = d3
        .scaleLinear()
        .domain([0, Math.max(...series[0].costLog)])
        .range([0, bounds.height * PLOT_FRACTION])
    const intervalScale = d3
        .scaleLinear()
        .domain([0, Math.max(...series[0].intervals)])
        .range([0, bounds.width * PLOT_FRACTION])

    const line = d3
        .line<number>()
        .x((_, i) => intervalScale(series[0].intervals[i]))
        .y((d) => costScale(d))

    selection
        .append('g')
        .selectAll('path')
        .data(series)
        .join('path')
        .attr('d', (s) => line(s.costLog) ?? '')
        .attr('fill', 'none')
        .attr('stroke', 'currentColor')
        .attr('stroke-opacity', 0.6)
}
