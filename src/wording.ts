/**
 * The wording catalog: every string a person reads, keyed by where it appears.
 * Logic chooses which key applies; nothing here formats values.
 */

export const t = {
    app: {
        title: 'Loan Payment Calculator',
    },
    inputs: {
        initialAmount: 'Initial Amount',
        interestLiteral: 'Interest Literal',
        amortizationFactor: 'Amortization Factor',
        interestSuffix: 'interest',
        amortizedInterestSuffix: 'amortized interest',
    },
    results: {
        initialAmount: 'Initial Amount',
        interest: 'Interest',
        amortizedInterest: 'Amortized Interest',
        payment: 'Payment',
        intervals: 'Intervals',
        totalCost: 'Total Cost',
        pending: '. . .',
        drawingGraph: 'Drawing graph . . .',
    },
    numericInput: {
        awaitingInput: 'Awaiting input',
        valid: '✓',
        invalid: 'NaN',
    },
} as const
