import { act, fireEvent } from '@testing-library/react'

// Minimal stand-in for @testing-library/user-event, which this app does not depend on.
export const user = {
  clear: async (el: HTMLElement) => act(async () => void fireEvent.change(el, { target: { value: '' } })),
  type: async (el: HTMLElement, text: string) =>
    act(async () => void fireEvent.change(el, { target: { value: (el as HTMLInputElement).value + text } })),
  selectOptions: async (el: HTMLElement, value: string) =>
    act(async () => void fireEvent.change(el, { target: { value } })),
  click: async (el: HTMLElement) => act(async () => void fireEvent.click(el)),
}
