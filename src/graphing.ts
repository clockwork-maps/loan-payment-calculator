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

/**
 * Chart margins in px. Left is a floor, not a fixed value: the real left edge
 * is measured from the widest rendered y tick label (see renderPaymentsGraph).
 * Right is a small padding gap so the plot never sits flush against the svg
 * edge while still taking a maximal horizontal slice.
 */
const MARGIN = { top: 14, right: 15, bottom: 44, minLeft: 30 }

/** Gaps in px: caption to tick labels, tick labels to the axis line. */
const CAPTION_GAP = 15
const TICK_GAP = 8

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
    const innerHeight = Math.max(0, bounds.height - MARGIN.top - MARGIN.bottom)
    const maxCost = d3.max(series, (s) => d3.max(s.costLog) ?? 0) ?? 0
    const maxIntervals = d3.max(series, (s) => d3.max(s.intervals) ?? 0) ?? 0

    const curveColor = (index: number): string =>
        CURVE_COLORS[index % CURVE_COLORS.length]
    const dashed = (index: number): string | null =>
        index >= CURVE_COLORS.length ? '6 3' : null

    // The y axis positions itself: draw once at the floor, measure the widest
    // tick label, then redraw with the left edge set to fit it plus the caption.
    const gridY = selection.append('g').attr('class', 'chartGrid')
    const gridX = selection.append('g').attr('class', 'chartGrid')
    const yAxis = selection.append('g').attr('class', 'chartAxis')
    const xAxis = selection.append('g').attr('class', 'chartAxis')
    const yCaption = selection
        .append('text')
        .attr('class', 'chartAxisLabel')
        .attr('text-anchor', 'middle')
        .text(t.results.totalCost)
    const xCaption = selection
        .append('text')
        .attr('class', 'chartAxisLabel')
        .attr('text-anchor', 'middle')
        .text(t.results.intervals)
    // The caption is rotated, so its horizontal footprint is its height, not
    // its text length; reserving the length would waste the chart's width.
    const captionFootprint = yCaption.node()?.getBBox().height ?? 0

    const draw = (left: number, tickWidth: number): void => {
        const plotWidth = Math.max(0, bounds.width - left - MARGIN.right)
        const x = d3
            .scaleLinear()
            .domain([0, maxIntervals])
            .range([left, left + plotWidth])
        const y = d3
            .scaleLinear()
            .domain([0, maxCost])
            .range([MARGIN.top + innerHeight, MARGIN.top])

        // Grid first, so curves and axes draw over it.
        gridY.attr('transform', `translate(${left},0)`).call(
            d3
                .axisLeft(y)
                .ticks(5)
                .tickSize(-plotWidth)
                .tickFormat(() => ''),
        )
        gridX
            .attr('transform', `translate(0,${MARGIN.top + innerHeight})`)
            .call(
                d3
                    .axisBottom(x)
                    .ticks(6)
                    .tickSize(-innerHeight)
                    .tickFormat(() => ''),
            )

        yAxis.attr('transform', `translate(${left},0)`).call(
            d3
                .axisLeft(y)
                .ticks(5)
                .tickFormat((d) => formatCompact(Number(d))),
        )
        xAxis
            .attr('transform', `translate(0,${MARGIN.top + innerHeight})`)
            .call(
                d3
                    .axisBottom(x)
                    .ticks(6)
                    .tickFormat((d) => formatCount(Number(d))),
            )

        // Place the caption just left of the tick labels, rotated about its
        // own center, with CAPTION_GAP between it and the labels.
        yCaption.attr(
            'transform',
            `translate(${Math.max(6, left - tickWidth - CAPTION_GAP - captionFootprint / 2)},${
                MARGIN.top + innerHeight / 2
            }) rotate(-90)`,
        )
        xCaption
            .attr('x', left + plotWidth / 2)
            .attr('y', bounds.height - MARGIN.bottom + 30)
    }

    // Pass one: the axis at the floor, just wide enough to measure tick labels.
    draw(MARGIN.minLeft, 0)
    const measuredTickWidth = d3.max(
        yAxis.selectAll<SVGTextElement, unknown>('.tick text').nodes(),
        (node) => node.getBBox().width,
    )
    // The axis takes the maximum plot space: the left edge sits exactly far
    // enough out for the caption, the gap, and the widest tick label.
    const left = Math.max(
        MARGIN.minLeft,
        captionFootprint + CAPTION_GAP + (measuredTickWidth ?? 0) + TICK_GAP,
    )

    // Pass two: the axis sits exactly far enough out for its labels and caption.
    draw(left, measuredTickWidth ?? 0)

    const plotWidth = Math.max(0, bounds.width - left - MARGIN.right)
    const xScale = d3
        .scaleLinear()
        .domain([0, maxIntervals])
        .range([left, left + plotWidth])
    const yScale = d3
        .scaleLinear()
        .domain([0, maxCost])
        .range([MARGIN.top + innerHeight, MARGIN.top])

    series.forEach((s, index) => {
        const path = d3
            .line<number>()
            .x((_, i) => xScale(s.intervals[i]))
            .y((d) => yScale(d))(s.costLog)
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
            `translate(${left + plotWidth - 84},${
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
