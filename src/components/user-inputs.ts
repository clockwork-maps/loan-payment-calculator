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
  @state() private _initialAmount = 0
  @state() private _interestLiteral = 0
  @state() private _amortizationFactor = 1

  static styles = [unsafeCSS(shared), unsafeCSS(host)]

  render() {
    const rate = collectionRate(
      { amount: this._initialAmount, rate: this._interestLiteral },
      this._amortizationFactor,
    )
    return html`
      <article class="controls">
        <h5 class="cTitle">${t.app.title}</h5>
        <div class="cBox">
          <numeric-input
            @numeric-update=${this._onInitialAmount}
            legend=${t.inputs.initialAmount}
          ></numeric-input>
          <p class="numericDisplay">${formatAmount(this._initialAmount)}</p>
        </div>
        <div class="cBox">
          <numeric-input
            @numeric-update=${this._onInterestLiteral}
            legend=${t.inputs.interestLiteral}
          ></numeric-input>
          <p class="numericDisplay">
            ${formatPercent(this._interestLiteral)} ${t.inputs.interestSuffix}
          </p>
        </div>
        <div class="cBox">
          <numeric-input
            @numeric-update=${this._onAmortizationFactor}
            legend=${t.inputs.amortizationFactor}
          ></numeric-input>
          <p class="numericDisplay">
            ${formatPercent(rate)} ${t.inputs.amortizedInterestSuffix}
          </p>
        </div>
      </article>
    `
  }

  private _onInitialAmount(e: CustomEvent): void {
    const update: number | undefined = e.detail
    if (update === undefined) return
    this._initialAmount = update
    this.dispatchEvent(
      new CustomEvent('cast-initial', {
        bubbles: true,
        detail: this._initialAmount,
      }),
    )
  }

  private _onInterestLiteral(e: CustomEvent): void {
    const update: number | undefined = e.detail
    if (update === undefined) return
    this._interestLiteral = update
    this.dispatchEvent(
      new CustomEvent('cast-literal', {
        bubbles: true,
        detail: this._interestLiteral,
      }),
    )
  }

  private _onAmortizationFactor(e: CustomEvent): void {
    const update: number | undefined = e.detail
    if (update === undefined) return
    this._amortizationFactor = Math.max(1, update)
    this.dispatchEvent(
      new CustomEvent('cast-amortization', {
        bubbles: true,
        detail: this._amortizationFactor,
      }),
    )
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'user-inputs': UserInputs
  }
}
