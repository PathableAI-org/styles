---
'@pathableai/react': patch
---

`SiteAlert` now imports the paragraph stylesheet, so
`textClassName="pathable-paragraph"` is styled without a separate import. The
emergency example uses it to make the message a paragraph, which takes the site
alert's text colour and the paragraph's line length of about 68 characters.
