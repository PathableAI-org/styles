/**
 * The focus facts a step records before it acts, and the one function that
 * computes them. It runs in the page (`page.evaluate(focusFacts)`), so it uses
 * nothing outside itself.
 *
 * Tabbable elements are those, in document order, that are focusable with a
 * tab index of 0 or more, not disabled (including inside a disabled
 * fieldset), not inert, rendered and visible; a link without href counts only
 * with an explicit tabindex attribute.
 *
 * @returns {{ focusedBefore: boolean, firstTabbable: boolean, lastTabbable: boolean }}
 */
export function focusFacts() {
  const active = document.activeElement
  const focusedBefore = Boolean(active) && active !== document.body
  const tabbable = [...document.querySelectorAll('*')].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled') &&
      !element.closest('[inert]') &&
      !(
        element.matches('a, area') &&
        !element.hasAttribute('href') &&
        !element.hasAttribute('tabindex')
      ) &&
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden',
  )
  return {
    focusedBefore,
    firstTabbable: focusedBefore && tabbable[0] === active,
    lastTabbable: focusedBefore && tabbable.at(-1) === active,
  }
}
