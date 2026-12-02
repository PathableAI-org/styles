---
'@pathableai/react': minor
---

Adds the official `SummaryBox` component: a bordered box with a heading and a short body, rendered as a `<section>` named by its heading. Pass `heading`, a required `headingLevel` (`2` to `6`) and the text as children, such as a `List`, paragraphs or plain text. The component generates the heading `id` and sets `aria-labelledby`; pass `headingId` to choose the `id`, and `aria-labelledby` is not accepted. `bodyClassName`, `headingClassName` and `textClassName` add utility classes to the parts; `ref` and native attributes go to the section. It renders as a server component without client JavaScript and imports its own CSS. This replaces the unexported legacy `SummaryBox`.
