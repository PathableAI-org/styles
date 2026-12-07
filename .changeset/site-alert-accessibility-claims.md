---
'@pathableai/styles': patch
---

The site alert component page now has an Accessibility section listing its
claims. Its The consumer owns says what the application checks: anything else
put in the body, and the surface around the banner. The claims hold on the
white page surface the examples use. The page also says that the message may
carry `pathable-paragraph`, which takes the site alert's text colour and limits
the line length to the paragraph measure, about 68 characters; the emergency
example shows this. The site alert no longer sets the
`--pathable-surface-text` hook itself: the nested `pathable-alert` it requires
already sets the same value, so nothing renders differently. The consumer owns
also says the urgency is never carried by colour or the icon alone.
