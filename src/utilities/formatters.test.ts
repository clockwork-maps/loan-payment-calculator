import { formatCompact } from 'src/utilities/formatters.ts'

import { describe, expect, it } from 'vitest'

describe('formatCompact', () => {
    it('falls back to the plain count format below 1,000', () => {
        expect(formatCompact(0)).toBe('0')
        expect(formatCompact(999)).toBe('999')
    })

    it('abbreviates thousands, millions, billions and trillions', () => {
        expect(formatCompact(1_234)).toBe('1.23k')
        expect(formatCompact(60_000_000)).toBe('60M')
        expect(formatCompact(1_902_828_950)).toBe('1.9B')
        expect(formatCompact(2_500_000_000_000)).toBe('2.5T')
    })

    it('keeps the sign and at most three significant digits', () => {
        expect(formatCompact(-2_500_000)).toBe('-2.5M')
        expect(formatCompact(18_742_531)).toBe('18.7M')
    })
})
