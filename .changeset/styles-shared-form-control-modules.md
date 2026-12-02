---
'@pathableai/styles': minor
---

**Breaking change**: the shared form-control rules leave `css/button.css` for two new files, `css/shared-form-control.css` and `css/shared-form-control-box.css`. Form components no longer require `css/button.css`, because those rules style their markup, not the button's.

**Migration**: an application that imports single module files imports `css/shared-form-control.css` and, for input, input prefix and suffix, range, select and textarea, `css/shared-form-control-box.css`, where the component page lists them, in manifest order. It no longer needs `css/button.css` for form components. An application that imported only `css/button.css` to style form components must add the new files. No rule or rendering changes.
