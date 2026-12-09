---
'@pathableai/styles': patch
---

Footer nav links (`a.pathable-footer__primary-link`, in the default and slim
footers) now break a word too long for their column inside the column. At
200% text a long word such as "Accessibility" no longer pushes the page
sideways; at large text sizes it may break mid-word instead. The big footer's
group headings are unchanged.
