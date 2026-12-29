import { html, LitElement, unsafeCSS } from 'lit'
import { customElement, state } from 'lit/decorators.js'

import './calc-results.ts'
import './user-inputs.ts'

import host from 'src/components/styles/loan-paycalc.css?inline'
import shared from 'src/components.css?inline'

/** Root of the app: holds loan inputs and shows the results tables and graph. */
@customElement('loan-paycalc')
export class LoanPaycalc extends LitElement {
  @state() private _initialAmount = 0
  @state() private _interestLiteral = 0
  @state() private _amortizationFactor = 1

  static styles = [unsafeCSS(shared), unsafeCSS(host)]

  render() {
    return html`
      <user-inputs
        @cast-initial=${this._onInitialAmount}
        @cast-literal=${this._onInterestLiteral}
        @cast-amortization=${this._onAmortizationFactor}
      ></user-inputs>
      <calc-results
        .initialAmount=${this._initialAmount}
        .interestLiteral=${this._interestLiteral}
        .amortizationFactor=${this._amortizationFactor}
      ></calc-results>
    `
  }

  private _onInitialAmount(e: CustomEvent): void {
    const update: number | undefined = e.detail
    if (update !== undefined) this._initialAmount = update
  }

  private _onInterestLiteral(e: CustomEvent): void {
    const update: number | undefined = e.detail
    if (update !== undefined) this._interestLiteral = update
  }

  private _onAmortizationFactor(e: CustomEvent): void {
    const update: number | undefined = e.detail
    if (update !== undefined) this._amortizationFactor = Math.max(1, update)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'loan-paycalc': LoanPaycalc
  }
}
