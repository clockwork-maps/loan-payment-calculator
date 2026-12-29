import { html, LitElement, unsafeCSS } from 'lit'
import { customElement, state } from 'lit/decorators.js'

import './calc-results.ts'
import './user-inputs.ts'

import host from 'src/components/styles/loan-paycalc.css?inline'
import shared from 'src/components.css?inline'

/** Root of the app: holds loan inputs and shows the results tables and graph. */
@customElement('loan-paycalc')
export class LoanPaycalc extends LitElement {
    // TypeScript private, not #private: legacy decorators cannot target # fields.
    @state() private initialAmount = 0
    @state() private interestLiteral = 0
    @state() private amortizationFactor = 1

    static styles = [unsafeCSS(shared), unsafeCSS(host)]

    #onInitialAmount(e: CustomEvent): void {
        const update: number | undefined = e.detail
        if (update !== undefined) this.initialAmount = update
    }

    #onInterestLiteral(e: CustomEvent): void {
        const update: number | undefined = e.detail
        if (update !== undefined) this.interestLiteral = update
    }

    #onAmortizationFactor(e: CustomEvent): void {
        const update: number | undefined = e.detail
        if (update !== undefined) this.amortizationFactor = Math.max(1, update)
    }

    render() {
        return html`
            <user-inputs
                @cast-initial=${this.#onInitialAmount}
                @cast-literal=${this.#onInterestLiteral}
                @cast-amortization=${this.#onAmortizationFactor}
            ></user-inputs>
            <calc-results
                .initialAmount=${this.initialAmount}
                .interestLiteral=${this.interestLiteral}
                .amortizationFactor=${this.amortizationFactor}
            ></calc-results>
        `
    }
}

declare global {
    interface HTMLElementTagNameMap {
        'loan-paycalc': LoanPaycalc
    }
}
