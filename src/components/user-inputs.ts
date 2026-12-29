import { html, LitElement, unsafeCSS } from 'lit'
import { customElement, state } from 'lit/decorators.js'
import { collectionRate } from 'src/core/loans.ts'
import { formatAmount, formatPercent } from 'src/utilities/formatters.ts'
import { t } from 'src/wording.ts'

import './numeric-input.ts'

import host from 'src/components/styles/user-inputs.css?inline'
import shared from 'src/components.css?inline'

/** The three loan input fields and their formatted live readouts. */
@customElement('user-inputs')
export class UserInputs extends LitElement {
    // TypeScript private, not #private: legacy decorators cannot target # fields.
    @state() private initialAmount = 0
    @state() private interestLiteral = 0
    @state() private amortizationFactor = 1

    static styles = [unsafeCSS(shared), unsafeCSS(host)]

    render() {
        const rate = collectionRate(
            { amount: this.initialAmount, rate: this.interestLiteral },
            this.amortizationFactor,
        )
        return html`
            <article class="controls">
                <h5 class="cTitle">${t.app.title}</h5>
                <div class="cBox">
                    <numeric-input
                        @numeric-update=${this.#onInitialAmount}
                        legend=${t.inputs.initialAmount}
                    ></numeric-input>
                    <p class="numericDisplay">
                        ${formatAmount(this.initialAmount)}
                    </p>
                </div>
                <div class="cBox">
                    <numeric-input
                        @numeric-update=${this.#onInterestLiteral}
                        legend=${t.inputs.interestLiteral}
                    ></numeric-input>
                    <p class="numericDisplay">
                        ${formatPercent(this.interestLiteral)}
                        ${t.inputs.interestSuffix}
                    </p>
                </div>
                <div class="cBox">
                    <numeric-input
                        @numeric-update=${this.#onAmortizationFactor}
                        legend=${t.inputs.amortizationFactor}
                    ></numeric-input>
                    <p class="numericDisplay">
                        ${formatPercent(rate)}
                        ${t.inputs.amortizedInterestSuffix}
                    </p>
                </div>
            </article>
        `
    }

    #onInitialAmount(e: CustomEvent): void {
        const update: number | undefined = e.detail
        if (update === undefined) return
        this.initialAmount = update
        this.dispatchEvent(
            new CustomEvent('cast-initial', {
                bubbles: true,
                detail: this.initialAmount,
            }),
        )
    }

    #onInterestLiteral(e: CustomEvent): void {
        const update: number | undefined = e.detail
        if (update === undefined) return
        this.interestLiteral = update
        this.dispatchEvent(
            new CustomEvent('cast-literal', {
                bubbles: true,
                detail: this.interestLiteral,
            }),
        )
    }

    #onAmortizationFactor(e: CustomEvent): void {
        const update: number | undefined = e.detail
        if (update === undefined) return
        this.amortizationFactor = Math.max(1, update)
        this.dispatchEvent(
            new CustomEvent('cast-amortization', {
                bubbles: true,
                detail: this.amortizationFactor,
            }),
        )
    }
}

declare global {
    interface HTMLElementTagNameMap {
        'user-inputs': UserInputs
    }
}
