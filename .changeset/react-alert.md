---
'@pathableai/react': minor
---

Adds the `Alert` component: a block-level message with a coloured bar, an optional status icon, an optional heading and a short text. It replaces the earlier `Alert` source, which was never exported. Choose the look with `status` (`info`, `success`, `warning`, `error` or `emergency`; omitted, there is no status modifier), `size` (`slim`) and `icon` (`no-icon`), and the element with `as` (`div`, the default, or `section`). A `heading` needs a `headingLevel` of 2 to 6, and the types refuse either without the other. `children` is the message, rendered in a paragraph; a list after the text is not offered yet. Add utilities with `bodyClassName`, `headingClassName` and `textClassName`. Alert adds no role: pass `role` or `aria-label` as native attributes. It renders as a server component without client JavaScript and imports its own CSS, including the dark-background CSS its on-dark-background example needs.
