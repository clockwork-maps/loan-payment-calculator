/**
 * Characterization tests for the core loan math. Values were pinned against
 * the pre-refactor implementation (commit ee2a720) before the refactor, so a
 * green run here means the refactor changed no numbers.
 */

import { describe, expect, it } from 'vitest'

import { LADDER_SIZE } from './constants.ts'
import {
    collectionRate,
    interest,
    paycalcLadder,
    paymentLadder,
    simulatePayment,
} from './loans.ts'

const LOAN = { amount: 1000, rate: 0.18 }

describe('interest and collection rate', () => {
    it('accrued interest is amount times rate', () => {
        expect(interest(1000, 0.18)).toBe(180)
    })

    it('amortization factor divides the rate, floored at 1', () => {
        expect(collectionRate(LOAN.rate, 1)).toBeCloseTo(0.18, 10)
        expect(collectionRate(LOAN.rate, 2)).toBeCloseTo(0.09, 10)
        // Below the floor, the factor clamps to 1: rate is unchanged, not raised.
        expect(collectionRate(LOAN.rate, 0.5)).toBeCloseTo(0.18, 10)
    })
})

describe('payment ladder', () => {
    it('generates LADDER_SIZE payments from 1.1x first interest upward', () => {
        const ladder = paymentLadder(LOAN)
        expect(ladder).toHaveLength(LADDER_SIZE)
        const base = interest(LOAN.amount, LOAN.rate)
        expect(ladder[0]).toBeCloseTo(base * 1.1, 10)
        expect(ladder[1]).toBeCloseTo(base * 1.1 + base * 0.1, 10)
        expect(ladder[39]).toBeCloseTo(900, 6)
    })
})

describe('simulatePayment', () => {
    it('matches the pinned pre-refactor result for the first ladder payment', () => {
        const payment = paymentLadder(LOAN)[0]
        const result = simulatePayment(LOAN, payment)
        expect(result.payment).toBe(198.00000000000003)
        expect(result.totalCost).toBeCloseTo(1761.8599576041556, 9)
        expect(result.intervals).toBe(9)
    })

    it('matches the pinned pre-refactor result for the top ladder payment', () => {
        const result = simulatePayment(LOAN, 900)
        expect(result.totalCost).toBeCloseTo(1018, 9)
        expect(result.intervals).toBe(2)
    })

    // The loop guard bounds runs that can never amortize: a payment too small
    // to cover the first period's interest grows the balance forever (verified
    // against the pre-refactor code, which ran to Infinity with no guard).
    // Ladder payments always terminate far inside the bound.
    it('throws instead of looping forever on an un-amortizable payment', () => {
        expect(() => simulatePayment(LOAN, 0)).toThrow(/never amortizes/)
        expect(() => simulatePayment(LOAN, 1)).toThrow(/never amortizes/)
    })
})

describe('paycalcLadder', () => {
    it('returns one pinned result per ladder payment', () => {
        const results = paycalcLadder(LOAN)
        expect(results).toHaveLength(LADDER_SIZE)
        expect(results[0].intervals).toBe(9)
        expect(results[0].totalCost).toBeCloseTo(1761.8599576041556, 9)
        expect(results[39].intervals).toBe(2)
        expect(results[39].totalCost).toBeCloseTo(1018, 9)
    })

    it('matches pinned results for a large mortgage-like loan', () => {
        const mortgage = { amount: 250000, rate: 0.035 }
        const results = paycalcLadder(mortgage)
        expect(results[0].totalCost).toBeCloseTo(589423.8411508866, 6)
        expect(results[0].intervals).toBe(62)
        expect(results[39].totalCost).toBeCloseTo(273214.7531279118, 6)
        expect(results[39].intervals).toBe(7)
    })

    it('matches pinned results for a small loan', () => {
        const small = { amount: 500, rate: 0.05 }
        const results = paycalcLadder(small)
        expect(results[0].totalCost).toBeCloseTo(1132.120918550857, 6)
        expect(results[0].intervals).toBe(42)
        expect(results[39].totalCost).toBeCloseTo(542.04921875, 9)
        expect(results[39].intervals).toBe(5)
    })

    it('never pays off faster with a larger payment', () => {
        const results = paycalcLadder(LOAN)
        for (let i = 1; i < results.length; i++) {
            expect(results[i].intervals).toBeLessThanOrEqual(
                results[i - 1].intervals,
            )
        }
    })
})

describe('amortization factor coupling', () => {
    // The ladder and the simulators must read the same rate: the factor folds
    // into the request once, at the boundary, so the ladder's floor tracks the
    // rate the simulation actually charges.
    it('builds the ladder from the effective rate, not the literal rate', () => {
        const literal = { amount: 1000, rate: 0.18 }
        const request = {
            amount: literal.amount,
            rate: collectionRate(literal.rate, 2),
        }
        const ladder = paymentLadder(request)
        const effectiveBase = interest(request.amount, request.rate)
        expect(ladder[0]).toBeCloseTo(effectiveBase * 1.1, 10)
        // The literal-rate ladder would start at 1.1 * 180 = 198; the effective
        // one starts at half that.
        expect(ladder[0]).toBeCloseTo(99, 10)
    })

    it('keeps every ladder payment amortizing at the effective rate', () => {
        const request = {
            amount: 1000,
            rate: collectionRate(0.18, 2),
        }
        const results = paycalcLadder(request)
        for (const result of results) {
            expect(result.intervals).toBeGreaterThan(0)
        }
    })
})
