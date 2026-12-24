import { fireEvent } from '@testing-library/react'

/** The few user actions the defect tests need, built on fireEvent (no user-event dependency). */
export const user = {
  async click(el: Element) {
    fireEvent.click(el)
  },
  async clear(el: Element) {
    fireEvent.change(el, { target: { value: '' } })
  },
  async type(el: Element, text: string) {
    const input = el as HTMLInputElement
    fireEvent.change(input, { target: { value: input.value + text } })
  },
  async selectOptions(el: Element, value: string) {
    fireEvent.change(el, { target: { value } })
  },
}
