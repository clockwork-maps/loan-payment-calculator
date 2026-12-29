/**
 * Loan math constants: the shape of the payment ladder and the input limits.
 * Imports nothing local.
 */

/** Number of payment amounts the ladder generates, one result row each. */
export const LADDER_SIZE = 40

/**
 * Ladder step 1: the lowest payment is the first-period interest plus this
 * margin. The margin sits above the amortization cliff — the payment at or
 * below which the balance grows instead of shrinking — so every generated
 * payment amortizes at any positive rate: `1.1 * r > r / (1 + r)` always.
 */
export const LADDER_FLOOR_MARGIN = 1.1

/** Ladder step 2: each next payment adds this fraction of the first interest. */
export const LADDER_STEP_FRACTION = 0.1

/** The amortization factor divides the rate, floored at 1; callers fold it
 * into the request once, so the ladder and the simulators share one rate. */
export const MIN_AMORTIZATION_FACTOR = 1

/** Results tables render the first half of the ladder on the left, rest on right. */
export const LADDER_COLUMN_SPLIT = 20

/**
 * Iteration bound for one simulation: payments from the ladder amortize far
 * inside it (worst pinned case: 62 intervals); a payment too small to cover
 * first-period interest would otherwise loop until the balance hits Infinity.
 */
export const MAX_SIMULATION_INTERVALS = 100_000
