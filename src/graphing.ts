/**
 * The graphing edge: turns core results into an SVG with d3. Imports the core
 * but nothing imports this module back.
 */

import * as d3 from 'd3'

import { paymentLadder, simulatePaymentSeries } from 'src/core/loans.ts'
import type { LoanRequest, PaycalcSeries } from 'src/core/types.ts'
import {
    formatAmount,
    formatCompact,
    formatCount,
} from 'src/utilities/formatters.ts'
import { t } from 'src/wording.ts'

/**
 * The graph plots every GRAPH_LADDER_MODULUS-th ladder payment plus the first,
 * so the curves stay readable at chart size.
 */
export const GRAPH_LADDER_MODULUS = 10

/** Curve colors, read from the design tokens; beyond the list, curves repeat with a dash. */
const CURVE_COLORS = [
    'var(--accentSaffron)',
    'var(--accentMGreen)',
    'var(--accentPRed)',
    'var(--accentOBlue)',
]

/** Chart margins in px: room for tick labels and the axis captions. */
const MARGIN = { top: 14, right: 14, bottom: 44, left: 76 }

/** Legend row height in px. */
const LEGEND_ROW = 14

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
 * Redraw the loan curves in the given svg element: grid, axes with formatted
 * ticks, one curve per plotted payment, and a legend. The element is passed in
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
    const innerWidth = Math.max(0, bounds.width - MARGIN.left - MARGIN.right)
    const innerHeight = Math.max(0, bounds.height - MARGIN.top - MARGIN.bottom)
    const maxCost = d3.max(series, (s) => d3.max(s.costLog) ?? 0) ?? 0
    const maxIntervals = d3.max(series, (s) => d3.max(s.intervals) ?? 0) ?? 0

    const x = d3
        .scaleLinear()
        .domain([0, maxIntervals])
        .range([MARGIN.left, MARGIN.left + innerWidth])
    const y = d3
        .scaleLinear()
        .domain([0, maxCost])
        .range([MARGIN.top + innerHeight, MARGIN.top])

    const curveColor = (index: number): string =>
        CURVE_COLORS[index % CURVE_COLORS.length]
    const dashed = (index: number): string | null =>
        index >= CURVE_COLORS.length ? '6 3' : null

    // Grid first, so curves and axes draw over it.
    selection
        .append('g')
        .attr('class', 'chartGrid')
        .attr('transform', `translate(${MARGIN.left},0)`)
        .call(
            d3
                .axisLeft(y)
                .ticks(5)
                .tickSize(-innerWidth)
                .tickFormat(() => ''),
        )
    selection
        .append('g')
        .attr('class', 'chartGrid')
        .attr('transform', `translate(0,${MARGIN.top + innerHeight})`)
        .call(
            d3
                .axisBottom(x)
                .ticks(6)
                .tickSize(-innerHeight)
                .tickFormat(() => ''),
        )

    selection
        .append('g')
        .attr('class', 'chartAxis')
        .attr('transform', `translate(${MARGIN.left},0)`)
        .call(
            d3
                .axisLeft(y)
                .ticks(5)
                .tickFormat((d) => formatCompact(Number(d))),
        )
    selection
        .append('g')
        .attr('class', 'chartAxis')
        .attr('transform', `translate(0,${MARGIN.top + innerHeight})`)
        .call(
            d3
                .axisBottom(x)
                .ticks(6)
                .tickFormat((d) => formatCount(Number(d))),
        )

    selection
        .append('text')
        .attr('class', 'chartAxisLabel')
        .attr(
            'transform',
            `translate(14,${MARGIN.top + innerHeight / 2}) rotate(-90)`,
        )
        .attr('text-anchor', 'middle')
        .text(t.results.totalCost)
    selection
        .append('text')
        .attr('class', 'chartAxisLabel')
        .attr('x', MARGIN.left + innerWidth / 2)
        .attr('y', bounds.height - MARGIN.bottom + 30)
        .attr('text-anchor', 'middle')
        .text(t.results.intervals)

    series.forEach((s, index) => {
        const path = d3
            .line<number>()
            .x((_, i) => x(s.intervals[i]))
            .y((d) => y(d))(s.costLog)
        const curve = selection
            .append('path')
            .attr('class', 'chartCurve')
            .attr('d', path ?? '')
            .style('stroke', curveColor(index))
        const curveDash = dashed(index)
        if (curveDash !== null) curve.style('stroke-dasharray', curveDash)
    })

    const legend = selection
        .append('g')
        .attr('class', 'chartLegend')
        .attr(
            'transform',
            `translate(${MARGIN.left + innerWidth - 84},${
                MARGIN.top + innerHeight - series.length * LEGEND_ROW - 4
            })`,
        )
    series.forEach((s, index) => {
        const row = legend
            .append('g')
            .attr('transform', `translate(0,${index * LEGEND_ROW})`)
        const legendLine = row
            .append('line')
            .attr('x2', 16)
            .style('stroke', curveColor(index))
        const dash = dashed(index)
        if (dash !== null) legendLine.style('stroke-dasharray', dash)
        row.append('text')
            .attr('x', 20)
            .attr('y', 3)
            .text(formatAmount(s.payment))
    })
}
