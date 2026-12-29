/**
 * Values built from the constants: the payment ladder and the pure loan math.
 * No UI imports here; everything is deterministic given (amount, rate).
 */

import {
    LADDER_FLOOR_MARGIN,
    LADDER_SIZE,
    LADDER_STEP_FRACTION,
    MAX_SIMULATION_INTERVALS,
    MIN_AMORTIZATION_FACTOR,
} from './constants.ts'
import type { LoanRequest, PaycalcResult, PaycalcSeries } from './types.ts'

/** Interest accrued on a balance for one interval. */
export function interest(amount: number, rate: number): number {
    return amount * rate
}

/** The effective per-interval rate for a loan request. */
export function collectionRate(
    request: LoanRequest,
    amortizationFactor: number,
): number {
    return request.rate / Math.max(MIN_AMORTIZATION_FACTOR, amortizationFactor)
}

/**
 * The generated payment ladder: LADDER_SIZE payments from just above the
 * first-period interest upward. Single source for both the tables and the graph.
 */
export function paymentLadder(request: LoanRequest): number[] {
    const base = interest(request.amount, request.rate)
    const floor = base * LADDER_FLOOR_MARGIN
    const step = base * LADDER_STEP_FRACTION
    return Array.from({ length: LADDER_SIZE }, (_, i) => floor + step * i)
}

/** Simulate one payment amount against the loan until it is paid off. */
export function simulatePayment(
    request: LoanRequest,
    rate: number,
    payment: number,
): PaycalcResult {
    let cost = request.amount
    let totalCost = request.amount
    let intervals = 0
    let payoff: PaycalcResult | undefined
    while (cost > 0) {
        // Bound the loop: a payment too small to cover first-period interest grows
        // the balance forever. The pre-refactor code had no guard here and ran to
        // Infinity; the bound turns that into an actionable error.
        if (intervals >= MAX_SIMULATION_INTERVALS) {
            throw new Error(
                `Payment ${payment} never amortizes a loan of ${request.amount} at rate ${rate} ` +
                    `within ${MAX_SIMULATION_INTERVALS} intervals; use a payment from the generated ladder.`,
            )
        }
        if (cost - payment <= 0) {
            // The original records the row at the payoff step, before the final
            // subtraction and interest accrual below; keep that capture point.
            intervals++
            payoff = { payment, totalCost, intervals }
            cost -= payment
        }
        intervals++
        cost -= payment
        const accrued = interest(cost, rate)
        cost += accrued
        totalCost += accrued
    }
    // The loop either sets payoff (cost hit 0) or throws at the bound; it can
    // never exit with cost > 0 and payoff unset.
    return payoff as PaycalcResult
}

/** Simulate one payment amount keeping the full balance history for plotting. */
export function simulatePaymentSeries(
    request: LoanRequest,
    rate: number,
    payment: number,
): PaycalcSeries {
    let cost = request.amount
    let totalCost = request.amount
    const costLog: number[] = [cost]
    let interval = 0
    const intervals: number[] = [interval]
    while (cost > 0) {
        if (interval >= MAX_SIMULATION_INTERVALS) {
            throw new Error(
                `Payment ${payment} never amortizes a loan of ${request.amount} at rate ${rate} ` +
                    `within ${MAX_SIMULATION_INTERVALS} intervals; use a payment from the generated ladder.`,
            )
        }
        interval++
        cost -= payment
        const accrued = interest(cost, rate)
        cost += accrued
        totalCost += accrued
        costLog.push(totalCost)
        intervals.push(interval)
    }
    return { payment, costLog, intervals }
}

/** The full ladder of results: every generated payment, in ladder order. */
export function paycalcLadder(
    request: LoanRequest,
    rate: number,
): PaycalcResult[] {
    return paymentLadder(request).map((payment) =>
        simulatePayment(request, rate, payment),
    )
}

/** The full ladder of series, for the graph. */
export function paycalcSeries(
    request: LoanRequest,
    rate: number,
): PaycalcSeries[] {
    return paymentLadder(request).map((payment) =>
        simulatePaymentSeries(request, rate, payment),
    )
}
