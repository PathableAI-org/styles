# @pathableai/styles

## 0.9.0

### Minor Changes

- [#1565](https://github.com/PathableAI-org/styles/pull/1565) [`ac8ddc7`](https://github.com/PathableAI-org/styles/commit/ac8ddc7b3823e9c6c9ca3037b0b26091236e63ac) - Button: a `pathable-button` with `aria-pressed="true"` is now drawn in its variant's pressed (`:active`) colours with a ring in its text colour set in from the edge (just outside the text of an unstyled button), and with a highlight border and ring in forced colours. A disabled button and buttons in a segmented Button group look as before. The package ships no JavaScript, so the application sets the attribute; the toggle behaviour is available in `@pathableai/react` only for now.

- [#1606](https://github.com/PathableAI-org/styles/pull/1606) [`c1d19d7`](https://github.com/PathableAI-org/styles/commit/c1d19d740b4cd5fb68c2f754972e8e2865863574) - Adds the `pathable-footer__primary-link-button` class, for a disclosure button
  inside a big footer group heading.

  - The button takes the heading's text and draws a chevron that follows
    `aria-expanded`.
  - The application supplies the script that shows and hides the links.

- [#1603](https://github.com/PathableAI-org/styles/pull/1603) [`108fc08`](https://github.com/PathableAI-org/styles/commit/108fc08a0e9d462621374cce6c7a19dd4cfaf23f) - Table: a `thead th` with `aria-sort="ascending"` or `aria-sort="descending"` in a `pathable-table` now has an up or down arrow after its content, in addition to its shading, which is now a documented guarantee. A new class, `pathable-table__header-button`, makes a `<button>` in a header cell of the table's `<thead>` read as the header text, with a visible focus indicator, a target of at least 24 px and, in a column without `aria-sort`, an icon of up and down triangles. The package ships no JavaScript, so the application handles the press, sets the attribute and orders the rows; sortable columns are available in `@pathableai/react` only for now.

- [#1605](https://github.com/PathableAI-org/styles/pull/1605) [`bde770d`](https://github.com/PathableAI-org/styles/commit/bde770dbebdcb1043bc3b217294cb36bc5a3f19c) - Text input: new classes `pathable-text-input`, the wrapper of a password field, and `pathable-text-input__toggle`, a link-styled "Show password" toggle button that has a ring while it has `aria-pressed="true"`. The package ships no JavaScript, so the application runs the toggle; the toggle behaviour is available in `@pathableai/react` only for now.

### Patch Changes

- [#1598](https://github.com/PathableAI-org/styles/pull/1598) [`3d3136e`](https://github.com/PathableAI-org/styles/commit/3d3136e3dcd374c6e9b33254f3ab2889243b7247) - A new internal file, `dist/internal/banner.css`, holds the styles of a banner
  that says a site is official, with a panel that shows how to tell. It is not
  part of `styles.css`, `components.css` or any entry point, and consumers should
  not use it.

- [#1602](https://github.com/PathableAI-org/styles/pull/1602) [`4bd10c9`](https://github.com/PathableAI-org/styles/commit/4bd10c9029314d7a98a9051404f666ecb62e4221) - A new internal file, `dist/internal/character-count.css`, holds the styles of a
  character count. It is not part of `styles.css`, `components.css` or any entry
  point, and consumers should not use it.

- [#1562](https://github.com/PathableAI-org/styles/pull/1562) [`cd5ae85`](https://github.com/PathableAI-org/styles/commit/cd5ae8551e025eb6230a7c83ba9f6aad949e44b3) - A new internal file, `dist/internal/combo-box.css`, holds the styles of a combo
  box: a text field with a clear button, a list button and a list of options. It
  is not part of `styles.css`, `components.css` or any entry point, and consumers
  should not use it.

- [#1619](https://github.com/PathableAI-org/styles/pull/1619) [`75d463d`](https://github.com/PathableAI-org/styles/commit/75d463d674ba1041f2df5942c1b4bfe70cab3165) - The component index, `components/index.md`, now lists Combo box as available
  only through `@pathableai/react`.

- [#1569](https://github.com/PathableAI-org/styles/pull/1569) [`1cae939`](https://github.com/PathableAI-org/styles/commit/1cae93945d60da9b6f664bd959dab7a90bdb745e) - A new internal file, `dist/internal/date-picker.css`, holds the styles of a date
  picker: a text field with a button and a calendar of days, months and years. It
  is not part of `styles.css`, `components.css` or any entry point, and consumers
  should not use it.

- [#1624](https://github.com/PathableAI-org/styles/pull/1624) [`b07c82b`](https://github.com/PathableAI-org/styles/commit/b07c82b459e186a7b3339e151dd3f36006ea28b3) - The component index, `components/index.md`, now lists Date picker as available
  only through `@pathableai/react`.

- [#1571](https://github.com/PathableAI-org/styles/pull/1571) [`4e46d98`](https://github.com/PathableAI-org/styles/commit/4e46d98009cc773e3bf582a3524be7da83acbdf2) - A new internal file, `dist/internal/date-range-picker.css`, holds the styles of a
  date range picker: a start date and an end date, each a text field with a button
  and a calendar that shows the chosen range. It is not part of `styles.css`,
  `components.css` or any entry point, and consumers should not use it.

- [#1643](https://github.com/PathableAI-org/styles/pull/1643) [`1457a27`](https://github.com/PathableAI-org/styles/commit/1457a2738d4483ce634243fd6ffdc7b2c1509972) - The component index, `components/index.md`, now lists Date range picker as
  available only through `@pathableai/react`.

- [#1610](https://github.com/PathableAI-org/styles/pull/1610) [`8144691`](https://github.com/PathableAI-org/styles/commit/8144691074ef39d27fd1b8b61a4dff370269b6de) - Adds the internal stylesheet `dist/internal/file-input.css`, which
  `@pathableai/react`'s `FileInput` imports.

  - It is in no entry point and its classes are not for consumers to apply.
  - Importing it also gives every `input[type="file"]` on the page the USWDS
    file field spacing and removes its border.

- [#1606](https://github.com/PathableAI-org/styles/pull/1606) [`c1d19d7`](https://github.com/PathableAI-org/styles/commit/c1d19d740b4cd5fb68c2f754972e8e2865863574) - The installed `pathable-footer` component page now says that collapsing the big
  footer's link groups on narrow screens is available in `@pathableai/react` only
  for now.

- [#1557](https://github.com/PathableAI-org/styles/pull/1557) [`c806f51`](https://github.com/PathableAI-org/styles/commit/c806f51a1a6772b975876f0c82f4e80675e80b40) - A new internal file, `dist/internal/header.css`, holds the styles of a site
  header: basic and extended layouts, a megamenu and a mobile menu drawer. It is
  not part of `styles.css`, `components.css` or any entry point, and consumers
  should not use it.

- [#1628](https://github.com/PathableAI-org/styles/pull/1628) [`dc39f94`](https://github.com/PathableAI-org/styles/commit/dc39f94cdb70a58396cd449b62fa60fe908c153f) - The internal header stylesheet, `dist/internal/header.css`, draws the hover bar
  of the navigation items so that the colour behind their text can be determined.
  The bar looks the same.

- [#1613](https://github.com/PathableAI-org/styles/pull/1613) [`ba31cd1`](https://github.com/PathableAI-org/styles/commit/ba31cd135204ad4686855c78f907308c4e27bbe9) - A new internal file, `dist/internal/in-page-navigation.css`, holds the styles of
  a navigation to the sections of a page. It is not part of `styles.css`,
  `components.css` or any entry point, and consumers should not use it.

- [#1614](https://github.com/PathableAI-org/styles/pull/1614) [`69800f9`](https://github.com/PathableAI-org/styles/commit/69800f9f0f057f2add1c007f7b5540b66818ec0a) - A new internal file, `dist/internal/input-mask.css`, holds the styles of an input
  mask. It is not part of `styles.css`, `components.css` or any entry point, and
  consumers should not use it.

- [#1611](https://github.com/PathableAI-org/styles/pull/1611) [`343f944`](https://github.com/PathableAI-org/styles/commit/343f94455f52907947378724701f9d235e600dd7) - A new internal file, `dist/internal/language-selector.css`, holds the styles of
  a selector of the site's languages. It is not part of `styles.css`,
  `components.css` or any entry point, and consumers should not use it.

- [#1555](https://github.com/PathableAI-org/styles/pull/1555) [`297102d`](https://github.com/PathableAI-org/styles/commit/297102dddf7f2bf387696bba0ccfec2cfcd3f3f7) - A new internal file, `dist/internal/modal.css`, holds the styles of a modal
  `<dialog>` with a large size and a forced-action form, with the scrim on its
  backdrop. It is not part of `styles.css`, `components.css` or any entry point,
  and consumers should not use it. The package's component index lists Modal as
  available only through `@pathableai/react`.

- [#1594](https://github.com/PathableAI-org/styles/pull/1594) [`43da321`](https://github.com/PathableAI-org/styles/commit/43da32119b8313d083967adf21d12c81667c9ada) - The README now says that `@pathableai/react/styles.css` loads every component's
  CSS in the order of the CSS manifest, and that React components import no
  component CSS except a component's internal stylesheet.

- [#1621](https://github.com/PathableAI-org/styles/pull/1621) [`bec9f55`](https://github.com/PathableAI-org/styles/commit/bec9f55bf0b16c2ef3976713a889b9a1833b3782) - The component index, `components/index.md`, now lists Time picker as available
  only through `@pathableai/react`. A new internal file,
  `dist/internal/time-picker.css`, holds its styles; it is not part of any entry
  point, and consumers should not use it.

- [#1615](https://github.com/PathableAI-org/styles/pull/1615) [`1a6dc9a`](https://github.com/PathableAI-org/styles/commit/1a6dc9ab12d5b70df59fcd1df637b9b7a1bfdab8) - A new internal file, `dist/internal/tooltip.css`, holds the styles of a
  tooltip. It is not part of `styles.css`, `components.css` or any entry point,
  and consumers should not use it.

- [#1604](https://github.com/PathableAI-org/styles/pull/1604) [`532314f`](https://github.com/PathableAI-org/styles/commit/532314ff31eb378fe9b309c4bcbd0ef4d18bd13f) - A new internal file, `dist/internal/validation.css`, holds the styles of a text
  field with a checklist of requirements. It is not part of `styles.css`,
  `components.css` or any entry point, and consumers should not use it. The
  package's component index lists Validation as available only through
  `@pathableai/react`.

## 0.8.1

### Patch Changes

- [#1455](https://github.com/PathableAI-org/styles/pull/1455) [`ca22cd3`](https://github.com/PathableAI-org/styles/commit/ca22cd3b014dec31881e66f8bb387063c87aa341) - The internal file `dist/internal/accordion.css` now holds the styles of the
  accordion in place of the placeholder rule: a single-open and a multiple-open
  accordion, with a bordered variant, and the plus and minus icon at the end of
  each heading button. It is not part of `styles.css`, `components.css` or any
  entry point, and consumers should not use it.

- [#1457](https://github.com/PathableAI-org/styles/pull/1457) [`7ff182c`](https://github.com/PathableAI-org/styles/commit/7ff182c064bcab6c3df1a68289d91ea50a482ed4) - The component pages in the installed guidance now say `kind: component` where they said `kind: static`, and `components/index.md` labels each component `(component)` instead of `(static)`. The pages' content and the CSS are unchanged.

- [#1463](https://github.com/PathableAI-org/styles/pull/1463) [`b622939`](https://github.com/PathableAI-org/styles/commit/b622939381f54a1f037c2c79a836fbff0daeb66b) - The installed component guidance now lists the accordion as available only
  through `@pathableai/react`.

## 0.8.0

### Minor Changes

- [#1213](https://github.com/PathableAI-org/styles/pull/1213) [`b920ad1`](https://github.com/PathableAI-org/styles/commit/b920ad1538c35595d4731b6d49c9ad0675be0351) - **Breaking change**: `pathable-breadcrumb--truncate` no longer keeps the trail
  on one line. From 480px a trail with it wraps onto further lines like the
  default trail, instead of cutting its text off with an ellipsis, which lost
  text at 200% text and under text spacing.

  **Migration**: no markup change is needed; a truncated trail now takes as many
  lines as its labels need. Where a layout depends on a one-line trail, such as a
  fixed-height header, give the header room to grow or shorten the labels. The
  class can be removed from markup.

- [#1080](https://github.com/PathableAI-org/styles/pull/1080) [`7801f77`](https://github.com/PathableAI-org/styles/commit/7801f77d52f45b0fecee03f6ce3570804f792244) - Adds a link from the installed `components/SKILL.md` to the accessibility claims report attached to the version's GitHub release.

### Patch Changes

- [#1220](https://github.com/PathableAI-org/styles/pull/1220) [`feed2ca`](https://github.com/PathableAI-org/styles/commit/feed2ca07c01b7335caa9c89bd2cf7fe5c29739d) - The alert component page now has an Accessibility section listing its claims.
  Its The consumer owns says what the application checks: anything else put in
  the body, and the surface around the alert. The claims hold on the white page
  surface the examples use. The page also says that the message may also carry
  `pathable-paragraph`, which takes the alert's text colour and limits the line
  length to the paragraph measure, about 68 characters; the emergency example
  shows this. The compiled CSS does not change.

- [#1339](https://github.com/PathableAI-org/styles/pull/1339) [`6605e22`](https://github.com/PathableAI-org/styles/commit/6605e22d18a91565b48bd24cfddde564cf2dac79) - A `pathable-tag` in an alert inside `pathable-dark-background` keeps its white
  text on its grey fill, instead of turning dark blue.

- [#1346](https://github.com/PathableAI-org/styles/pull/1346) [`39c6bfe`](https://github.com/PathableAI-org/styles/commit/39c6bfe68dbcb444ee28345fbabc7a0c82dfc2f5) - Big footer group links (`.pathable-footer__secondary-link a`) now break a word
  too long for their column inside the column. At 200% text, from the desktop
  width up, a long word such as "Accessibility" no longer runs across the gutter
  over the next column's links; at large text sizes it may break mid-word
  instead.

- [#1213](https://github.com/PathableAI-org/styles/pull/1213) [`b920ad1`](https://github.com/PathableAI-org/styles/commit/b920ad1538c35595d4731b6d49c9ad0675be0351) - The installed breadcrumb page gains its Accessibility section and The consumer
  owns text on what the claims leave to the application.

- [#1213](https://github.com/PathableAI-org/styles/pull/1213) [`b920ad1`](https://github.com/PathableAI-org/styles/commit/b920ad1538c35595d4731b6d49c9ad0675be0351) - `pathable-breadcrumb` now draws its separators and back arrow in forced
  colours, instead of leaving them out.

- [#1288](https://github.com/PathableAI-org/styles/pull/1288) [`f7ee7a5`](https://github.com/PathableAI-org/styles/commit/f7ee7a534bbeade2999e05f0f5bbd83e52597544) - `pathable-breadcrumb` now keeps each separator on the line of the link it
  follows, instead of wrapping it onto a line of its own when the link fills its
  line. This showed from 480px in trails with long labels, for example at 200%
  text. The gap before each separator is now drawn by the stylesheet, so markup
  without a space before `</li>` gets the same gap as markup with one.

- [#1238](https://github.com/PathableAI-org/styles/pull/1238) [`f902c47`](https://github.com/PathableAI-org/styles/commit/f902c47822c332892f4c1870572a3c397012a675) - The installed button page gains its Accessibility section and The consumer owns
  text on what the claims leave to the application: why a disabled button is
  unavailable, the surfaces the claims hold on, and room for the focus ring, which
  is drawn 0.25rem outside the button, so buttons laid out without a
  `pathable-button-group` need space between them. Its styles and disabled
  examples now lay the buttons out in a `pathable-button-group`, so stacked
  buttons and wrapped rows leave room for each focus ring.

- [#1152](https://github.com/PathableAI-org/styles/pull/1152) [`68aa71a`](https://github.com/PathableAI-org/styles/commit/68aa71a6e1c66358fb0f1a25748eec3cde68636e) - The installed button group page gains its Accessibility section and The
  consumer owns text on what the claims leave to the application. Below a
  viewport width of 20em (320 px at the default text size: a screen narrower than
  320 px, or a narrow screen with enlarged text), a segmented
  group becomes one joined column of full-width buttons instead of pushing the
  page sideways. In forced colours the current segment of a segmented group is
  drawn in the system selected-item colours, so it looks different from the
  others.

- [#1114](https://github.com/PathableAI-org/styles/pull/1114) [`788bb31`](https://github.com/PathableAI-org/styles/commit/788bb3183cbeac663e409cc530bb783709cf258b) - A `pathable-button` no longer has a right margin below a viewport width of 30em,
  where it fills its row. The margin and the full width together made a bare
  button wider than its container and the page scrolled sideways at 375 px with
  200 % text. From 30em the button keeps its 0.5rem right margin.

- [#1239](https://github.com/PathableAI-org/styles/pull/1239) [`e1d445b`](https://github.com/PathableAI-org/styles/commit/e1d445bdaca807de62b07ed6ad012211584a76d5) - The card component page now has an Accessibility section listing its claims.
  Its The consumer owns says what the application checks: anything else put in a
  card besides the heading, body text and one `pathable-button` action, the
  content of each image, and the surface around the card. The claims hold on the
  white page surface the examples use. The compiled CSS does not change.

- [#1342](https://github.com/PathableAI-org/styles/pull/1342) [`029b4fd`](https://github.com/PathableAI-org/styles/commit/029b4fd7758ede432ccde05846af8cde866faab1) - Text components in a card inside `pathable-dark-background` keep the colours
  they have outside the dark container, instead of turning white on the card's
  white container. This covers the hint, error message, collection description
  and calendar day, checkbox and radio label descriptions, process list heading
  and step indicator heading and labels.

- [#1297](https://github.com/PathableAI-org/styles/pull/1297) [`81aa08c`](https://github.com/PathableAI-org/styles/commit/81aa08c87e3ad9543476011a79e9a969e26a06be) - Card body text keeps its colour inside `pathable-dark-background`. Paragraphs
  and spans in the card's container that have no `pathable-` class no longer
  turn white on the card's white surface. The card page now lists an on-dark-background example in its
  accessibility claims and says they hold inside `pathable-dark-background`.

- [#1082](https://github.com/PathableAI-org/styles/pull/1082) [`df7d396`](https://github.com/PathableAI-org/styles/commit/df7d39605b9ececab89aefbdc012cf98da965a33) - The checkbox component page now has an Accessibility section listing the claims
  it makes, their WCAG criteria and its non-colour cues, and its The consumer owns
  says the application states why a choice is unavailable, because disabled is
  shown by colour alone.

- [#1082](https://github.com/PathableAI-org/styles/pull/1082) [`df7d396`](https://github.com/PathableAI-org/styles/commit/df7d39605b9ececab89aefbdc012cf98da965a33) - `pathable-checkbox` now keeps a visible disabled fill and mark in forced
  colours: a disabled checked or indeterminate box shows a white mark on a grey
  fill with at least 4.5:1 contrast, instead of a mark that was 1.28:1 on its
  fill and made the two states look alike.

- [#1123](https://github.com/PathableAI-org/styles/pull/1123) [`e6de9ff`](https://github.com/PathableAI-org/styles/commit/e6de9ff0bde8749bee32921143ec4f7ce6c1c6dc) - States that the accessibility evidence covers Chromium only and claims nothing about Firefox, Safari or other browser engines, in the installed `components/SKILL.md`, in each component page's Accessibility section and in the release's accessibility report.

- [#1237](https://github.com/PathableAI-org/styles/pull/1237) [`73ec4a6`](https://github.com/PathableAI-org/styles/commit/73ec4a667c0705b16828864ffce044677234f114) - The installed collection page gains its Accessibility section, and its The
  consumer owns text says what the claims leave to the application, including
  that they hold on the white page surface the examples use.

- [#1349](https://github.com/PathableAI-org/styles/pull/1349) [`7ac59c7`](https://github.com/PathableAI-org/styles/commit/7ac59c7dc99c5653e04468181cb8a65d2b6d9117) - Text and links on a light surface inside `pathable-dark-background` now keep
  the colours they have outside it, whatever the component. The dark container
  no longer applies USWDS's rules that coloured every paragraph, span and link in
  it white or pale. It sets white text on itself, and plain text inherits white.
  A `pathable-link` or a bare `<a>` on it is pale at rest, visited, hovered and
  pressed, and a hint, error message, checkbox or radio description, calendar
  day, process list heading or form link is white or pale there. Every light
  surface resets these, so the nearest container decides: the `bg-white`,
  `bg-base-lightest`, `bg-base-lighter` and other light `bg-*` utilities, the
  card, summary box, white checkbox and radio tile labels, table, breadcrumb,
  pagination, alert and footer sections.
  This fixes the "Next" link in the pagination, which was 1.1:1 on white.

  Text that sets its own dark colour and has no surface, such as a checkbox
  label, an outline button, side navigation or `text-ink`, stays dark if placed
  straight on the dark surface: put it on a light surface. The package's
  dark background guidance in `components/SKILL.md` states the full rule, and
  each component page states in one sentence how that component behaves inside
  the container.

- [#1302](https://github.com/PathableAI-org/styles/pull/1302) [`ea8eb35`](https://github.com/PathableAI-org/styles/commit/ea8eb35db1b9a41df6a517c6244f5caf333186af) - Footer nav links (`a.pathable-footer__primary-link`, in the default and slim
  footers) now break a word too long for their column inside the column. At
  200% text a long word such as "Accessibility" no longer pushes the page
  sideways; at large text sizes it may break mid-word instead. The big footer's
  group headings are unchanged.

- [#1131](https://github.com/PathableAI-org/styles/pull/1131) [`7e8870d`](https://github.com/PathableAI-org/styles/commit/7e8870d75dd4eb6782ef2266f5bb6f14c177bb88) - The footer now stays inside the page at 375 px with 200% text, its contact
  links are at least 24 px tall and spaced so their focus rings do not overlap,
  wrapped big footer links draw one focus ring, and a focused social link has a
  visible ring in forced colours. The footer component page now has an
  Accessibility section listing its claims, and its The consumer owns says what
  the application checks.

- [#1241](https://github.com/PathableAI-org/styles/pull/1241) [`82cc00e`](https://github.com/PathableAI-org/styles/commit/82cc00e78dc3bf61186fd137e3651506aab6b039) - The installed form page gains its Accessibility section, and The consumer owns
  says what the claims leave to the application, including the white page
  surface they hold on. The error example gains a plain referral date field, and
  both date fields use the `sm` width.

- [#1242](https://github.com/PathableAI-org/styles/pull/1242) [`e3f2c12`](https://github.com/PathableAI-org/styles/commit/e3f2c12ea469dcc181341d9aab3f0952967c63da) - The icon component page now has an Accessibility section listing its claims.
  Its The consumer owns says that the claims hold for black text on the white
  page surface the examples use, that the icon's contrast in any other text
  colour or on any other surface is the application's to check, and which uses
  of the icon the claims do not check. The compiled CSS does not change.

- [#1245](https://github.com/PathableAI-org/styles/pull/1245) [`14c9326`](https://github.com/PathableAI-org/styles/commit/14c9326d57c0f86912d939180a9124248207288d) - The installed icon list page gains its Accessibility section and The consumer
  owns text on what the claims leave to the application: the list's name and
  role, and the white page surface the claims hold on.

- [#1252](https://github.com/PathableAI-org/styles/pull/1252) [`de558c7`](https://github.com/PathableAI-org/styles/commit/de558c73ed78770152be1ad6429ecf5ac45eb615) - The installed input prefix and suffix page gains its Accessibility section, and
  The consumer owns says what the claims leave to the application, including the
  white page surface they hold on. The error example's input has no value and its
  message reads "Enter an hourly wage, such as 18.50.", and the suffix example
  shows a value. The compiled CSS is unchanged.

- [#1228](https://github.com/PathableAI-org/styles/pull/1228) [`b904753`](https://github.com/PathableAI-org/styles/commit/b904753d32fd92c160c49c7ffb806551b4525632) - The installed link page gains its Accessibility section. Its The consumer owns
  says what the claims leave to the application: they hold on the white page
  surface and on `pathable-dark-background`, the surfaces the examples use, and
  contrast on any other surface is the application's.

- [#1128](https://github.com/PathableAI-org/styles/pull/1128) [`67ac3b6`](https://github.com/PathableAI-org/styles/commit/67ac3b671ffb7bec3f121282c8f94b8f43122ac9) - An external `pathable-link` now draws its launch icon in forced colours, in the
  link's text colour, where it was missing before.

- [#1266](https://github.com/PathableAI-org/styles/pull/1266) [`e91c475`](https://github.com/PathableAI-org/styles/commit/e91c4754ada9cead0b517f48548ff1175e0eeda6) - `pathable-link` on a light surface nested in `pathable-dark-background` (the
  `bg-white` utility, card container, summary box, table cells, breadcrumb and
  pagination) now takes the link colours it has outside the dark background,
  at rest, visited, hovered and pressed, instead of the pale reverse colour that
  was 1.14:1 on white.

- [#1228](https://github.com/PathableAI-org/styles/pull/1228) [`b904753`](https://github.com/PathableAI-org/styles/commit/b904753d32fd92c160c49c7ffb806551b4525632) - A visited `pathable-link` inside `pathable-dark-background` now takes the
  reverse link colour, #eef0f4, like an unvisited one there, instead of Tech
  Teal, which was 1.62:1 on the dark background. Links in an alert body keep
  their colours, and so does a link on a light surface nested in the dark
  container, such as a white panel.

- [#1247](https://github.com/PathableAI-org/styles/pull/1247) [`e41a414`](https://github.com/PathableAI-org/styles/commit/e41a4147418c19fc3a88cfab4e6a2e60ff596b66) - The list component page now has an Accessibility section listing its claims.
  Its The consumer owns says that the claims hold for the text colours the list
  inherits in the examples (the browser's black on its own, PathAble Blue inside
  `pathable-prose`) on the white page surface they use, and that the contrast of
  any other text colour or surface is the application's to check. It also says
  that the claims do not measure the bullets and numbers, which take the list's
  text colour, and that marker styling the application sets is its to check. The
  compiled CSS does not change.

- [#1254](https://github.com/PathableAI-org/styles/pull/1254) [`b56ee5e`](https://github.com/PathableAI-org/styles/commit/b56ee5e14752cd41b925b4158060dc54d59c78ae) - The installed memorable date page gains its Accessibility section, a new
  example of an error where only the month is wrong, and The consumer owns text
  on what the claims leave to the application: the white page surface the claims
  hold on, and why a disabled part needs an explanation in text. The compiled CSS
  does not change.

- [#1250](https://github.com/PathableAI-org/styles/pull/1250) [`3ec1398`](https://github.com/PathableAI-org/styles/commit/3ec13989c279e2a95a632f7cecb5ba3ca0ea9cd3) - The installed pagination page gains its Accessibility section, listing the
  claims it meets on every example, and its The consumer owns text says that the
  claims hold on the white page surface the examples use, that the contrast of
  any other surrounding surface is the application's to check, and what the
  claims do not check. The compiled CSS does not change.

- [#1202](https://github.com/PathableAI-org/styles/pull/1202) [`4c6a1df`](https://github.com/PathableAI-org/styles/commit/4c6a1df7d5d4e026f717a7653a7c280619319f10) - The installed process list page gains its Accessibility section and The
  consumer owns text on what the claims leave to the application.

- [#1202](https://github.com/PathableAI-org/styles/pull/1202) [`4c6a1df`](https://github.com/PathableAI-org/styles/commit/4c6a1df7d5d4e026f717a7653a7c280619319f10) - `pathable-process-list`: a word too long for its line in a step's heading or
  description now breaks onto the next line, where before it ran past the edge
  and pushed the page sideways, as at 375 px with 200 % text.

- [#1145](https://github.com/PathableAI-org/styles/pull/1145) [`f7e0843`](https://github.com/PathableAI-org/styles/commit/f7e08439b89600770ea5e14ac557916681078526) - The installed prose page gains its Accessibility section and The consumer owns
  text on what the claims leave to the application. The with-table example is
  shown in the scrollable container, so it does not push the page sideways at
  320 px or at 375 px with 200 % text.

- [#1249](https://github.com/PathableAI-org/styles/pull/1249) [`5cb576c`](https://github.com/PathableAI-org/styles/commit/5cb576c28aff78ac1f4c243ec111f6aae79441b1) - The radio component page now has an Accessibility section listing the claims
  it makes, their WCAG criteria and its non-colour cue, a filled dot inside the
  circle. Its The consumer owns says the application states why a choice is
  unavailable, because disabled is shown by colour alone, and that the claims
  hold on a white page background, so the contrast on any other surface is the
  application's to check. The compiled CSS does not change.

- [#1253](https://github.com/PathableAI-org/styles/pull/1253) [`2d5e281`](https://github.com/PathableAI-org/styles/commit/2d5e2818eae595eeb01bcc76c7ea4ae3b8af7dc6) - The installed range slider page gains its Accessibility section, listing the
  claims it meets on every example, and its The consumer owns text says that the
  disabled state is shown by colour alone, so the application explains it in
  text, and that the claims hold on the white page surface the examples use. The
  compiled CSS does not change.

- [#1300](https://github.com/PathableAI-org/styles/pull/1300) [`72a5734`](https://github.com/PathableAI-org/styles/commit/72a57346312015f023686b4fcbd4873316a81b38) - The `pathable-range` component page now says that in forced colours a
  disabled or `aria-disabled` slider draws its track's 2 px border in the
  system grey text colour, instead of saying only that it uses the system grey
  text colour. The state is still shown by colour alone.

- [#1273](https://github.com/PathableAI-org/styles/pull/1273) [`6a14b89`](https://github.com/PathableAI-org/styles/commit/6a14b89a795e62febec3683f8eeabea7f30a5ad8) - The Accessibility evidence section of the installed entry point now says every
  static component declares claims and is checked, and no longer describes
  components listed as `not-enrolled` in the release's claims report. A release
  whose report leaves a component out or lists one as not enrolled is not
  published.

- [#1129](https://github.com/PathableAI-org/styles/pull/1129) [`b92aaac`](https://github.com/PathableAI-org/styles/commit/b92aaac24991b001c75ca18042294d1e83bb901e) - Removes the explanation of `status: unmet` and `status: unverified` guarantees from `components/SKILL.md` and the introduction of `components/index.md`. No component page marks a guarantee with a status.

- [#1257](https://github.com/PathableAI-org/styles/pull/1257) [`51b3036`](https://github.com/PathableAI-org/styles/commit/51b3036bb98c2e0203524e4660466f182c284bcb) - `pathable-search` now meets its accessibility claims. The field keeps a 1 px
  right border, so its boundary shows on all four sides, and the focused field or
  button shows its whole focus ring over its neighbour. In forced colours the
  focused button keeps a 0.25rem outline offset, so its ring no longer covers the
  field's border. The installed search page gains its Accessibility section, and
  The consumer owns says that the claims hold on the white page surface the
  examples use and that the contrast of any other surrounding surface is the
  application's to check.

- [#1336](https://github.com/PathableAI-org/styles/pull/1336) [`6538e5c`](https://github.com/PathableAI-org/styles/commit/6538e5c35cdb753eb8e7607bbd9a4b4bfcad7a9c) - A disabled or `aria-disabled` search field in `pathable-search` now draws the
  same 2 px `GrayText` border on all four sides in forced colours, instead of a
  1 px right edge. Rendering outside forced colours is unchanged.

  When the search field is disabled or `aria-disabled`, its right edge now has a
  white strip, as wide as the focused submit button's focus ring offset plus
  twice its width, while the button has focus. The ring has white on both sides
  and meets 3:1 instead of lying on the field's grey fill. The field keeps its
  own borders and the ring itself is unchanged.

- [#1292](https://github.com/PathableAI-org/styles/pull/1292) [`78f7c82`](https://github.com/PathableAI-org/styles/commit/78f7c827ba2f23fb5c92cd14b7e749ebc9baf1ba) - The `pathable-search` component page now says search has no disabled state of
  its own.

  - `aria-disabled="true"` on the field or the button does not stop the search
    being submitted, and neither does `disabled` on the field alone, so the
    application disables the button or stops the submission itself.
  - On an `aria-disabled` field, the application also stops typing and pasting.
  - A disabled or `aria-disabled` field or button is shown by colour alone, so
    the application says in nearby visible text why the search is unavailable.

- [#1260](https://github.com/PathableAI-org/styles/pull/1260) [`c8a3633`](https://github.com/PathableAI-org/styles/commit/c8a3633b97212c57819f2e5c2d275f8dc3c0c3b0) - The installed select page gains its Accessibility section, listing the claims
  it meets on every example, and a new example of an `aria-disabled` select. Its
  error example now asks the same question as the default example, and The
  consumer owns says that `aria-disabled` does not stop the value changing, so
  the application must, that the disabled state is shown by colour alone, so the
  application explains in text why the select is unavailable, and that the
  claims hold on the white page surface the examples use. The compiled CSS does
  not change.

- [#1285](https://github.com/PathableAI-org/styles/pull/1285) [`3ac91e5`](https://github.com/PathableAI-org/styles/commit/3ac91e5958eac4540422180d8c5c454784e0c103) - The `pathable-select` component page now says a disabled or `aria-disabled`
  select in forced colours has a 2 px border in the system grey text colour,
  instead of only grey text.

- [#1265](https://github.com/PathableAI-org/styles/pull/1265) [`0201df7`](https://github.com/PathableAI-org/styles/commit/0201df7dccce4ee49b395021d00a4318c58fd31a) - The `pathable-sidenav` link focus ring is now the PathAble ink colour (still
  2 px, solid, no offset; a surface's `--pathable-surface-focus-ring` still
  wins) so it stays visible against the item dividers it crosses. In forced
  colours the ring is `SelectedItem` instead of `Highlight`, because the item
  dividers there are `CanvasText` and `Highlight` can be too close to it.
  `pathable-sidenav` also draws the current-page bar as a border, so forced
  colours keep it in a system colour and the current page is still marked there.
  The installed side navigation page gains its Accessibility section, and The
  consumer owns says that the claims hold on the white page surface the examples
  use and that the contrast of any other surrounding surface is the
  application's to check.

- [#1259](https://github.com/PathableAI-org/styles/pull/1259) [`f95280f`](https://github.com/PathableAI-org/styles/commit/f95280f2560daf005af436ccf8c1d44304fd282b) - The site alert component page now has an Accessibility section listing its
  claims. Its The consumer owns says what the application checks: anything else
  put in the body, the surface around the banner, and wording that carries the
  urgency, since colour or the icon alone never does. The claims hold on the
  white page surface the examples use. The page also says that the message may
  carry `pathable-paragraph`, which takes the site alert's text colour and limits
  the line length to the paragraph measure, about 68 characters; the emergency
  example shows this.

- [#1281](https://github.com/PathableAI-org/styles/pull/1281) [`603fa9d`](https://github.com/PathableAI-org/styles/commit/603fa9d326e84a4a5b7ddd5e017292adca6d6ebd) - `pathable-footer--slim` no longer scrolls the page sideways from 480px to
  1023px with 200% text, where its contact address row extended past its column.
  The footer looks the same at 100% text and at every other width.

- [#1264](https://github.com/PathableAI-org/styles/pull/1264) [`418d115`](https://github.com/PathableAI-org/styles/commit/418d11553a74b6fc45e0be1299d40a29e0c9ff2f) - The installed step indicator page gains its Accessibility section, listing the
  claims it meets on every example, and six new examples that show the second
  step upcoming, current and complete with each counters modifier. In forced
  colours the segment bars, the counter circles and the heading number now stay
  drawn, and an upcoming, a complete and the current step look different: an
  upcoming bar is dashed and its circle a thin ring, a complete bar is solid and
  its circle a thicker ring, and the current bar is double and its circle the
  thickest ring, both in Highlight. The colours, sizes and layout outside forced
  colours do not change. The page's "The consumer owns" section now says that the
  claims hold on the white page surface the examples use.

- [#1263](https://github.com/PathableAI-org/styles/pull/1263) [`41c0cb2`](https://github.com/PathableAI-org/styles/commit/41c0cb2a50c92363d81ebd96141747f6e95d5f8e) - The summary box component page now has an Accessibility section listing its
  claims. Its The consumer owns says what the application checks: anything else
  put in the box besides the heading, text, list and links in the text, and the
  surface around the box. The claims hold on the white page surface the examples
  use. The compiled CSS does not change.

- [#1135](https://github.com/PathableAI-org/styles/pull/1135) [`5e16524`](https://github.com/PathableAI-org/styles/commit/5e165248e31948bb0bbcd71e75c8fdfd3b0bee74) - The installed table page gains its Accessibility section and The consumer owns
  text on what the claims leave to the application. The default, borderless,
  compact, striped and sticky-header examples are shown in the scrollable
  container, so they do not push the page sideways at 320 px or at 375 px with
  200 % text.

- [#1135](https://github.com/PathableAI-org/styles/pull/1135) [`5e16524`](https://github.com/PathableAI-org/styles/commit/5e165248e31948bb0bbcd71e75c8fdfd3b0bee74) - `pathable-table-container--scrollable`: the cells of a table inside it now wrap,
  where before each row stayed on one line. The table is at least as wide as its
  longest word, and the container scrolls sideways only when the wrapped table is
  still wider than it. To keep a column on one line, add the `text-no-wrap`
  utility to its cells.

- [#1135](https://github.com/PathableAI-org/styles/pull/1135) [`5e16524`](https://github.com/PathableAI-org/styles/commit/5e165248e31948bb0bbcd71e75c8fdfd3b0bee74) - `pathable-table-container--scrollable` holding a `pathable-table--sticky-header`
  table is now at most 75vh tall and scrolls vertically, so the header sticks to
  the top of the container. Before, the container hid vertical overflow and the
  header could not stick inside it.

- [#1271](https://github.com/PathableAI-org/styles/pull/1271) [`130d741`](https://github.com/PathableAI-org/styles/commit/130d741a9e606467969c5d6e805b189c13d02abf) - The tag component page now has an Accessibility section listing its claims.
  Its The consumer owns says what the application checks: separating the tag
  from the text around it in words or spacing, since forced colours replace its
  grey fill, and the surface around the tag. The claims hold on the white page
  surface the examples use. The compiled CSS does not change.

- [#1267](https://github.com/PathableAI-org/styles/pull/1267) [`029591c`](https://github.com/PathableAI-org/styles/commit/029591cf7dddf3cb60207ffad285f5004a026c8e) - The installed text input page gains its Accessibility section, listing the
  claims it meets on every example, and a new example of an `aria-disabled` text
  input. Its The consumer owns says that `aria-disabled` does not stop the value
  changing, so the application must, that the disabled state is shown by colour
  alone, so the application explains in text why the input is unavailable, and
  that the claims hold on the white page surface the examples use. The compiled
  CSS does not change.

## 0.7.0

### Minor Changes

- [#1052](https://github.com/PathableAI-org/styles/pull/1052) [`3e5328e`](https://github.com/PathableAI-org/styles/commit/3e5328e34dd7e0276934b4b124fc371729266b26) - **Breaking change**: the shared form-control rules leave `css/button.css` for two new files, `css/shared-form-control.css` and `css/shared-form-control-box.css`. Form components no longer require `css/button.css`, because those rules style their markup, not the button's.

  **Migration**: an application that imports single module files imports `css/shared-form-control.css` and, for input, input prefix and suffix, range, select and textarea, `css/shared-form-control-box.css`, where the component page lists them, in manifest order. It no longer needs `css/button.css` for form components. An application that imported only `css/button.css` to style form components must add the new files. No rule or rendering changes.

### Patch Changes

- [#1056](https://github.com/PathableAI-org/styles/pull/1056) [`5918814`](https://github.com/PathableAI-org/styles/commit/5918814ead5a128d1fe0f56e795305e1623becbe) - The installed Checkbox page now has a Variants table that lists the tile modifier, `pathable-checkbox__input--tile`, which goes on the input of each choice.

- [#1060](https://github.com/PathableAI-org/styles/pull/1060) [`3579cad`](https://github.com/PathableAI-org/styles/commit/3579cad117e65a775c527f4fe1a1654084771731) - The Form component page's error example now marks the invalid date input with `aria-invalid="true"` and drops `role="alert"` from its error message, matching the Text input page's error example.

- [#1034](https://github.com/PathableAI-org/styles/pull/1034) [`7e4d056`](https://github.com/PathableAI-org/styles/commit/7e4d056ccb4e9477a963f39356cc5fae5310b9bb) - The installed Icon list component page and its examples now put `focusable="false"` on each icon `<svg>`, as the Icon page describes for a decorative icon. The CSS is unchanged.

- [#1057](https://github.com/PathableAI-org/styles/pull/1057) [`dfa926b`](https://github.com/PathableAI-org/styles/commit/dfa926bc56fd3cdb275e765e501082a8c030830d) - The installed Radio buttons page now has a Variants table that lists the tile modifier, `pathable-radio__input--tile`, which goes on the input of each choice.

- [#992](https://github.com/PathableAI-org/styles/pull/992) [`a5b2979`](https://github.com/PathableAI-org/styles/commit/a5b29795963beaac96f616011030320de6e9725b) - The package README now tells React applications to import
  `@pathableai/react/styles.css` once instead of adding `@pathableai/styles`,
  because the `@pathableai/react` entry point no longer loads any CSS.

- [#1003](https://github.com/PathableAI-org/styles/pull/1003) [`71d3dd1`](https://github.com/PathableAI-org/styles/commit/71d3dd1a251ac7e763247ca54e7002d2b009e734) - The installed component pages now generate each Variants table from a description and a styles class declared for every variant value on the page, so the table always matches the modifier classes in the CSS.

## 0.6.1

### Patch Changes

- [#981](https://github.com/PathableAI-org/styles/pull/981) [`000fcc3`](https://github.com/PathableAI-org/styles/commit/000fcc3d7b1e33be3f43bf36ef28ef16f1655b99) - A link styled as a button (`<a class="pathable-button">`) inside `pathable-form` now keeps the button's text colour and has no underline, as it does outside a form. Before, it took the form's link colour and underline, which had too little contrast on the button's fill (about 1.6:1 on the default button).

  A button group (`pathable-button-group`) inside `pathable-form` now has the same space above it as a lone button, so its buttons no longer touch the field above.

- [#986](https://github.com/PathableAI-org/styles/pull/986) [`0148859`](https://github.com/PathableAI-org/styles/commit/014885997c68d03d8cd52a08a1aaa4fbbbd9e6b1) - `pathable-prose` and `pathable-intro` now set the theme text colour, instead of
  leaving their text in the browser's default black. Anything drawn in the text
  colour inside a prose block follows it too, such as the item dividers of a
  `pathable-collection`. Inside alerts, site alerts, dark backgrounds, cards,
  summary boxes, footer sections, the coloured `bg-*` utilities and the
  `text-<colour>` utilities they keep the container's text colour, as
  `pathable-paragraph` does, and an element that is both `pathable-dark-background`
  and `pathable-prose` or `pathable-intro` keeps the dark background's white.

- [#983](https://github.com/PathableAI-org/styles/pull/983) [`2d443b7`](https://github.com/PathableAI-org/styles/commit/2d443b7db7c2abdf103d435296c74a410679e074) - The button group page (`pathable-button-group`) now says that a segmented strip (`pathable-button-group--segmented`) can be wider than a phone screen at enlarged text, such as 200 % text at 375 px, because its buttons shrink no narrower than their longest word and the strip never wraps. Keep segmented labels to one or two short words. The CSS is unchanged.

- [#988](https://github.com/PathableAI-org/styles/pull/988) [`791fa48`](https://github.com/PathableAI-org/styles/commit/791fa489e2ed074f124de58fd67fcd4248e441d3) - The colour utilities page now lists `pathable-pagination__button`,
  `pathable-pagination__link` and `pathable-summary-box__link` among the controls
  whose focus ring follows the background behind them. The CSS already treated
  them this way; only the documentation changed.

## 0.6.0

### Minor Changes

- [#630](https://github.com/PathableAI-org/styles/pull/630) [`094789a`](https://github.com/PathableAI-org/styles/commit/094789ac12afd0d31022b861fed818448557e229) - Adds the `pathable-alert--no-icon` modifier, which hides the status icon.

- [#636](https://github.com/PathableAI-org/styles/pull/636) [`9d10763`](https://github.com/PathableAI-org/styles/commit/9d107639ac089579bb501a0cbab941cb30ba2a60) - Adds the `pathable-breadcrumb--truncate` modifier, which from 480px keeps the
  breadcrumb trail on one line and cuts a trail wider than its container off at
  the end with an ellipsis, instead of wrapping it.

- [#647](https://github.com/PathableAI-org/styles/pull/647) [`28cc03e`](https://github.com/PathableAI-org/styles/commit/28cc03ebdbdd4ac59aa83664925f2e66d384bd46) - Adds the `pathable-button-group__item` and `pathable-button-group--segmented`
  classes. A segmented group is one row that never wraps, with joined buttons and
  rounded outer corners only.

  - Buttons in a segmented group have square inner corners, and the hover and
    focus layering USWDS gives a segmented button.
  - An outline button in a segmented group draws no separator line on its right
    edge. The separator of a disabled button is drawn in the surface colour (white
    by default).
  - Below 480px the divider between two outline segments is 2px wide, the same as
    the outer border. In forced colours every divider is a single line.
  - A width class (`width-auto` or another `width-*`) wins
    on a button in a segmented group at every viewport width, and below 480px the
    button's item takes the button's width, so the strip stays joined.
    `width-full` keeps a segmented button at its share of the strip.

- [#650](https://github.com/PathableAI-org/styles/pull/650) [`65dd51a`](https://github.com/PathableAI-org/styles/commit/65dd51a0f555fb54a90a84fa087bf36af99394ff) - Adds the `pathable-card-group`, `pathable-card__img`,
  `pathable-card--media-right`, `pathable-card__media--inset` and
  `pathable-card__header--exdent`, `pathable-card__body--exdent` and
  `pathable-card__footer--exdent` classes.

  - Unlike the USWDS card group, a `pathable-card-group` has no side margins, and
    a card in it fills the group at every width unless it has its own width or
    column class.
  - A card group that is a direct child of `pathable-prose` keeps its own list
    reset and card spacing.
  - A card group ignores margin-top, margin-bottom and padding-left utilities, and
    a card in it ignores max-width and margin-bottom utilities.
  - A button that is a direct child of an exdent part keeps its padding and lines
    up with the text. Utilities for side padding, left margin and max-width do not
    apply to it.

- [#658](https://github.com/PathableAI-org/styles/pull/658) [`840bfae`](https://github.com/PathableAI-org/styles/commit/840bfae3c67f47f79b31e6f5cd8269c094ceb274) - Adds the `pathable-checkbox__input--tile` class. On the input of a choice it
  draws the label as a bordered tile with a larger tap target, and the checked,
  indeterminate, disabled and `aria-disabled` states apply to the tile.

  - The focus ring of a focused checked or indeterminate tile is PathAble ink, so
    it has at least 3:1 against the tile tint.

- [#664](https://github.com/PathableAI-org/styles/pull/664) [`a0fcd50`](https://github.com/PathableAI-org/styles/commit/a0fcd509603baca41bb7c7c54e4f89f6515c760e) - Adds the `pathable-collection--condensed`, `pathable-collection__description`,
  `pathable-collection__meta-item`, `pathable-collection__calendar-date`,
  `pathable-collection__calendar-date-month` and
  `pathable-collection__calendar-date-day` classes.

  - A meta item that also has the `pathable-tag` class is drawn as a PathAble tag
    with the meta-item top margin.
  - A collection inside `pathable-prose` keeps its item, condensed and meta-item
    spacing.

- [#868](https://github.com/PathableAI-org/styles/pull/868) [`002f3a5`](https://github.com/PathableAI-org/styles/commit/002f3a5b08cca3c8941db9614279bb7ffda75162) - **Breaking change**: Puts every rule in the compiled CSS (`styles.css`,
  `components.css`, `utilities.css` and `theme-default.css`) in a cascade layer:
  `pathable.base` (tokens and font faces), `pathable.components` or
  `pathable.utilities`. Each file begins with `@layer pathable.base,
pathable.components, pathable.utilities;`.

  Consequences:

  - Unlayered CSS in an app beats every package rule, whatever its specificity.
  - Utilities beat component classes whatever order the files load in.
  - For `!important` declarations the order is reversed: an `!important` in
    `pathable.base` or `pathable.components` beats one in a later layer, and beats
    an unlayered `!important` in an app.

  **Migration**:

  - Remove specificity hacks that only existed to beat package rules.
  - Review unlayered app rules that relied on losing to package rules; they now
    win.
  - To keep app rules below the package, put them in a layer declared before
    `pathable.base`.

- [#869](https://github.com/PathableAI-org/styles/pull/869) [`c4751ec`](https://github.com/PathableAI-org/styles/commit/c4751ec201f9e4b8fc226899e8082e11dd914b0c) - Adds one stylesheet per part of the package under `@pathableai/styles/css/*`:

  - `css/base.css`, the font faces and default tokens.
  - `css/utilities.css`, the utilities and the layout grid.
  - One `css/<name>.css` per component wrapper, such as `css/button.css` and
    `css/form-group.css`.
  - `css/shared-input.css` and `css/shared-alert.css`, for USWDS rules several
    wrappers use.

  Each file is a slice of `styles.css`. Load `base.css`, the component files a
  page uses with the files they require, and `utilities.css`, in the bundle's
  order, instead of the full bundle. Every file declares the same cascade layer
  order, so the utilities still win over the components whatever order the files
  load in.

- [#480](https://github.com/PathableAI-org/styles/pull/480) [`6640ee7`](https://github.com/PathableAI-org/styles/commit/6640ee74c32c03e794a3a3857529290d52615631) - **Breaking change**: Changes the Sass variables `$ui-display-lg` to
  `$ui-caption-md`, and the font sizes and line heights in `$typography-scale`,
  from `px` to `rem`, so text sized with them follows the browser's default font
  size. At a 16px root the sizes are unchanged: display-lg 2rem, heading-lg
  1.5rem, heading-md 1.25rem, heading-sm and body-lg 1.125rem, body-md 1rem,
  body-sm and label-md 0.875rem, label-sm and caption-md 0.75rem.

  **Migration**: at a root font size other than 16px, text sized with these
  variables now scales with it (at a 200% root, every size doubles). Sass that
  adds or subtracts the variables with `px` lengths now fails with an
  incompatible-units error: convert the `px` length to `rem`.

- [#715](https://github.com/PathableAI-org/styles/pull/715) [`e159dcc`](https://github.com/PathableAI-org/styles/commit/e159dccb130b53bbddda862a41d2092a6a3f966b) - Adds `pathable-footer` to the compiled stylesheet, which did not include it, so
  the footer classes now reach `dist/styles.css`: `pathable-footer--big`,
  `pathable-footer__primary-container`,
  `pathable-footer__primary-content--collapsible`,
  `pathable-footer__primary-link`, `pathable-footer__secondary-link`,
  `pathable-footer__logo`, `pathable-footer__logo-img`,
  `pathable-footer__contact-links`, `pathable-social-link`,
  `pathable-social-link__icon`, `pathable-sign-up` and
  `pathable-sign-up__heading`.

  - Lists, labels and buttons inside a footer get the USWDS footer spacing, scoped
    to the footer so they render as before elsewhere.

- [#719](https://github.com/PathableAI-org/styles/pull/719) [`3840fdb`](https://github.com/PathableAI-org/styles/commit/3840fdbd411112d937da85a338c0ee5841683d78) - Adds the `pathable-hint--required`, `pathable-form-group--error`,
  `pathable-label--error` and `pathable-input--error` classes.

  - The required asterisk is drawn in the theme's dark error colour.
  - A single `pathable-select` with `pathable-input--error` keeps its usual
    height, so it lines up with error text inputs beside it.

- [#933](https://github.com/PathableAI-org/styles/pull/933) [`ef68c91`](https://github.com/PathableAI-org/styles/commit/ef68c910c9b9c3fe880fb1eab931583a3e3a10d2) - Adds every USWDS 3.14.0 utility class that was missing, under its USWDS name,
  with USWDS's default breakpoint and state prefixes.

  - `cursor-auto`, `cursor-default`, `cursor-move`, `cursor-not-allowed`,
    `cursor-pointer` and `cursor-wait`, documented on a new Cursor utility page.
  - `mobile-lg:`, `tablet:` and `desktop:` variants of `border-<token>`,
    `flex-justify-*`, `width-*` and `text-light`, `text-normal`, `text-semibold`
    and `text-bold`.
  - `hover:` variants of the border classes, such as `hover:border-2px` and
    `hover:border-primary`, and of `underline-<token>`.
  - Combined `mobile-lg:hover:`, `tablet:hover:` and `desktop:hover:` variants of
    the border classes, such as `tablet:hover:border-primary`.

- [#735](https://github.com/PathableAI-org/styles/pull/735) [`29d17ca`](https://github.com/PathableAI-org/styles/commit/29d17caa6e62cbb6b4700887780999e44bc7e486) - Adds the `pathable-icon--size-3` to `pathable-icon--size-9` modifiers, which
  make the icon a square of 24, 32, 40, 48, 56, 64 or 72px, whatever the font size
  around it.

- [#701](https://github.com/PathableAI-org/styles/pull/701) [`4383d67`](https://github.com/PathableAI-org/styles/commit/4383d67620cc148cf7e6a11439e17268269fd1dc) - Adds the `pathable-icon-list__title` and `pathable-icon-list--size-lg` classes.
  The title is set at regular weight (400), and the large size removes the list's
  72ex maximum width.

- [#699](https://github.com/PathableAI-org/styles/pull/699) [`80ffe29`](https://github.com/PathableAI-org/styles/commit/80ffe29df78f5ad5b66672127e37afb67a3c1933) - Adds the `pathable-input-group--error` and `pathable-input-group--success` state
  modifiers, and the `pathable-input-group--2xs`, `--xs`, `--sm`, `--small`,
  `--md`, `--medium`, `--lg`, `--xl` and `--2xl` width modifiers, to the input
  prefix and suffix group.

  - Each width names the room left for the value: the group is capped at that
    width plus the input's padding beside the affix and its border, so the affix
    stays inside the group, unlike USWDS, which caps the whole group.

- [#714](https://github.com/PathableAI-org/styles/pull/714) [`844851e`](https://github.com/PathableAI-org/styles/commit/844851e807e89099b94759491579674b20a8f737) - Adds the `pathable-link--alt` modifier for an external link on a dark
  background. With `pathable-link--external`, it swaps the external icon's
  fallback image for a white one in browsers without CSS mask support.

- [#709](https://github.com/PathableAI-org/styles/pull/709) [`e5b0a3c`](https://github.com/PathableAI-org/styles/commit/e5b0a3c95b791ff25c153fb3d80c3298d017a4bc) - Adds the `pathable-list--unstyled` modifier: no bullets or numbers, no left
  padding, no top or bottom margin, and items with no bottom margin and no width
  limit. It works the same inside `pathable-prose`.

  - Markup that already used the class, such as the link groups in the big
    `pathable-footer`, now renders without bullets or indent.

- [#738](https://github.com/PathableAI-org/styles/pull/738) [`d099921`](https://github.com/PathableAI-org/styles/commit/d099921535918a64652737880944653a99c6f2d4) - Adds the `pathable-form-group--month`, `pathable-form-group--day`,
  `pathable-form-group--year` and `pathable-form-group--select` modifiers that
  `components/memorable-date.md` documents.

  - `pathable-form-group--select` makes the month select 160px (10rem) wide, where
    the USWDS `--month select` rule would give 240px. Its group shrinks when 10rem
    does not fit, so enlarged text on a phone does not scroll the page sideways.

- [#713](https://github.com/PathableAI-org/styles/pull/713) [`009fbe9`](https://github.com/PathableAI-org/styles/commit/009fbe9d10323a08fcacd235c09ba1f1c28d187e) - Adds the `pathable-pagination__button`, `pathable-pagination__previous-page`,
  `pathable-pagination__next-page`, `pathable-pagination__page-no` and
  `pathable-pagination__link-text` classes.

  - `pathable-pagination__page-no` takes the item style.
  - `pathable-pagination__link-text` keeps the "Previous" or "Next" label on one
    line.
  - `pathable-current` on a page button gets the USWDS current-page look.

- [#710](https://github.com/PathableAI-org/styles/pull/710) [`7e96225`](https://github.com/PathableAI-org/styles/commit/7e96225e1c7891d9d408984a9d83cb96065c8352) - Adds the `pathable-radio__input--tile` class. On the input of a choice it draws
  the label as a bordered tile with a larger tap target, and the checked, disabled
  and `aria-disabled` states apply to the tile.

  - The focus ring of a focused checked tile is PathAble ink, so it has at least
    3:1 against the tile tint.

- [#750](https://github.com/PathableAI-org/styles/pull/750) [`6632c92`](https://github.com/PathableAI-org/styles/commit/6632c923e77bf434d63270eb32e927edb0c08e58) - **Breaking change**: Removes everything that has no component page. The package
  now ships only the static components that have a component page, the tokens and
  the utilities. Every class a component page names renders as before.

  Removed:

  - **JavaScript.** The `./js` (`dist/pathable.js`) and `./js/init`
    (`dist/pathable-init.js`) entry points and `src/js/`.
  - **Components without a page.** The `.pathable-*` classes of accordion,
    activity list, app shell (and its layout and bottom navigation), banner, bento
    grid, card grid, character count, checklist, chip rail, cluster, combo box,
    container, content, dashboard header, date picker, date range picker,
    decorative background, display, embed container, empty state, file input,
    filter bar, filter pill, filterable option list, form row, form stack, graphic
    list, grid, header, heading, hero, icon button, icon tile, identifier, in-page
    navigation, inline, input mask, interaction states, KPI grid, language
    selector, layout docs, layout grid, loading, media block, modal, nav, optional
    form section, page error, record header, resource card, save status, schedule
    item, screenshot frame, section, segmented control, sidebar layout, site
    title, skeleton, skipnav, split, stack, sticky panel, surface, text, text
    highlight, time picker, toast, tooltip, validation, wayfinder, wizard, wizard
    actions and workflow panel. Their Sass partials in
    `src/pathable-component-wrappers/`, and the bundle partials
    (`pathable-communication`, `pathable-dashboard`, `pathable-discovery`,
    `pathable-form-controls`, `pathable-interaction-controls`, `pathable-layout`,
    `pathable-layout-composition`, `pathable-marketing-patterns`,
    `pathable-navigation`, `pathable-structured-workflow` and
    `pathable-typography`), are removed too.
  - **Undocumented modifiers and elements of kept components.**
    - Button: `pathable-button--primary`, `--continue`, `--destructive`, `--save`,
      `--review`, `--low-emphasis`, `--back` and `--submit`.
    - Card: `pathable-card--media`, and `pathable-card--workflow` with its
      `__action`, `__meta` and `__status` elements.
    - Table: `pathable-table--sortable`, `--selected`, `--has-actions`,
      `--loading`, `--empty` and `--scrollable`, and the `__cell--status`,
      `__cell-status-text`, `__row-actions` and `__empty-message` elements.
    - Step indicator: `pathable-step-indicator__step`, `__step--complete`,
      `__step--completed`, `__step--current`, `__step-label`,
      `__segment--completed`, `__segment-count`, `__body` and `__body-text`, and
      `ol.pathable-step-indicator` as the root.
  - **Custom properties.** Every `--usa-*` alias of a `--pathable-*` typography or
    utility token, and the undocumented component properties:
    `--pathable-button-*`, `--pathable-alert-*`, `--pathable-card-*`,
    `--pathable-form-max-width`, `--pathable-input-padding-*`,
    `--pathable-table-cell-padding-*`, `--pathable-tag-padding-*`,
    `--pathable-footer-padding-*`, `--pathable-text-highlight-*`, and the wizard,
    workflow panel, save status, decorative background, screenshot frame, bento
    and chip rail properties, with their `--usa-*` twins.
  - **Images** that no remaining rule uses: `img/loader.svg`, `img/file*.svg`,
    `img/usa-icons/add.svg`, `calendar_today.svg`, `close.svg`, `expand_less.svg`,
    `navigate_before.svg`, `navigate_far_before.svg`, `navigate_far_next.svg` and
    `remove.svg`, and `img/usa-icons-bg/check--blue-60v.svg`. The icons stay in
    `img/sprite.svg`.

  **Migration**:

  - Use the classes on the component pages in `components/index.md`.
  - Replace `var(--usa-*)` with the `--pathable-*` name it aliased.
  - Give markup that relied on a removed class its own styles, or use a component
    that has a page.
  - Remove imports of `@pathableai/styles/js` and `@pathableai/styles/js/init`.
  - These `@pathableai/react` components are built on removed classes and render
    without their CSS: Accordion, ActivityList, AppShell, Banner, CardGrid,
    Cluster, ComboBox, Container, DashboardHeader, DatePicker, DateRangePicker,
    EmptyState, FilterableOptionList, FormStack, Header, Heading, IconButton,
    IconTile, Inline, Loading, MediaBlock, Modal, OptionalFormSection, Page,
    PageError, SegmentedControl, SidebarLayout, Skeleton, Skipnav, SplitLayout,
    Stack, Surface, Text and Toast.
  - `Button` with the `destructive`, `save`, `continue`, `review` or
    `low-emphasis` variant now looks like the default button, `Card` loses its
    `workflow` variant, and `StepIndicator` no longer styles completed steps.
  - The Header's mobile menu no longer has its JavaScript.

- [#918](https://github.com/PathableAI-org/styles/pull/918) [`ffc0642`](https://github.com/PathableAI-org/styles/commit/ffc06429a78b27e5db5b73126ed3def7e3761791) - **Breaking change**: Removes every `pathable-` utility class, such as
  `pathable-margin-x-2`, `pathable-bg-primary` and `tablet:pathable-display-flex`,
  and the 12 root custom properties that only `@pathableai/react` read. The
  utility classes are the USWDS ones under their USWDS names, such as
  `margin-x-2`, `bg-primary` and `tablet:display-flex`.

  - The removed properties are `--pathable-color-border`,
    `--pathable-color-accent`, `--pathable-color-danger`,
    `--pathable-color-success`, `--pathable-color-text-success`,
    `--pathable-color-workflow-active`, `--pathable-color-workflow-complete`,
    `--pathable-color-workflow-blocked` and `--elevation-sm|md|lg|xl`.
  - `pathable-input-prefix-suffix`, an undocumented second name for
    `pathable-input-group`, is removed too.
  - Sass: `$pathable-utilities` and `$pathable-utility-breakpoints` are removed,
    and `$semantic-colors` loses the eight colour keys above.
    `src/_utilities-config.scss` still loads but defines nothing.
  - `@pathableai/react` components and layout props still emit `pathable-`
    utility classes and read those properties, so their spacing, layout, width
    and colour props render unstyled, and their borders, accents, workflow
    markers and shadows lose their value unless a `ThemeProvider` sets it.

  **Migration**: replace each removed class with the unprefixed class in the
  table, which sets the same value (`maxw-*` in rem, the same width at a 16px root
  font size). Where the table names no class, write the CSS it gives instead.

  - Replace `pathable-input-prefix-suffix` with `pathable-input-group`.
  - A spacing step `<n>` is the same number of 0.5rem steps in both names.
  - The `mobile-lg:`, `tablet:` and `desktop:` variants of the padding, margin and
    display classes map the same way. Those of the flex, flex-align,
    flex-justify, width and text-align classes have no unprefixed class: set the
    property in a `min-width` media query.
  - For a removed property, use the colour class of the same colour
    (`bg-secondary` or `text-secondary` for the accent, `bg-error` for danger,
    `text-secondary-dark` for text success), or the shadow value in your CSS.

  | Removed                                                                    | Replacement                                                                                                                                                                                |
  | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `pathable-bg-primary`, `-surface`, `-link`, `-accent`, `-success`          | `bg-primary`, `bg-white`, `bg-primary-vivid`, `bg-secondary`, `bg-success`                                                                                                                 |
  | `pathable-bg-base`, `-danger`, `-focus-ring`, `-transparent`               | `bg-base`, `bg-error`, `bg-accent-cool`, `bg-transparent`                                                                                                                                  |
  | `hover:pathable-bg-<role>`                                                 | `hover:` and the replacement above, such as `hover:bg-primary-vivid`; `focus:pathable-bg-<role>` has no replacement                                                                        |
  | `pathable-text-primary`, `-base`, `-muted`, `-link`, `-accent`, `-white`   | `text-primary`, `text-base`, `text-primary-vivid`, `text-primary-vivid`, `text-secondary`, `text-white`; the `hover:` variants map the same way, `focus:` ones to none                     |
  | `pathable-text-normal`, `-semibold`, `-bold`                               | `text-normal`, `text-semibold`, `text-bold`                                                                                                                                                |
  | `pathable-text-left`, `-center`, `-right`                                  | `text-left`, `text-center`, `text-right`                                                                                                                                                   |
  | `pathable-padding-<n>`, `pathable-padding-x-<n>`, `pathable-padding-y-<n>` | `padding-<n>`, `padding-x-<n>`, `padding-y-<n>`                                                                                                                                            |
  | `pathable-margin-<n>`, `-x-<n>`, `-y-<n>`, `-top-<n>`, `-bottom-<n>`       | `margin-<n>`, `margin-x-<n>`, `margin-y-<n>`, `margin-top-<n>`, `margin-bottom-<n>`; `margin-x-auto` for `pathable-margin-x-auto`. `pathable-margin-auto` has no class: set `margin: auto` |
  | `pathable-display-flex`, `-block`, `-inline`, `-inline-block`, `-none`     | `display-flex`, `display-block`, `display-inline`, `display-inline-block`, `display-none`                                                                                                  |
  | `pathable-font-family-heading`, `-body`, `-mono`, `-alt`                   | `font-family-heading`, `font-family-body`, `font-family-mono`, `font-family-alt`                                                                                                           |
  | `pathable-border-0`, `-1`, `-2`, `-4`                                      | `border-0`, `border-1px`, `border-2px`, `border-05` (0.25rem, 4px); `pathable-border-3` and `-5` have no class: set `border: 3px solid` or `border: 5px solid`                             |
  | `pathable-border-radius-sm` (0.5rem)                                       | `radius-lg` (0.5rem); `pathable-border-radius-md` (1rem) and `-lg` (2rem) have no class: set `border-radius`                                                                               |
  | `pathable-flex-1`, `pathable-flex-fill`                                    | `flex-1`; `pathable-flex-fill` (`1 1 auto`) has no class, as `flex-fill` is `1 1 0%`: set `flex: 1 1 auto`                                                                                 |
  | `pathable-flex-align-<value>`, `pathable-flex-justify-<value>`             | `flex-align-<value>`; `flex-justify-<value>`, with `flex-justify` for `between`; `pathable-flex-justify-around` has no class: set `justify-content: space-around`                          |
  | `pathable-width-full`, `pathable-width-auto`                               | `width-full`, `width-auto`                                                                                                                                                                 |
  | `pathable-maxw-mobile`, `-mobile-lg`, `-tablet`, `-desktop`                | `maxw-mobile`, `maxw-mobile-lg`, `maxw-tablet`, `maxw-desktop`                                                                                                                             |

- [#865](https://github.com/PathableAI-org/styles/pull/865) [`1b5693b`](https://github.com/PathableAI-org/styles/commit/1b5693b64fc6c1a234ae9a7dd07a5248de602fb8) - **Breaking change**: Removes 206 custom properties that no rule in the
  stylesheet reads. `dist/styles.css` and `dist/theme-default.css` now declare
  only the 24 root properties the component CSS reads:

  - 17 `--pathable-color-*` properties;
  - `--pathable-brand-pathable-blue`, `--pathable-brand-lived-in-lime` and
    `--pathable-brand-bright-blue-brooks`;
  - `--pathable-font-heading`, `--pathable-font-body`,
    `--pathable-font-weight-normal` and `--pathable-font-weight-bold`.

  Nothing renders differently. The Sass variables and maps the removed properties
  came from (`$spacing-scale`, `$pathable-spacing-scale`, `$radius-scale`,
  `$typography-tokens` and the `$ui-*` sizes) stay in place. The `src/_utilities-tokens.scss` partial stays, so loading it still
  compiles, but it now emits nothing.

  **Migration**: replace each removed property with the class or value below.
  Spacing values follow the spacing token page (`tokens-spacing-units`), where one
  step is 0.5rem.

  | Removed                                                                                             | Replacement                                                                                                                                                          |
  | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `--space-4`, `--space-8`, `--space-12`, `--space-16`, `--space-24`, `--space-32`, `--space-48` (px) | Spacing tokens `05`, `1`, `105`, `2`, `3`, `4`, `6` (0.25rem, 0.5rem, 0.75rem, 1rem, 1.5rem, 2rem, 3rem), as the spacing classes such as `margin-105` or `padding-3` |
  | `--pathable-space-0` to `--pathable-space-8`                                                        | `margin-<n>` and `padding-<n>` (and their `-x`, `-y`, `-top`, `-bottom` forms), or `<n>` × 0.5rem                                                                    |
  | `--radius-sm`, `--radius-md`, `--radius-lg`                                                         | `radius-md` for `--radius-sm` (4px), `radius-lg` for `--radius-md` (8px); no class for `--radius-lg` (12px): use the value                                           |
  | `--ui-display-lg`, `--pathable-font-size-display-lg` (2rem)                                         | `font-heading-xl`                                                                                                                                                    |
  | `--ui-heading-lg`, `--pathable-font-size-heading-lg` (1.5rem)                                       | `font-heading-lg`                                                                                                                                                    |
  | `--ui-heading-md`, `--pathable-font-size-heading-md` (1.25rem)                                      | No size class matches; use `font-heading-md` (1.13rem) or `font-heading-lg` (1.5rem), or the value `1.25rem`                                                         |
  | `--ui-heading-sm`, `--pathable-font-size-heading-sm` (1.125rem)                                     | `font-heading-md`                                                                                                                                                    |
  | `--ui-body-lg`, `--pathable-font-size-body-lg` (1.125rem)                                           | `font-body-md`                                                                                                                                                       |
  | `--ui-body-md`, `--pathable-font-size-body-md` (1rem)                                               | `font-body-sm`                                                                                                                                                       |
  | `--ui-body-sm`, `--pathable-font-size-body-sm` (0.875rem)                                           | `font-body-2xs`                                                                                                                                                      |
  | `--ui-label-md`, `--pathable-font-size-label-md` (0.875rem)                                         | `font-ui-2xs`                                                                                                                                                        |
  | `--ui-label-sm`, `--pathable-font-size-label-sm` (0.75rem)                                          | `font-ui-3xs`                                                                                                                                                        |
  | `--ui-caption-md`, `--pathable-font-size-caption-md` (0.75rem)                                      | `font-body-3xs`                                                                                                                                                      |
  | `--pathable-font-alt`, `--pathable-font-alternate-heading`                                          | `font-family-alt`                                                                                                                                                    |
  | `--pathable-font-mono`                                                                              | `font-family-mono`                                                                                                                                                   |
  | `--pathable-font-subheading`                                                                        | No class; use the value `'Poppins', system-ui, sans-serif`                                                                                                           |
  | `--pathable-font-weight-semibold`                                                                   | `text-semibold`                                                                                                                                                      |
  | `--pathable-font-line-height-heading`, `-body`, `-body-sm`, `-caption-md` (1.25, 1.5, 1.43, 1.33)   | The `line-height-<family>-<key>` classes, such as `line-height-heading-3` or `line-height-body-4`, or the value                                                      |
  | `--pathable-brand-intelligent-jade`                                                                 | The `secondary` colour token, such as `bg-secondary` or `text-secondary`                                                                                             |
  | `--pathable-brand-tech-teal`                                                                        | The `primary-vivid` colour token, such as `bg-primary-vivid`                                                                                                         |
  | `--pathable-brand-shilling-silver`                                                                  | The `base` colour token, such as `bg-base`                                                                                                                           |
  | `--pathable-bg-<value>`                                                                             | `bg-primary`, `bg-base`, `bg-white`, `bg-secondary`, `bg-primary-vivid`, `bg-accent-cool`, `bg-error`, `bg-success`, `bg-transparent`                                |
  | `--pathable-text-<value>`                                                                           | `text-primary`, `text-base`, `text-primary-vivid` (muted and link), `text-secondary` (accent), `text-white`                                                          |
  | `--pathable-text-weight-<value>`                                                                    | `text-normal`, `text-semibold`, `text-bold`                                                                                                                          |
  | `--pathable-text-align-<value>`                                                                     | `text-left`, `text-center`, `text-right`                                                                                                                             |
  | `--pathable-padding-<n>`, `--pathable-padding-x-<n>`, `--pathable-padding-y-<n>`                    | `padding-<n>`, `padding-x-<n>`, `padding-y-<n>`                                                                                                                      |
  | `--pathable-margin-<n>`, `--pathable-margin-x-<n>`                                                  | `margin-<n>`, `margin-x-<n>`; `margin-x-auto` for `--pathable-margin-x-auto`; no class for `--pathable-margin-auto`: use `margin: auto`                              |
  | `--pathable-margin-y-<n>`, `--pathable-margin-top-<n>`, `--pathable-margin-bottom-<n>`              | `margin-y-<n>`, `margin-top-<n>`, `margin-bottom-<n>`                                                                                                                |
  | `--pathable-display-<value>`                                                                        | `display-<value>`, for `block`, `flex`, `inline`, `inline-block`, `none`                                                                                             |
  | `--pathable-font-family-<value>`                                                                    | `font-family-<value>`, for `alt`, `body`, `heading`, `mono`                                                                                                          |
  | `--pathable-border-<n>`, `--pathable-border-radius-<size>`                                          | `border-0`, `border-1px`, `border-2px`, `border-05` (4px); `radius-lg` (0.5rem); other values have no class                                                          |
  | `--pathable-flex-<value>`                                                                           | `flex-1`; no class for `fill` (`1 1 auto`)                                                                                                                           |
  | `--pathable-align-items-<value>`                                                                    | `flex-align-<value>`, for `baseline`, `center`, `end`, `start`, `stretch`                                                                                            |
  | `--pathable-justify-content-<value>`                                                                | `flex-justify-<value>` for `center`, `end`, `start`; `flex-justify` for `between`; no class for `around`                                                             |
  | `--pathable-width-<value>`, `--pathable-maxw-<value>`                                               | `width-auto`, `width-full`; `maxw-<value>` for `mobile`, `mobile-lg`, `tablet`, `desktop`                                                                            |

- [#724](https://github.com/PathableAI-org/styles/pull/724) [`a5aefcd`](https://github.com/PathableAI-org/styles/commit/a5aefcd82642943dd050f3a75f727bcda1f41375) - Adds `pathable-search__submit-text` and `pathable-search__submit-icon`.

  - Below 480px the submit text is visually hidden but stays the button's
    accessible name, and the icon shows.
  - From 480px the text shows and the icon is hidden.
  - The small size always shows the icon.

- [`81a9ff7`](https://github.com/PathableAI-org/styles/commit/81a9ff70d9bfb6c3cd70b93cdacd160629febd6e) - Adds the `pathable-sidenav__item` class, which gives every list item, at every
  nesting level, a 1px light grey divider above it.

- [#725](https://github.com/PathableAI-org/styles/pull/725) [`6b3bf18`](https://github.com/PathableAI-org/styles/commit/6b3bf18aa5003a5fa203eebd38ac655fe0f4c93e) - Adds the `pathable-site-alert--no-icon` and `pathable-site-alert--no-heading`
  modifiers.

  - `pathable-site-alert--no-icon` hides the status icon and removes the text
    indent.
  - `pathable-site-alert--no-heading` sets the bold lead-in of a site alert with
    no heading in the PathAble bold weight, and leaves its icon, padding and
    indent as they are with a heading.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - Adds `img/sprite.svg`, the USWDS icon sprite that `<use href>` icons point at,
  to the package's `img` folder.

- [#733](https://github.com/PathableAI-org/styles/pull/733) [`988bce8`](https://github.com/PathableAI-org/styles/commit/988bce8122d929f3a69b04b737ba23a92cbcc474) - Adds the `pathable-step-indicator--counters`, `--counters-sm`, `--center` and
  `--no-labels` modifiers, and the `pathable-step-indicator__heading-counter` and
  `pathable-step-indicator__heading-text` element classes.

- [#936](https://github.com/PathableAI-org/styles/pull/936) [`5acedf4`](https://github.com/PathableAI-org/styles/commit/5acedf49a6c0ac38b1704968f8c3e5a9349f379e) - Adds `components/SKILL.md`, a consumer agent guide (Agent Skill) that routes to
  the component, token and utility pages. It states how to load the CSS, where the
  accessibility boundary lies, what `unmet` and `unverified` mean and how to
  report a bug.

- [#943](https://github.com/PathableAI-org/styles/pull/943) [`d0f4009`](https://github.com/PathableAI-org/styles/commit/d0f40093338b464d7854497608214cb01095a112) - **Breaking change**: The compiled CSS no longer styles USWDS `usa-*` classes.
  `styles.css`, `components.css` and every file in `dist/css/` now contain
  only the `pathable-*` component selectors; the `usa-*` selectors that shipped
  beside them are gone, and so are rules that matched only when an element
  carried a `usa-*` class, such as `pathable-button` with `usa-button--hover`.
  Markup that uses only `pathable-*` classes renders as before.

  **Migration**: replace every `usa-*` class in your markup with the
  `pathable-*` class the component's page names, for example `usa-button` with
  `pathable-button` and `usa-card__body` with `pathable-card__body`. A `usa-*`
  class that has no `pathable-*` equivalent on a component page, such as
  `usa-button--hover`, is not supported; remove it.

- [#936](https://github.com/PathableAI-org/styles/pull/936) [`5acedf4`](https://github.com/PathableAI-org/styles/commit/5acedf49a6c0ac38b1704968f8c3e5a9349f379e) - **Breaking change**: Removes `AGENTS.md` from the package. It held instructions
  for contributors to this repository, not for consumers.

  **Migration**: point agents at
  `node_modules/@pathableai/styles/components/SKILL.md` instead. The brand rules
  stay in `BRAND_RULES.md`.

- [#883](https://github.com/PathableAI-org/styles/pull/883) [`98630ce`](https://github.com/PathableAI-org/styles/commit/98630ce3f412a7b6671a39f468e232958f548f24) - **Breaking change**: Removes `dist/img/`. Images now ship once, under `img/`.

  - The build empties `dist/`, `img/`, `fonts/` and `components/` first, so the
    package tarball holds only current build output.
  - The package adds the exports `./package.json`, `./components/*` (the component
    pages) and `./img/*`. Existing entry points resolve unchanged.

  **Migration**: replace `@pathableai/styles/dist/img/...` with
  `@pathableai/styles/img/...`, for example the icon sprite
  `@pathableai/styles/img/sprite.svg`.

- [`333b3b1`](https://github.com/PathableAI-org/styles/commit/333b3b12f88f279a3fd2b36dfd31eea5bbce27f6) - Adds the `pathable-summary-box__body` element class.

- [#359](https://github.com/PathableAI-org/styles/pull/359) [`971fd9e`](https://github.com/PathableAI-org/styles/commit/971fd9e559030d0b528e4540b3bff1f2c1b93aa2) - Adds the `--pathable-surface-focus-ring` custom property, which sets the colour
  of the shared focus outline on `pathable-button`, `pathable-input`,
  `pathable-select` and `pathable-textarea` to suit the background behind them, so
  the outline stays visible there. Without it, the outline keeps
  `--pathable-color-focus-ring`. `pathable-button--unstyled` keeps its USWDS 4px
  ring.

  - The `bg-primary` utility (with its `hover:` variant) and
    `pathable-dark-background` reset the property, so a dark container inside a
    Jade or Silver background keeps the Bright Blue Brooks ring.
    `bg-primary-vivid` sets a light ring instead.
  - A button or form field that carries one of those utilities itself keeps the
    ring of the background behind it.
  - Outside a background that sets the property, nothing changes.
  - If you put a dark container of your own inside a Jade or Silver background,
    set `--pathable-surface-focus-ring: initial` on it, or its controls inherit
    the background's dark ring.
  - To give a container of your own a different ring, set the property to that
    colour.

- [#741](https://github.com/PathableAI-org/styles/pull/741) [`5993b7f`](https://github.com/PathableAI-org/styles/commit/5993b7fa07d0347f9d892d96bd8fe5b0e1e383ec) - Adds the `pathable-table--stacked`, `pathable-table--stacked-header`,
  `pathable-table--sticky-header` and `pathable-table-container--scrollable`
  classes.

  - `pathable-table--stacked` and `pathable-table--stacked-header` stack table
    rows as blocks below 480px, with border-box cells so the row separators span
    the row.
  - `pathable-table--sticky-header` keeps the header row in view while the table
    scrolls.
  - `pathable-table-container--scrollable` scrolls a wide table horizontally, and
    shows the PathAble focus ring when focused. Add `tabindex="0"` to it.

- [#744](https://github.com/PathableAI-org/styles/pull/744) [`a1fbbcd`](https://github.com/PathableAI-org/styles/commit/a1fbbcd18dbe98e4679cc62c26c034eec9b5dadf) - Adds the `pathable-input--success` state modifier and the `pathable-input--2xs`,
  `--xs`, `--sm`, `--small`, `--md`, `--medium`, `--lg`, `--xl` and `--2xl` width
  modifiers.

  - The width modifiers cap the input at the USWDS input widths (5ex to 50ex) and
    win over the form's own width rule, including inside a `pathable-form`.
  - The success border is the theme's dark green (`#0d7a63`, 5.3:1 on white)
    rather than its success colour (2.8:1), so the state border meets the 3:1
    non-text contrast minimum.

- [#820](https://github.com/PathableAI-org/styles/pull/820) [`edc7e64`](https://github.com/PathableAI-org/styles/commit/edc7e649fc84f72c9e38ddc6de5d2ac93fb1ba87) - **Breaking change**: The layout grid and the components now use
  `box-sizing: border-box`, as USWDS intends, so some existing layouts change
  size. This fixes content-box layouts such as a one-line alert body growing
  taller than its icon needs. The package still does not emit USWDS's global
  sizing reset.

  - `grid-container` and every `grid-container-<width>` are border-box, so their
    `max-width` now includes the side padding. A `grid-container` is unchanged up
    to a 1024px viewport, then its content area is up to 64px narrower; from a
    1088px viewport it is 960px instead of 1024px wide. That also narrows the
    footer content.
  - `grid-row` and the direct children of a `grid-gap` row are border-box. A child
    of a gapped row without a `grid-col` class now has its gap padding inside its
    width instead of added to it, and a `grid-row` that sets its own width
    together with padding or a border is smaller. `grid-col` columns were already
    border-box and are unchanged.
  - Social links in the footer are 48px squares (3rem including their padding)
    instead of 56px, so more of them fit on one row at narrow widths.
  - Content you place inside a form, fieldset, alert body, table, prose table,
    summary box, search, side navigation, footer, tag, button, hint, input group,
    checkbox label or radio label now inherits `box-sizing: border-box` from the
    component. An element there that sets a width or height together with padding
    or a border is smaller than before.
  - Content placed inside a card keeps the sizes it has outside one.

  **Migration**:

  - To keep the old size of an element you placed inside one of those
    components, set `box-sizing: content-box` on it.
  - To keep a 1024px content area in a `grid-container` on wide screens, set
    `max-width: 68rem` on it (1024px plus its 32px padding on each side, at a 16px
    root).
  - Check a `grid-row` that sets its own width together with padding or a border,
    and grid children of a `grid-gap` row that have no `grid-col` class: add
    the padding and border to their width, or set `box-sizing: content-box`.

- [#624](https://github.com/PathableAI-org/styles/pull/624) [`f03bc15`](https://github.com/PathableAI-org/styles/commit/f03bc155dcec7e906be6daf612a2d776f0097c8a) - Adds the rest of the USWDS utility classes that the utilities pages name, under
  their own names and without a prefix:

  - `border-solid`, `border-dashed`, `border-dotted` and `border-width-*`.
  - `radius-*`, `clearfix`, `float-*` and `overflow-*`.
  - `top-*`, `right-*`, `bottom-*`, `left-*` and `pin-*`.
  - `flex-wrap`, `flex-justify-*` and `flex-align-self-*`.
  - `maxh-*`, `minh-*` and `minw-*`.
  - `add-aspect-*`, `circle-*` and `square-*`.
  - `text-indent-*`, and the `text-italic`, `text-underline`, `text-no-underline`,
    `text-strike`, `text-no-wrap`, `text-pre-wrap`, `text-sub`, `text-super` and
    `text-tabular` text styles.

  The `mobile-lg:`, `tablet:` and `desktop:` prefixes now also work on `display`,
  `margin`, `padding`, `border`, `radius`, `font`, `line-height` and `measure`
  (for example `tablet:display-none` and `tablet:padding-4`), and `hover:bg-*` and
  `hover:text-*` exist.

- [#623](https://github.com/PathableAI-org/styles/pull/623) [`93b2d13`](https://github.com/PathableAI-org/styles/commit/93b2d13acdd151dd0b655c2d9c7638c0787000b4) - Adds `bg-*` and `text-*` utilities for the USWDS grayscale and basic colour
  names, under their own names and without a prefix: `bg-gray-5` to `bg-gray-90`,
  and `bg-red`, `bg-orange`, `bg-gold`, `bg-yellow`, `bg-green`, `bg-mint`,
  `bg-cyan`, `bg-blue`, `bg-indigo`, `bg-violet` and `bg-magenta`, with the
  matching `text-*` classes.

  - The state colours (`bg-error`, `bg-warning`, `bg-success`, `bg-info`,
    `bg-disabled`) are included.
  - The numbered system colours (`bg-red-50v`, `bg-gray-cool-60`) still have no
    class.

- [#617](https://github.com/PathableAI-org/styles/pull/617) [`bed8b46`](https://github.com/PathableAI-org/styles/commit/bed8b46da5067d81f1143ab51cbf7464629deeb2) - Adds the USWDS colour, spacing and list-reset utilities, under their own names
  and without a prefix:

  - `bg-*` and `text-*` for every theme colour grade (`bg-primary`,
    `bg-secondary-light`, `bg-accent-warm-dark`, `bg-base-lightest`, `bg-ink`,
    `text-ink`, plus `black`, `white` and `transparent`). Colours come from the
    PathAble theme tokens.
  - `padding-*` and `margin-*`, including the side variants such as
    `margin-bottom-1`.
  - `add-list-reset`.

- [#623](https://github.com/PathableAI-org/styles/pull/623) [`93b2d13`](https://github.com/PathableAI-org/styles/commit/93b2d13acdd151dd0b655c2d9c7638c0787000b4) - Adds the USWDS utility classes that the token pages name, under their own names
  and without a prefix:

  - `border`, `border-color`, `outline` and `outline-color` (`border-2px`,
    `border-primary`, `outline-2px`, `outline-accent-cool`), and
    `underline-<token>`.
  - `display`, `flex`, `flex-direction` and `align-items` (`display-flex`,
    `flex-1`, `flex-column`, `flex-align-center`), and `order` with the
    `mobile-lg:`, `tablet:` and `desktop:` prefixes.
  - `shadow-1` to `shadow-5` with the `hover:` prefix, `opacity-*`, `z-*` and
    `position`.
  - `width`, `height`, `maxw-*`, `text-align` and `text-transform`.
  - `font-family-*`, `font-<family>-<size>`, `line-height-*`, `measure-*`,
    `text-ls-*`, and the `text-light`, `text-normal`, `text-semibold` and
    `text-bold` weights.

  Brand typefaces are normalised to the USWDS base optical size (362px), so the
  type scale renders as the font-size page states (`font-body-sm` is 1rem).

### Patch Changes

- [#772](https://github.com/PathableAI-org/styles/pull/772) [`1307ab1`](https://github.com/PathableAI-org/styles/commit/1307ab1ccc5f30878398e51cf60bebdfe7f51119) - Info alerts inside `pathable-dark-background` now keep their own text
  and link colours, instead of white text and pale links on the pale surface.

- [#900](https://github.com/PathableAI-org/styles/pull/900) [`2626d69`](https://github.com/PathableAI-org/styles/commit/2626d6950ded6112409b95dec3d5e1b110f34e23) - `pathable-alert` and `pathable-site-alert` with no status modifier now render
  as the info status, as their component pages say, instead of a plain grey
  alert with no icon.

  - The alert has the `#edf5fd` background, the `#4899e8` bar, the info icon and
    a 40px text indent, the same as with `pathable-alert--info`.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - `pathable-alert` now renders every state on its component page, and the error
  alert's text is no longer white on a pale pink tint.

  - `pathable-alert__heading` and `pathable-alert__text` now have their heading
    and text styles, including in the alert nested in `pathable-site-alert`.
  - The success, warning and error alerts fill the body with the status colour and
    set text, icon and links in the status text colour.
  - Links in the emergency alert are white.
  - The info alerts use a PathAble Blue focus ring, which has 3:1 on
    their surface.
  - Long words in an alert wrap instead of running out of it under large text.
  - The status icon is laid out in the normal flow of the body and shows in
    forced-colours mode.
  - A one-line alert is no longer 32px taller than it needs to be.

- [#507](https://github.com/PathableAI-org/styles/pull/507) [`f76e359`](https://github.com/PathableAI-org/styles/commit/f76e3596effa991766d84be87fae2288fb4588d1) - Controls inside `bg-primary-vivid` now draw the shared focus ring in white
  (7.7:1), instead of Bright Blue Brooks (2.6:1). The controls are
  `pathable-button`, `pathable-input`, `pathable-select` and `pathable-textarea`.

  - Light containers nested in `bg-primary-vivid` reset the ring to Bright Blue
    Brooks, so a white ring does not inherit into them: the `bg-white`
    utility, the card container and the table.
  - The info alerts inside `bg-primary-vivid` use PathAble Blue.
  - A custom light container nested in `bg-primary-vivid` should set
    `--pathable-surface-focus-ring: initial`.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - `pathable-breadcrumb` links now draw the PathAble focus outline
  (`--pathable-color-focus-ring`) instead of the browser's default focus ring.

  - `pathable-breadcrumb` resets `--pathable-surface-focus-ring`, so the outline
    stays visible on its white background inside a `bg-primary-vivid` container.
  - Below 480px, the items hidden at that width stay keyboard-focusable, and one
    whose link has focus is shown above the parent link while it has focus, so the
    focus can be seen.

- [#824](https://github.com/PathableAI-org/styles/pull/824) [`ba74a81`](https://github.com/PathableAI-org/styles/commit/ba74a814adc5e2a8392c06422b0a4da3365592f3) - `pathable-breadcrumb` chevron separators, and the back arrow before the parent
  link on narrow screens, are now drawn in a mid grey (`gray-cool-60`, `#565c65`,
  6.7:1 on white) instead of Shilling Silver (`#dde2e8`, 1.3:1), so they can be
  seen on the breadcrumb's white background.

- [#326](https://github.com/PathableAI-org/styles/pull/326) [`b9ee8f7`](https://github.com/PathableAI-org/styles/commit/b9ee8f70daf5bd91bc56a9a173ba8a491c547754) - `pathable-button--accent-warm` now renders as the accent-warm button, a Lived-In
  Lime fill with PathAble Blue text, as USWDS intends, instead of the filled
  primary button.

- [#338](https://github.com/PathableAI-org/styles/pull/338) [`fed6fad`](https://github.com/PathableAI-org/styles/commit/fed6fad53a62ab8ed5330545e52f34a05e1ae4f4) - Focus on `pathable-button` and its filled modifiers now shows the brand focus
  outline, 2px of `--pathable-color-focus-ring` (Bright Blue Brooks), instead of
  the browser's default ring.

  - The outline is the one the form controls use: it also shows after a pointer
    click, and uses the system `Highlight` colour in forced-colors mode.
  - `pathable-button--unstyled` keeps its USWDS 4px Bright Blue Brooks ring.

- [#503](https://github.com/PathableAI-org/styles/pull/503) [`a1a4de1`](https://github.com/PathableAI-org/styles/commit/a1a4de1a52e1f4698ae95c822b82dfb7aba7c19c) - `pathable-button-group` now keeps 8px between stacked buttons below 480px, so
  the focus ring of a focused button shows on all four sides instead of being
  covered by the next button.

  - From 480px the row wraps onto more lines when its buttons do not fit, so none
    runs past the container.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - A `pathable-icon` inside a `pathable-button` no longer shrinks when the label is
  long.

- [#296](https://github.com/PathableAI-org/styles/pull/296) [`6525a15`](https://github.com/PathableAI-org/styles/commit/6525a153e0bcfd94df903b813275d12a041a8b7f) - `pathable-button pathable-button--outline` renders as an outline button again: a
  transparent background, with a 2px inset border and text in the text colour
  (`--pathable-color-text`), instead of a filled primary button.

  - The inverse outline (`pathable-button--outline pathable-button--inverse`) is
    now transparent at rest, as USWDS intends, instead of the primary fill.

- [#328](https://github.com/PathableAI-org/styles/pull/328) [`9c99822`](https://github.com/PathableAI-org/styles/commit/9c998224ab9287e3a74a1cc6d0d80b48d6dde898) - `pathable-button pathable-button--unstyled` renders as an unstyled button again:
  a transparent background with underlined link text in the link colour
  (`--pathable-color-link`), instead of a filled primary button with no padding.

  - A disabled unstyled button (native `disabled` or `aria-disabled="true"`) now
    stays transparent with the disabled text colour on hover, on press and, with
    `aria-disabled`, on focus, as in USWDS. It showed the filled disabled-button
    background.

- [#550](https://github.com/PathableAI-org/styles/pull/550) [`a9055f4`](https://github.com/PathableAI-org/styles/commit/a9055f44c56ae1988ef6ee00c7a326bd97582dc3) - `pathable-button` with `width-full` now fills its container at every
  viewport width, instead of stopping at its content width from 30em up.

  - The width utilities now win on a button at every viewport width, so
    `width-auto` also shrinks a button to its content width below 30em, where
    USWDS used to keep it full width.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - `pathable-card__container` and the card's own parts (`pathable-card__header`,
  `__body`, `__footer`, `__media` and `__img`) now use `box-sizing: border-box`,
  so a card in a group no longer reaches 4px past its box and an inset media
  column in a flag card is 15rem wide. Content placed in a card is not affected.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - A `pathable-button` that is a direct child of a card header, body or footer is
  now never wider than that part, and its label wraps.

  - A word breaks inside the button only when it alone is wider than the button's
    content box.
  - A lone button that is a direct child of a card footer loses its right margin,
    and a margin-right utility does not apply to it.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - A `pathable-card--flag` or `pathable-card--media-right` card now stacks like a
  card with media when the card is narrower than 30rem, even from a 40em viewport,
  so the 15rem media column never squeezes the text at a large text size.

  - From a 40em viewport, a flag card whose width comes from its content (for
    example `width-auto` or a shrink-to-fit parent) is 30rem wide, or the viewport
    width if that is less, because its two-column layout depends on its own width.
    As a flex or grid item it shrinks to the space available and stacks below
    30rem.
  - Below 40em a flag card is sized like any other card.
  - From a 40em viewport, a flag card is an unnamed inline-size query container,
    so container queries and `cqi` or `cqw` units inside it resolve against the
    card.

- [#470](https://github.com/PathableAI-org/styles/pull/470) [`7f9242d`](https://github.com/PathableAI-org/styles/commit/7f9242d6142be6110cf8eed55ffafcdc47b2cc49) - A long single word in a `pathable-card__heading` now breaks to stay inside the
  card, instead of overflowing it at increased text size on a narrow viewport.

  - A heading whose word is wider than the heading's content box, even if it fits
    in the card's padding, now breaks too.

- [#486](https://github.com/PathableAI-org/styles/pull/486) [`ed02277`](https://github.com/PathableAI-org/styles/commit/ed0227700f4b1d058a470c4017bad3df1ae38b36) - `pathable-card__media` images and SVGs now scale to the card's width instead of
  keeping their intrinsic width, so a 600px-wide image no longer overflows a card
  or scrolls the page horizontally on narrow viewports.

  - Flag cards are sized the same way below the tablet breakpoint. Above it they
    keep the USWDS cropped media column.
  - Direct `img`, `svg`, `picture` and `video` children of `pathable-card__media`
    are now block-level, so the gap under an inline image is gone and the content
    below moves up about 4px.
  - In a card with media, `pathable-card__media` now clips its top corners to the
    card's inner radius, so anything positioned to stick out of the media is
    clipped.

- [#316](https://github.com/PathableAI-org/styles/pull/316) [`6a60e25`](https://github.com/PathableAI-org/styles/commit/6a60e25fcb496b37d88589c67c1dbafe2bbc764f) - A `pathable-checkbox` root that wraps the input and its label, such as `<label
class="pathable-checkbox">`, is now block-level, so the checkbox starts on its
  own line instead of continuing the line of an inline sibling such as a
  `pathable-hint`.

  - The label's click target now spans the row.
  - A bare `<input class="pathable-checkbox">` keeps its inline layout.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - Long words in a `pathable-collection` item, tags included, now wrap inside the
  body instead of running out of it under large text on a narrow screen.

- [#444](https://github.com/PathableAI-org/styles/pull/444) [`dd85a17`](https://github.com/PathableAI-org/styles/commit/dd85a17eb411e6e8ff55615ba9997e2a30bcaf0e) - `pathable-collection__heading` and `pathable-process-list__heading` are now set
  in the brand heading typeface (Fredoka Regular) instead of Nunito.

  - The process list heading also drops its weight 700, which would otherwise be a
    synthesised bold of Fredoka.

- [#440](https://github.com/PathableAI-org/styles/pull/440) [`890a5d1`](https://github.com/PathableAI-org/styles/commit/890a5d12462aa009bd89110dfb553d2646edec26) - The `components/index.md` page now explains `status: unverified` as well as
  `status: unmet`, so a reader who takes the index as the legend does not read an
  unverified guarantee as tested behaviour.

- [#508](https://github.com/PathableAI-org/styles/pull/508) [`b525b89`](https://github.com/PathableAI-org/styles/commit/b525b89779bae3bfe0e77573aa4ec4ff174a41aa) - Focus outlines that components draw outside themselves now take their colour
  from the background behind them (`--pathable-surface-focus-ring`), so they keep
  3:1 contrast on Intelligent Jade, Shilling Silver and danger red. This covers
  `pathable-link`, `pathable-button--unstyled` and the card outline.

  - The `bg-secondary`, `bg-success`, `bg-base` and `bg-error` utilities and the `pathable-alert--success`, `--warning`,
    `--error` and `--emergency` alerts now set the ring for the controls on them:
    on-accent blue, PathAble Blue, and white on the emergency alert.
  - On those backgrounds the ring no longer uses `--pathable-color-focus-ring`, so
    a theme's `focusRing` override does not reach controls there.
  - The `hover:` variants of those utilities and of `bg-primary-vivid` set the
    ring only while the container is hovered.
  - Other background classes, including `bg-secondary-vivid`, `bg-ink` and
    `bg-accent-cool-dark`, leave the ring as it is.
  - The outline is unchanged outside those backgrounds.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - Links, the email input and the button in the grey primary and secondary sections
  of `pathable-footer` now get a PathAble Blue focus ring, because Bright Blue
  Brooks is under 3:1 there.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - Contact links in `pathable-footer` can now wrap mid-address, so a long email
  does not push the page sideways at 200% text.

  - The `pathable-social-link__icon` now fills its square link.
  - The slim footer keeps its logo image and name together.

- [#896](https://github.com/PathableAI-org/styles/pull/896) [`b9611dd`](https://github.com/PathableAI-org/styles/commit/b9611ddd2ba82df498f6569aa448cb0612d93aa2) - A `pathable-button` inside a `pathable-form` now has a top margin of 8px, and
  24px from a viewport 480px wide upward, as in the USWDS form. Before, a submit
  button touched the last field above it and that field's focus ring was drawn
  over the button.

  - A button in a `pathable-button-group` inside the form gets no top margin from
    the form, so the group's 8px spacing and the buttons' own height hold there
    too.

- [#297](https://github.com/PathableAI-org/styles/pull/297) [`cb2f028`](https://github.com/PathableAI-org/styles/commit/cb2f028d9f12cd87730f9a75a2208af6cab2bedb) - `pathable-input`, `pathable-select` and `pathable-textarea` now show the brand
  focus outline (`--pathable-color-focus-ring`, Bright Blue Brooks) on focus,
  instead of the browser's default focus ring.

  - The outline also shows on pointer focus, as the USWDS focus rule these fields
    were designed for does.
  - Under `forced-colors: active` the outline uses the system `Highlight` colour.

- [#905](https://github.com/PathableAI-org/styles/pull/905) [`b6ff3ec`](https://github.com/PathableAI-org/styles/commit/b6ff3ec3b5ce11a1b3a039de789b052854b198a8) - The form, text input, select and memorable date component pages now say to
  leave at least `1.25rem` of space to the left of a `pathable-form-group--error`
  from a `64em` viewport upward.

  - From that width the group moves `1.25rem` to the left so its dark red error
    bar sits outside the field's left edge, and a container with less left
    padding or margin cuts the bar off.
  - Set the gutter in `rem`, so it grows with the reader's font size.

- [#892](https://github.com/PathableAI-org/styles/pull/892) [`89447f4`](https://github.com/PathableAI-org/styles/commit/89447f4f4bf3ba3a3fed2825d3b39e266b71a656) - A `pathable-fieldset` inside a `pathable-form` now has a 24px top margin, the
  same as a `pathable-label`, so its legend is no longer flush against the field
  above it.

  - A fieldset that is the first child of a `pathable-form-group` keeps no margin
    of its own, so the group's spacing is not doubled.

- [#489](https://github.com/PathableAI-org/styles/pull/489) [`a65c278`](https://github.com/PathableAI-org/styles/commit/a65c278da3a3172b763ac263013da129ab039405) - `pathable-card` and `pathable-prose` headings in the heading typeface (Fredoka)
  now render at Fredoka Regular (weight 400), as the brand rules specify, instead
  of a browser-synthesised bold. The package ships only Fredoka Regular.

- [#926](https://github.com/PathableAI-org/styles/pull/926) [`374b02c`](https://github.com/PathableAI-org/styles/commit/374b02ca6f57e369acb1bb63be15c7aaad67388d) - The `pathable-icon-list` component page now gives the left padding of
  `pathable-icon-list__content` as 0.4rem, which the CSS already sets, instead of
  0.396rem.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - A `pathable-icon` inside `pathable-icon-list__icon` is now 1.5rem square
  (2.25rem with `pathable-icon-list--size-lg`), instead of 1em.

  - Long words in the content of `pathable-icon-list` wrap instead of running out
    of it under large text on a narrow screen.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - A `pathable-icon` in a `pathable-input-prefix` or `pathable-input-suffix` is now
  1.5rem square and centred.

  - A text prefix or suffix now has a box as tall as its text.

- [#626](https://github.com/PathableAI-org/styles/pull/626) [`950bade`](https://github.com/PathableAI-org/styles/commit/950bade2f4774c7a308413b90c74cdf76f4df8d3) - The text and icon colour of `pathable-input-prefix` and `pathable-input-suffix`
  is now the muted text colour, Tech Teal (7.71:1 on white), instead of Shilling
  Silver (1.3:1). The disabled appearance is unchanged.

- [#903](https://github.com/PathableAI-org/styles/pull/903) [`3e1dd73`](https://github.com/PathableAI-org/styles/commit/3e1dd73975b731ddd67492143cfba5189738444c) - The `pathable-input-group--success` border is now dark green (`#0d7a63`),
  with 5.3:1 contrast on white, instead of Intelligent Jade (`#1cae96`, 2.8:1),
  so it matches the `pathable-input--success` border.

- [#930](https://github.com/PathableAI-org/styles/pull/930) [`68a3c00`](https://github.com/PathableAI-org/styles/commit/68a3c00713954f6a77f267ac0b7d701aa133a572) - The gap and offset example on the layout grid utilities page now stacks its two columns on a phone and centres them with an offset from the tablet breakpoint, so text at 200% size no longer overlaps.

- [#925](https://github.com/PathableAI-org/styles/pull/925) [`c815390`](https://github.com/PathableAI-org/styles/commit/c81539009354b75ba1b6b47ddf6c888e693686be) - `pathable-legend` no longer keeps the browser's default inline padding of 2px
  on each side, matching USWDS.

  - The legend text lines up with the hint, labels and controls in the same
    fieldset instead of starting 2px to their right.
  - The legend text has 4px more width, so a legend that only just wrapped may
    now fit on one line, and the content under it moves up by a line.

- [#552](https://github.com/PathableAI-org/styles/pull/552) [`abb5cdc`](https://github.com/PathableAI-org/styles/commit/abb5cdc8722a9e965157d1de70d648702cba402e) - `pathable-legend` text now renders in the brand text colour, PathAble Blue
  (`#00365c`), instead of the browser's default black.

- [#918](https://github.com/PathableAI-org/styles/pull/918) [`ffc0642`](https://github.com/PathableAI-org/styles/commit/ffc06429a78b27e5db5b73126ed3def7e3761791) - `pathable-legend` inside `bg-primary`, `bg-primary-vivid`, `bg-secondary`,
  `bg-success`, `bg-error`, `bg-accent-cool`, `text-base`, `text-primary`,
  `text-primary-vivid`, `text-secondary` or `text-white` now takes the
  container's text colour, instead of PathAble Blue (`#00365c`), so a legend in
  `bg-primary text-white` is white (12.5:1) rather than 1:1.

- [#491](https://github.com/PathableAI-org/styles/pull/491) [`eed5140`](https://github.com/PathableAI-org/styles/commit/eed514038230c658520fe8f9738cabea7fc2846d) - `pathable-link` now takes its colour from `--pathable-color-link` and its focus
  outline colour from `--pathable-color-focus-ring`, so a theme override of `link`
  or `focusRing` reaches it. The hover and active colours stay fixed brand values.

- [#928](https://github.com/PathableAI-org/styles/pull/928) [`ca5b4f7`](https://github.com/PathableAI-org/styles/commit/ca5b4f74cb06fa2e232971e88ed122dcf0f202ca) - The negative margin example on the margin and padding utilities page now pulls its second line up into the bottom padding of a shaded panel, instead of over the text of the line above.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - Each form group in a `pathable-memorable-date` now has a 16px top margin and a
  16px right margin and is as wide as its content, instead of the form group's
  24px top margin and no right margin.

  - The day and a text month input are 48px wide, and the year input is 72px wide.

- [#888](https://github.com/PathableAI-org/styles/pull/888) [`bf84982`](https://github.com/PathableAI-org/styles/commit/bf8498201f03c747fce27893329d41f281b8a335) - `pathable-pagination` page buttons, arrow links and the current page button now
  show the PathAble focus ring (Bright Blue Brooks) instead of the browser
  default.

  - To keep the ring on its white background, the pagination has 4px of padding
    above and below (8px below at 640px and narrower, or on a coarse pointer),
    with its margin reduced by the same amount.
  - On a coloured surface its white box is therefore taller, and an element whose
    margin collapses with the pagination's sits up to 4px (8px) lower.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - `pathable-pagination` now wraps onto further centred rows, 8px apart, when it
  does not fit, instead of running past the viewport.

  - The 44px touch target now applies to page buttons as well as arrow links, up
    to and including a 640px viewport.
  - The overflow item is now 40px tall like the other items, instead of 56px.
  - A `pathable-icon` in a pagination is exactly 18px.

- [#923](https://github.com/PathableAI-org/styles/pull/923) [`5667bd4`](https://github.com/PathableAI-org/styles/commit/5667bd43bd37dec321f9f53ef2c79fde14f99305) - `pathable-paragraph` now uses the body font and the theme text colour outside
  `pathable-prose`, instead of the browser's default serif font in black. Inside
  alerts, site alerts, dark backgrounds, cards, summary boxes, footer sections, the
  coloured `bg-*` utilities and the `text-<colour>` utilities it keeps the container's text colour.

- [#478](https://github.com/PathableAI-org/styles/pull/478) [`797941d`](https://github.com/PathableAI-org/styles/commit/797941d97b8acbedb7768e1c1d26d13c85306ea0) - The numbered marker of `pathable-process-list__item` is now 2.5rem across
  including its border, instead of 3rem, and the connector line is centred under
  the markers instead of running 4px left of centre.

  - In forced-colors mode the marker keeps a complete ring, drawn in the system
    colours, instead of having its top cut by the numeral's backplate.

- [#488](https://github.com/PathableAI-org/styles/pull/488) [`621d8e7`](https://github.com/PathableAI-org/styles/commit/621d8e750b591d245b9e6d18a2898884ca3f32e6) - `pathable-collection` and `pathable-process-list` now render the same when they
  are direct children of `pathable-prose` as outside it. The prose list padding
  and item spacing no longer override the collection's flush list and item
  margins, or move the process list's connector line away from its markers.

- [#353](https://github.com/PathableAI-org/styles/pull/353) [`bfbbb3b`](https://github.com/PathableAI-org/styles/commit/bfbbb3b3b7625f313ff4d77e5a19086b1a414866) - A `pathable-radio` root that wraps the input and its label, such as `<label
class="pathable-radio">`, is now block-level, so each radio starts on its own
  line instead of continuing the line of an inline sibling such as a
  `pathable-hint` or the previous radio.

  - The label's click target now spans the row.
  - A bare `<input class="pathable-radio">` keeps its inline layout.

- [#948](https://github.com/PathableAI-org/styles/pull/948) [`f08f96d`](https://github.com/PathableAI-org/styles/commit/f08f96d971fa42e1933fd00b246dfa15d5e623e1) - `pathable-range` now draws the shared PathAble focus ring, and inside a
  `pathable-form` it fills the form like the other controls instead of stopping
  at 480px. A component page now documents it.

  - The package ships no JavaScript, so build the value readout yourself, and add
    `aria-valuetext` where the number alone is not meaningful.

- [#498](https://github.com/PathableAI-org/styles/pull/498) [`a4117af`](https://github.com/PathableAI-org/styles/commit/a4117afcf838522546c8a58b065ba987c8244486) - `pathable-site-alert` and `pathable-error-message` now render in Nunito, the
  brand body typeface, when the page sets no font, instead of the browser's
  default serif font.

  - Text widths and line heights shift slightly, because Nunito's metrics differ
    from the fallback fonts.
  - Text that asks for `font-weight: 700`, such as the site alert's lead-in, now
    renders in Nunito SemiBold, because the package ships only Nunito 400 and 600.
    Before, it rendered bold in the fallback font.

- [#893](https://github.com/PathableAI-org/styles/pull/893) [`e7d8c20`](https://github.com/PathableAI-org/styles/commit/e7d8c20a402ad85ab986edfaa7e26d6d83719188) - The `pathable-search` submit button no longer shrinks beside the field: it stays
  3rem wide when icon-only, and the small size stays at least 3rem.

  - From 480px it is as wide as its text plus padding, and a long label wraps only
    when the row is too narrow.

- [#862](https://github.com/PathableAI-org/styles/pull/862) [`afe6dd5`](https://github.com/PathableAI-org/styles/commit/afe6dd5db6c492dc20bd47839df339d425371e65) - In browsers that support `appearance: base-select`, a single `pathable-select`
  now draws its arrow with `::picker-icon`, so automated colour-contrast checks no
  longer report the select as incomplete. The arrow looks the same, and the opened
  list is still the browser's own.

- [#482](https://github.com/PathableAI-org/styles/pull/482) [`384d9c8`](https://github.com/PathableAI-org/styles/commit/384d9c8e6120dbe27963c91a799cc25540c216d7) - A single `pathable-select` now wraps its selected value and grows in height,
  instead of cutting the value off when the text size is increased on a narrow
  screen.

  - Chromium wraps the value. Firefox keeps it on one line, and forced-colors mode
    keeps the previous fixed height, so a long value can still be cut off in both
    at 200% text. WebKit has not been checked.
  - A single word wider than the select's text area is still cut off.
  - A `multiple` select is unchanged.
  - A select that is a direct flex or grid item now stretches to the row's height,
    unlike `pathable-input`, which keeps its fixed height. Set `align-self` on the
    select to opt out.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - The `pathable-sidenav` current-page bar now uses the link colour and is 4px wide
  at the left edge of the link at every viewport width and nesting level, and it
  is no longer hidden on current links in a nested list.

  - Links in `pathable-sidenav` now show a 2px focus ring with no offset, and
    `Highlight` in forced-colors mode.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - The `pathable-alert` nested in `pathable-site-alert` now gets the info or
  emergency surface, the status icon, the site-margin content width and the slim
  styles of a site alert.

  - Links in an emergency site alert take the alert's white text colour, and its
    focus ring takes the danger text colour.

- [#481](https://github.com/PathableAI-org/styles/pull/481) [`cb5057b`](https://github.com/PathableAI-org/styles/commit/cb5057b035158abf9bb119ecb5db676852749c86) - `pathable-sr-only` no longer adds about 999em of horizontal scroll to a
  right-to-left page, or to any scrolling container. It now hides its text in
  place, as a 1px box clipped to nothing, instead of moving it 999em to the left.

  - The text stays in the accessibility tree.
  - The element no longer keeps its natural width and height, and it is no longer
    offset from its containing block.

- [#454](https://github.com/PathableAI-org/styles/pull/454) [`0315ca1`](https://github.com/PathableAI-org/styles/commit/0315ca12b53b6edd92c73dfadefc7482072849d4) - The `pathable-step-indicator__current-step` counter is now a 2.5rem circle with
  its number centred, instead of about 3.7rem across below 40em and 3.3rem from
  40em, with the number above the centre.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - A long label in `pathable-step-indicator` no longer widens its segment, so
  segments stay equal under enlarged text instead of overflowing the row.

- [#931](https://github.com/PathableAI-org/styles/pull/931) [`30a65cf`](https://github.com/PathableAI-org/styles/commit/30a65cf0946722fd387c8347a90e19323adb04f8) - Corrects the shipped `README.md`, `BRAND_RULES.md` and component index so they
  describe only what the package contains.

  - The README no longer lists dark and high-contrast theme foundations: the
    package ships one theme, the light default.
  - The README says the full `@pathableai/styles` import includes the theme,
    components and utilities, and points to the font-family page for Poppins
    subheadings, because no class applies Poppins.
  - `BRAND_RULES.md` describes focus-ring and paragraph colours by class and
    resulting colour, without naming internal custom properties. It also says no
    class or role applies Poppins and points to the font-family page for
    subheading guidance.
  - The component index says every component class appears on one of its pages.

- [#901](https://github.com/PathableAI-org/styles/pull/901) [`0451959`](https://github.com/PathableAI-org/styles/commit/0451959017cb31ab75d03a77cab1dc3b9452e8cd) - A focused `pathable-summary-box__link` now draws the PathAble 2px focus ring in
  PathAble Blue instead of the browser default ring.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - The `pathable-summary-box` component page now documents a `<section
aria-labelledby>` instead of `<div role="region">`. The old markup renders the
  same.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - The first and last child of `pathable-summary-box__text`, for example a list or
  paragraph, no longer add a top or bottom margin, so a list sits 8px closer to
  the heading.

  - A long word in the heading or text now wraps inside the box under enlarged
    text instead of running past its border.

- [#927](https://github.com/PathableAI-org/styles/pull/927) [`dfa42aa`](https://github.com/PathableAI-org/styles/commit/dfa42aa7ac5938a8c2e5ec0c94e2a9d00111800a) - The `pathable-tag` component page examples now set the brand face and text colour on the text around the tag, instead of leaving it to the browser default serif and black.

  - The headings beside the default and big tags carry `font-family-heading text-normal text-ink`: Fredoka Regular in `#00365c`.
  - The text before the tag group carries `pathable-paragraph`: Nunito in `#00365c`.
  - That paragraph also takes `pathable-paragraph` spacing: no top margin and a 1.6 line height, so when the tags wrap, their rows sit about 6px apart instead of touching.

- [#616](https://github.com/PathableAI-org/styles/pull/616) [`008098e`](https://github.com/PathableAI-org/styles/commit/008098e3e80aa9e9623a7cca80af9d55194099f9) - The compiled `styles.css`, `components.css`, `utilities.css` and
  `theme-default.css` now apply the documented PathAble USWDS settings to every
  USWDS rule they include.

- [#485](https://github.com/PathableAI-org/styles/pull/485) [`fe3d69f`](https://github.com/PathableAI-org/styles/commit/fe3d69f16058ae4123444b727c08481571ededc3) - `pathable-dark-background` now sets `color: white` on itself, so content with no
  colour of its own, such as text in a `<div>` or `<li>`, is readable on the dark
  background instead of taking the theme text colour.

- [#477](https://github.com/PathableAI-org/styles/pull/477) [`ca5b47e`](https://github.com/PathableAI-org/styles/commit/ca5b47e9b54b052c9f7087769c7ba0c8b4755a9f) - `pathable-textarea` is no longer 18px wider than its container: it now sizes
  with `box-sizing: border-box`, like `pathable-input` and like a textarea inside
  `pathable-form` from 1024px.

  - Before, its padding and border sat outside `width: 100%`, so it stuck out
    beside an input and caused horizontal scrolling at 375px.
  - A standalone textarea that did not overflow is 18px smaller in each direction:
    its 30rem maximum width and USWDS's `height: 10rem` now include its padding
    and border, so it is 480px wide and 160px tall instead of 498px and 178px.

- [#609](https://github.com/PathableAI-org/styles/pull/609) [`9023fca`](https://github.com/PathableAI-org/styles/commit/9023fcab667f37234086dd69a5d1893635f56be3) - Upgrades the bundled USWDS source to 3.14.0, which previously resolved to
  3.13.0, and pins it exactly, so the CSS tracks the version the USWDS
  documentation describes.

- [#902](https://github.com/PathableAI-org/styles/pull/902) [`f74df1b`](https://github.com/PathableAI-org/styles/commit/f74df1b2944160c3fa17b4c1283db6426bf5cf88) - The disabled state colours now return to the USWDS defaults (`bg-disabled` is
  `[#757575](https://github.com/PathableAI-org/styles/issues/757575)`, `bg-disabled-dark` is `[#454545](https://github.com/PathableAI-org/styles/issues/454545)`), so disabled controls take the USWDS
  gray text and border colours.

- [#548](https://github.com/PathableAI-org/styles/pull/548) [`e0b3bad`](https://github.com/PathableAI-org/styles/commit/e0b3bad368b05583dd7e616f78ca73f20db9f87a) - In `styles.css`, utility classes now come after the component rules, so a
  utility such as `display-none` or `tablet:display-flex` overrides a component class that sets the same
  property. Before, an element like `pathable-checkbox`, `pathable-button` or
  `pathable-label` kept its own `display`.

## 0.5.0

### Minor Changes

- c5594e3: Render components in the exact PathAble brand palette.

  - The USWDS theme color families now use the exact brand hex values instead of the nearest USWDS system colors (for example, PathAble Blue is `#00365c`, not `#162e51`). Lighter and darker shades are derived from the brand colors. Buttons, alerts, form controls, tags and other USWDS-based components change color slightly.
  - Default text in USWDS-based components is PathAble Blue instead of near-black gray.
  - `--pathable-color-link` and the default link color are now Tech Teal (`#015a76`, 7.7:1 on white). The previous value, Bright Blue Brooks (`#4899e8`), was only 3.0:1 on white and failed WCAG AA for text.
  - `--pathable-color-focus-ring` and the USWDS focus outline are now Bright Blue Brooks (`#4899e8`, previously `#4497f5` and USWDS `#2491ff`): 3.0:1 on white and 4.2:1 on PathAble Blue.
  - The `.pathable-bg-*` and `.pathable-text-*` color utilities use the exact brand and semantic values.
  - USWDS warning and error colors now match the semantic warning (`#f5a623`) and danger (`#dc3545`) tokens.
  - `pathable-button--accent-cool` keeps its Bright Blue Brooks background, now set from `--pathable-brand-bright-blue-brooks`.
  - Components that use `--pathable-color-link` as an info color (info and progress toasts, the info icon tile and the no-data empty state icon) are now Tech Teal. Info alerts stay Bright Blue Brooks.
  - `pathable-button--accent-cool` keeps on-accent text when it is a visited link.
  - `@pathableai/react`: the default theme's `link` value is now `#015a76` and `focusRing` is `#4899e8`, matching the styles package.

## 0.4.0

### Minor Changes

- 47aaa40: Add a Styles-first OptionalFormSection disclosure and React wrapper for retaining
  optional field state and submission behavior in collapsible form sections.

## 0.3.0

### Minor Changes

- d82c526: Add the shared FilterableOptionList style contract and React component for accessible controlled or uncontrolled multi-selection with client or external filtering, native form values, and documented client-boundary usage.

## 0.2.0

### Minor Changes

- 1bcae8a: Modal open presentation now uses a styles-owned portal DOM shell: wrapper → overlay → dialog (instead of a bare dialog under `document.body`).

  **Migration**

  - If you queried `document.body > .pathable-modal` or similar direct-child selectors, update queries for the new wrapper/overlay/dialog tree.
  - If you added temporary consumer overlay CSS or custom overlay wrappers to force a backdrop, remove them after upgrading — the package now owns the dimmer. Leaving ad-hoc overlays in place can cause double backdrops / stacked dimmers.

## 0.1.0

### Minor Changes

- 7c0b34a: Add responsive form rows that align direct input, select, and textarea controls when field labels, hints, and errors have uneven content.
- 80e3074: Add a dedicated FormStack layout contract that expands supported controls to the available form width, preserves explicit control constraints, and documents Form versus FormStack usage.

## 0.0.4

### Patch Changes

- a9830f4: Emit default tokens with zero selector specificity so application-owned `:root` declarations win regardless of stylesheet order. Also clarify the packaged README's React and CSS-only guidance.
- ba07c56: Correct the published Sass and USWDS setup guidance, including the source namespace, compiler load paths, and font asset copying.

## 0.0.3

### Patch Changes

- 5841748: Make Activity List status labels visible and accessible, constrain row metadata,
  and add the typed React ActivityList wrapper.
- cd6d566: Publish the semantic Heading SCSS and typed React contracts with independent document and visual levels, tokenized level-1 weight, and verified accessibility behavior.
- aad62f4: Prevent icon tiles from shrinking below their configured size in constrained flex layouts.
- 647bcbd: Harden canonical SegmentedControl selection, focus, disabled, keyboard-reference, and constrained-layout behavior.
- 5c2505a: Consolidate all `--pathable-color-*` declarations into a single `:root` block,
  split the compiled stylesheet into `components.css`, `utilities.css`, and
  `theme-default.css`, and expose `./components`, `./utilities`, and `./theme`
  subpath exports so consumers can import component styles without also importing
  the default theme tokens.
- 7eab2bd: Add the documented IconButton loading modifier with a stable, contrast-preserving icon-sized spinner and disabled-state usage guidance.
- d755135: Add consumer-configurable AppShell landmarks, skip links, and an opt-in shared
  navigation mode that keeps all destinations available across breakpoints. Keep
  mobile navigation visible while main content scrolls, and add an accessible
  active-text token while preserving existing active-color overrides.
- c119150: Add Text typographic primitive with semantic variant (body, small, caption) and tone (default, muted, danger, success) props, plus new typography and color tokens in styles.
- c119150: Add Surface primitive with variant (default, subtle, primary), elevation, and border tone props coordinating foreground, background, border, and focus treatment, plus new token-driven SCSS modifiers.
- f8cee08: Added theming documentation: token vocabulary reference, consumer guide, and acceptance criteria verification (`docs/theming/`). Updated READMEs in both packages with cross-links to the new theming docs. Added Storybook end-to-end test asserting partial-theme color resolution via `ThemeProvider`.

## 0.0.3-alpha.4

### Patch Changes

- f8cee08: Added theming documentation: token vocabulary reference, consumer guide, and acceptance criteria verification (`docs/theming/`). Updated READMEs in both packages with cross-links to the new theming docs. Added Storybook end-to-end test asserting partial-theme color resolution via `ThemeProvider`.

## 0.0.3-alpha.3

### Patch Changes

- 7eab2bd: Add the documented IconButton loading modifier with a stable, contrast-preserving icon-sized spinner and disabled-state usage guidance.

## 0.0.3-alpha.2

### Patch Changes

- cd6d566: Publish the semantic Heading SCSS and typed React contracts with independent document and visual levels, tokenized level-1 weight, and verified accessibility behavior.
- aad62f4: Prevent icon tiles from shrinking below their configured size in constrained flex layouts.

## 0.0.3-alpha.1

### Patch Changes

- 647bcbd: Harden canonical SegmentedControl selection, focus, disabled, keyboard-reference, and constrained-layout behavior.

## 0.0.3-alpha.0

### Patch Changes

- 5841748: Make Activity List status labels visible and accessible, constrain row metadata,
  and add the typed React ActivityList wrapper.

## 0.0.2

### Patch Changes

- b0b2fe0: Fix Next.js App Router consumption by using the consumer's React runtime,
  retaining automatic styles, and packaging every compiled CSS asset.

## 0.0.1

### Patch Changes

- 2df9552: Align the basic Header markup and mobile navigation styles with the patched
  USWDS runtime, including the overlay and background scroll lock.
- fix: Release workflow with changesets
