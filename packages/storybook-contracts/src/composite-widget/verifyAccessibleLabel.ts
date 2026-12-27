import { verifyLabeledControl } from './verifyLabeledControl.js'

/**
 * Shared capability: a form control resolves through its accessible label.
 *
 * An alias of the renderer-neutral label query `verifyLabeledControl`.
 */
export const verifyAccessibleLabel = verifyLabeledControl
