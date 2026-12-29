// biome-ignore-all assist/source/organizeImports: style imports stay in their own last block
import type { PropertyValues, TemplateResult } from 'lit'
import { html, LitElement, nothing, unsafeCSS } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { LADDER_COLUMN_SPLIT, LADDER_SIZE } from 'src/core/constants.ts'
import { collectionRate, paycalcLadder } from 'src/core/loans.ts'
import type { PaycalcResult } from 'src/core/types.ts'
import { renderPaymentsGraph } from 'src/graphing.ts'
import {
    formatAmount,
    formatCount,
    formatPercent,
} from 'src/utilities/formatters.ts'
import { t } from 'src/wording.ts'

import host from 'src/components/styles/calc-results.css?inline'
import shared from 'src/components.css?inline'

/** The results view: loan summary, the two payment tables, and the cost graph. */
@customElement('calc-results')
export class CalcResults extends LitElement {
    @property({ type: Number }) initialAmount = 0
    @property({ type: Number }) interestLiteral = 0
    @property({ type: Number }) amortizationFactor = 1

    // TypeScript private, not #private: legacy decorators cannot target # fields.
    @state() private results: PaycalcResult[] | null = null
    @state() private graphPending = false

    // Debounce handle for graph redraws; clearGraphTimer cancels the pending
    // timer so only the last keystroke's redraw ever fires.
    private graphTimer: ReturnType<typeof setTimeout> | null = null

    static styles = [unsafeCSS(shared), unsafeCSS(host)]

    #rate(): number {
        return collectionRate(
            { amount: this.initialAmount, rate: this.interestLiteral },
            this.amortizationFactor,
        )
    }

    #table(from: number, to: number): TemplateResult {
        const rows = Array.from({ length: to - from }, (_, i) => {
            const entry = this.results?.[from + i]
            if (entry === undefined) {
                return html`<tr>
                    <td>${t.results.pending}</td>
                    <td>${t.results.pending}</td>
                    <td>${t.results.pending}</td>
                </tr>`
            }
            return html`<tr>
                <td>${formatAmount(entry.payment)}</td>
                <td>${formatCount(entry.intervals)}</td>
                <td>${formatAmount(entry.totalCost)}</td>
            </tr>`
        })
        return html`
            <table class="payTable">
                <thead>
                    <tr>
                        <th>${t.results.payment}</th>
                        <th>${t.results.intervals}</th>
                        <th>${t.results.totalCost}</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                </tbody>
            </table>
        `
    }

    render() {
        const rate = this.#rate()
        return html`
            <section class="pageDisplay">
                <header class="loanInfo">
                    <h4 class="loanDetails">
                        ${t.results.initialAmount}:
                        <span class="lnumeric"
                            >${formatAmount(this.initialAmount)}</span
                        >
                    </h4>
                    <h4 class="loanDetails">
                        ${t.results.interest}:
                        <span class="lnumeric"
                            >${formatPercent(this.interestLiteral)}</span
                        >
                    </h4>
                    <h4 class="loanDetails">
                        ${t.results.amortizedInterest}:
                        <span class="lnumeric">${formatPercent(rate)}</span>
                    </h4>
                </header>
                <article class="payTables">
                    ${this.#table(0, LADDER_COLUMN_SPLIT)}
                    ${this.#table(LADDER_COLUMN_SPLIT, LADDER_SIZE)}
                </article>
                <article class="graphicalDisplay">
                    <svg id="chart"></svg>
                    ${
                        this.graphPending
                            ? html`<p class="graphPending">
                                  ${t.results.drawingGraph}
                              </p>`
                            : nothing
                    }
                </article>
            </section>
        `
    }

    updated(changed: PropertyValues<this>): void {
        const primaryChanged =
            changed.has('initialAmount') ||
            changed.has('interestLiteral') ||
            changed.has('amortizationFactor')
        if (!primaryChanged) return
        const nonZero = this.initialAmount !== 0 && this.interestLiteral !== 0
        if (!nonZero) {
            this.clearGraphTimer()
            this.graphPending = false
            return
        }
        this.results = paycalcLadder(
            { amount: this.initialAmount, rate: this.interestLiteral },
            this.#rate(),
        )
        this.scheduleGraphRender()
    }

    override disconnectedCallback(): void {
        super.disconnectedCallback()
        this.clearGraphTimer()
    }

    /** Wait for input to settle, then draw; show the pending message meanwhile. */
    scheduleGraphRender(): void {
        this.clearGraphTimer()
        this.graphPending = true
        this.graphTimer = setTimeout(() => {
            this.graphTimer = null
            this.graphPending = false
            const chart = this.renderRoot.querySelector('#chart')
            if (chart instanceof SVGSVGElement) {
                renderPaymentsGraph(
                    {
                        amount: this.initialAmount,
                        rate: this.interestLiteral,
                    },
                    this.#rate(),
                    chart,
                )
            }
        }, 250)
    }

    clearGraphTimer(): void {
        if (this.graphTimer === null) return
        clearTimeout(this.graphTimer)
        this.graphTimer = null
    }
}

declare global {
    interface HTMLElementTagNameMap {
        'calc-results': CalcResults
    }
}
