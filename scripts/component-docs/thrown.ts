/**
 * The message of a thrown value, for the modules that put it into a message of
 * their own.
 */

/** The value's `message`, as a template literal prints it. */
export const thrownMessage = (error: unknown): string =>
  String((error as { readonly message?: unknown }).message)
