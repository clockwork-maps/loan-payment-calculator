// biome-ignore-all assist/source/organizeImports: style imports stay in their own last block
import { html, LitElement, unsafeCSS } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { t } from 'src/wording.ts'

import shared from 'src/components.css?inline'

/**
 * A single validated numeric text input; emits `numeric-update` with the
 * parsed non-negative value, and shows a check/cross for valid/invalid input.
 */
@customElement('numeric-input')
export class NumericInput extends LitElement {
    @property({ type: String }) placeholder: string =
        t.numericInput.awaitingInput

    @property({ type: String }) legend: string = t.inputs.initialAmount

    // TypeScript private, not #private: legacy decorators cannot target # fields.
    @state() private display = '...'
    @state() private displayClass = 'displayMessage'
    @state() private amount = 0

    static styles = unsafeCSS(shared)

    render() {
        return html`
            <fieldset class="inputComponent">
                <legend class="iCLegend">${this.legend}</legend>
                <input
                    @input=${this.#parseNumeric}
                    class="userInput"
                    type="text"
                    placeholder=${this.placeholder}
                />
                <p class=${this.displayClass}>${this.display}</p>
            </fieldset>
        `
    }

    #parseNumeric(e: Event): void {
        const input = e.target as HTMLInputElement
        const raw = input.value
        if (raw !== '' && !Number.isNaN(Number(raw))) {
            this.display = t.numericInput.valid
            this.displayClass = 'displayMessage displayTrue'
            this.amount = Math.abs(Number(raw))
            this.dispatchEvent(
                new CustomEvent('numeric-update', {
                    bubbles: true,
                    detail: this.amount,
                }),
            )
        } else {
            this.display = t.numericInput.invalid
            this.displayClass = 'displayMessage displayFalse'
        }
    }
}

declare global {
    interface HTMLElementTagNameMap {
        'numeric-input': NumericInput
    }
}
