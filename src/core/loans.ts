/**
 * Values built from the constants: the payment ladder and the pure loan math.
 * No UI imports here; everything is deterministic given (amount, rate).
 *
 * One request shape flows through the whole module: `rate` is the effective
 * per-interval rate the loan accrues at, already folded with the amortization
 * factor. The ladder and the simulators must read the same request, or the
 * ladder's floor no longer tracks the rate the simulation charges.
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

/** The effective per-interval rate a loan request accrues at: the literal rate
 * scaled down by the amortization factor, floored at the full rate. Callers
 * fold the factor in once, at the boundary, so the request they pass on is the
 * only rate the ladder and the simulators ever see. */
export function collectionRate(
    rate: number,
    amortizationFactor: number,
): number {
    return rate / Math.max(MIN_AMORTIZATION_FACTOR, amortizationFactor)
}

/**
 * The generated payment ladder: LADDER_SIZE payments from just above the
 * first-period interest upward. Single source for both the tables and the graph.
 *
 * The floor sits above the amortization cliff — the payment below which the
 * balance grows instead of shrinking — so every generated payment amortizes.
 * Under this module's dynamics (`cost -= payment; cost += interest(cost)`)
 * the cliff is `amount * rate / (1 + rate)`; the floor exceeds it by at least
 * 10% for every positive rate, because `1.1 * r > r / (1 + r)`.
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
    payment: number,
): PaycalcResult {
    const rate = request.rate
    let cost = request.amount
    let totalCost = request.amount
    let intervals = 0
    let payoff: PaycalcResult | undefined
    while (cost > 0) {
        // Bound the loop: a payment at or below the amortization cliff
        // (`amount * rate / (1 + rate)`) grows the balance forever. The
        // pre-refactor code had no guard here and ran to Infinity; the bound
        // turns that into an actionable error.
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
    payment: number,
): PaycalcSeries {
    const rate = request.rate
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
export function paycalcLadder(request: LoanRequest): PaycalcResult[] {
    return paymentLadder(request).map((payment) =>
        simulatePayment(request, payment),
    )
}

/** The full ladder of series, for the graph. */
export function paycalcSeries(request: LoanRequest): PaycalcSeries[] {
    return paymentLadder(request).map((payment) =>
        simulatePaymentSeries(request, payment),
    )
}
