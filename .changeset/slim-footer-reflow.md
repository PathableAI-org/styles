---
'@pathableai/styles': patch
---

Fix the slim footer scrolling sideways between 480px and 1023px when the text
is enlarged to 200%. The contact address row no longer extends past its
column at those widths; the footer looks the same at 100% text and at every
other width.
