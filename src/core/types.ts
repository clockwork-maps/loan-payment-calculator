/**
 * Types derived from the constants: one definition of each shape the core uses.
 */

/** One simulated repayment run at a fixed payment amount. */
export interface PaycalcResult {
    /** The payment amount subtracted each interval. */
    payment: number
    /** Principal plus interest paid across the whole run. */
    totalCost: number
    /** Number of payment intervals until the loan is fully paid. */
    intervals: number
}

/** One simulated run keeping its balance history, for plotting. */
export interface PaycalcSeries {
    /** The payment amount subtracted each interval. */
    payment: number
    /** Cumulative cost after each interval, starting with the initial balance. */
    costLog: number[]
    /** Interval counter after each step, starting at 0. */
    intervals: number[]
}

/** A loan request: balance owed plus the per-interval interest rate. */
export interface LoanRequest {
    amount: number
    rate: number
}

/** The full ladder result: one entry per generated payment. */
export type PaycalcLadder = readonly PaycalcResult[]
