---
'@pathableai/react': patch
---

`SiteAlert` now imports the paragraph stylesheet, so
`textClassName="pathable-paragraph"` is styled without a separate import. The
emergency example uses it to make the message a paragraph, which takes the site
alert's text colour and the paragraph's line length of about 68 characters. The
installed `SiteAlert` guidance gains an Accessibility section, and its The
consumer owns now names anything else put in the message, the surface around
the banner, and wording that carries the urgency, since colour or the icon
alone never does.
