# @pathableai/react

## 0.9.0

### Minor Changes

- [#1598](https://github.com/PathableAI-org/styles/pull/1598) [`3d3136e`](https://github.com/PathableAI-org/styles/commit/3d3136e3dcd374c6e9b33254f3ab2889243b7247) - New `Banner`: the line at the top of a page that says it is an official PathAble website, with a button that shows or hides how to tell. It holds its own state (`defaultExpanded`) or yours (`expanded` and `onExpandedChange`), and imports its own styles.

- [#1565](https://github.com/PathableAI-org/styles/pull/1565) [`ac8ddc7`](https://github.com/PathableAI-org/styles/commit/ac8ddc7b3823e9c6c9ca3037b0b26091236e63ac) - `Button` can be a toggle button: pass `defaultPressed` for a button that holds its own state, or `pressed` and `onPressedChange` to hold it in your application. It renders `aria-pressed`. A `Button` without these props is unchanged.

- [#1602](https://github.com/PathableAI-org/styles/pull/1602) [`4bd10c9`](https://github.com/PathableAI-org/styles/commit/4bd10c9029314d7a98a9051404f666ecb62e4221) - Adds `CharacterCount`, a text field with a `maxLength` limit that says how many
  characters are left. It holds its own value (`defaultValue`) or takes `value`
  and `onValueChange`. Once hydrated, it lets the user type past the limit, then
  marks the field invalid and says how far over the limit the value is.

- [#1619](https://github.com/PathableAI-org/styles/pull/1619) [`75d463d`](https://github.com/PathableAI-org/styles/commit/75d463d674ba1041f2df5942c1b4bfe70cab3165) - Adds `ComboBox`, a text field that filters a list of `options` and takes one of
  them. It holds its own choice (`defaultValue`) or takes `value` and
  `onValueChange`. Once hydrated, typing filters the list, the arrow keys move
  through it while focus stays in the field, and Escape closes it.

- [#1624](https://github.com/PathableAI-org/styles/pull/1624) [`b07c82b`](https://github.com/PathableAI-org/styles/commit/b07c82b459e186a7b3339e151dd3f36006ea28b3) - Adds `DatePicker`, a text field for a date (`mm/dd/yyyy`) with a calendar to
  choose it from. It holds its own text (`defaultValue`) or takes `value` and
  `onValueChange`, and `minDate` and `maxDate` limit the dates that can be chosen.
  A date the component flags is shown in error with a message, which
  `invalidMessage` can set.

- [#1643](https://github.com/PathableAI-org/styles/pull/1643) [`1457a27`](https://github.com/PathableAI-org/styles/commit/1457a2738d4483ce634243fd6ffdc7b2c1509972) - Adds `DateRangePicker`, a start date and an end date (`mm/dd/yyyy`), each with a
  calendar, that limit each other: the end date is not before the start date. Each
  field holds its own text (`defaultStartValue`, `defaultEndValue`) or takes its
  value and change callback, and `minDate` and `maxDate` limit both.

- [#1610](https://github.com/PathableAI-org/styles/pull/1610) [`8144691`](https://github.com/PathableAI-org/styles/commit/8144691074ef39d27fd1b8b61a4dff370269b6de) - Adds the `FileInput` component, a field for choosing one or several files.

  - It previews what is selected and names it in a status region.
  - A file of a type that `accept` does not allow is removed from the field, which
    is marked invalid with a message.
  - The files are read from the input, its `onChange` event or the form; no prop
    sets them.

- [#1606](https://github.com/PathableAI-org/styles/pull/1606) [`c1d19d7`](https://github.com/PathableAI-org/styles/commit/c1d19d740b4cd5fb68c2f754972e8e2865863574) - **Breaking change**: Collapses the link groups of a `pathable-footer--big` footer
  on narrow screens by default.

  - Below `480px`, after hydration, each group heading holds a button that shows
    and hides the group's links, and the groups start collapsed.
  - Each group takes `defaultExpanded`, or `expanded` with `onExpandedChange`.

  **Migration**: to keep every group expanded, as before, add
  `collapsible={false}`:

  ```jsx
  <Footer size="big" collapsible={false} {...props} />
  ```

- [#1628](https://github.com/PathableAI-org/styles/pull/1628) [`dc39f94`](https://github.com/PathableAI-org/styles/commit/dc39f94cdb70a58396cd449b62fa60fe908c153f) - Adds `Header`, the top of a site with its logo, primary navigation, submenus,
  megamenu and search. One submenu is open at a time, and on a narrow screen the
  menu button opens the navigation as a drawer that keeps focus and makes the page
  behind it inert. It holds its own state (`defaultOpenSubmenu`,
  `defaultMenuOpen`) or takes `openSubmenu` and `menuOpen` with their change
  callbacks.

- [#1613](https://github.com/PathableAI-org/styles/pull/1613) [`ba31cd1`](https://github.com/PathableAI-org/styles/commit/ba31cd135204ad4686855c78f907308c4e27bbe9) - New `InPageNavigation`: links to the sections of a long page, beside its content, with the section being read marked. It holds its own state (`defaultCurrent`) or yours (`current` and `onCurrentChange`), and imports its own styles.

- [#1614](https://github.com/PathableAI-org/styles/pull/1614) [`69800f9`](https://github.com/PathableAI-org/styles/commit/69800f9f0f057f2add1c007f7b5540b66818ec0a) - Adds `InputMask`, a text field for a value of a fixed format, given by `mask` and
  an optional `charset`. It holds its own value (`defaultValue`) or takes `value`
  and `onValueChange`. Once hydrated, it inserts the separators as the user types,
  drops characters the format does not allow and shows the rest of the format.

- [#1611](https://github.com/PathableAI-org/styles/pull/1611) [`343f944`](https://github.com/PathableAI-org/styles/commit/343f94455f52907947378724701f9d235e600dd7) - Adds `LanguageSelector`: links to the site in other languages, as a single link
  for one other language or a `Languages` button that shows and hides a list for
  two or more. It holds its own state (`defaultExpanded`) or yours (`expanded` and
  `onExpandedChange`), and imports its own styles.

- [#1616](https://github.com/PathableAI-org/styles/pull/1616) [`9e4dc4c`](https://github.com/PathableAI-org/styles/commit/9e4dc4cba4c0156f325569e800e771fbbad97bc0) - Adds `Modal`, a button and the modal dialog it opens, which asks the reader to
  respond before going on. It holds its own state (`defaultOpen`) or takes `open`
  and `onOpenChange`, and a `forceAction` modal closes only from one of its
  buttons.

- [#1594](https://github.com/PathableAI-org/styles/pull/1594) [`43da321`](https://github.com/PathableAI-org/styles/commit/43da32119b8313d083967adf21d12c81667c9ada) - **Breaking change**: `@pathableai/react/styles.css` now loads every component's
  CSS once, in the order of the styles CSS manifest, and components no longer
  import it. A component with an internal styles implementation, such as
  `Accordion`, still imports its own internal stylesheet.

  - A component renders the same whatever order components are exported or
    imported in. Before, that order could change which rule won, such as the
    width of a text input in a form.
  - Every application now ships all component CSS, including components it does
    not use.

  **Migration**: import `@pathableai/react/styles.css` once in the application
  root. An application that already does needs no change.

- [#1603](https://github.com/PathableAI-org/styles/pull/1603) [`108fc08`](https://github.com/PathableAI-org/styles/commit/108fc08a0e9d462621374cce6c7a19dd4cfaf23f) - `Table` can sort its columns: pass `sortableColumns`, with `defaultSort` for a table that holds its own sort, or `sort` and `onSortChange` to hold it in your application. Sortable header cells hold a button after hydration, the sorted one has `aria-sort`, and a cell sorts by `data-sort-value` or its text. Sortable columns cannot be combined with the `stacked` or `stacked-header` layout. A `Table` without `sortableColumns` is unchanged.

- [#1605](https://github.com/PathableAI-org/styles/pull/1605) [`bde770d`](https://github.com/PathableAI-org/styles/commit/bde770dbebdcb1043bc3b217294cb36bc5a3f19c) - `TextInput` can have a password show and hide toggle: pass `passwordToggle` on a `type="password"` field, with `defaultPasswordShown`, or `passwordShown` and `onPasswordShownChange` to hold the state in your application. The "Show password" button appears once the page has hydrated. A `TextInput` without `passwordToggle` is unchanged.

- [#1621](https://github.com/PathableAI-org/styles/pull/1621) [`bec9f55`](https://github.com/PathableAI-org/styles/commit/bec9f55bf0b16c2ef3976713a889b9a1833b3782) - Adds `TimePicker`, a text field that filters a list of times and takes one of
  them. `minTime`, `maxTime` and `step` set the times listed. It holds its own
  choice (`defaultValue`) or takes `value` and `onValueChange`.

- [#1615](https://github.com/PathableAI-org/styles/pull/1615) [`1a6dc9a`](https://github.com/PathableAI-org/styles/commit/1a6dc9ab12d5b70df59fcd1df637b9b7a1bfdab8) - Adds `Tooltip`, a button with a short description (`content`) that opens while
  the pointer is over the button or the description, or while the button has
  focus, and closes on Escape. `position` names the preferred side: above (the
  default), below, left or right of the button. Where the browser supports CSS
  anchor positioning, a description the viewport would cut off moves to another
  side.

- [#1604](https://github.com/PathableAI-org/styles/pull/1604) [`532314f`](https://github.com/PathableAI-org/styles/commit/532314ff31eb378fe9b309c4bcbd0ef4d18bd13f) - Adds `Validation`, a text field with a checklist that shows which requirements
  its value meets. It takes each requirement as a `label` and a regular-expression
  `pattern` string, holds its own value (`defaultValue`) or takes `value` and
  `onValueChange`, and says each requirement's state in text and in a status
  region after typing pauses.

### Patch Changes

- [#1591](https://github.com/PathableAI-org/styles/pull/1591) [`6102ddd`](https://github.com/PathableAI-org/styles/commit/6102ddd356ef8b27a2be6afab23c9d2d545eb4be) - The package's `README.md` now says which component modules may hold client
  code by pointing to their declared list, instead of naming each module.

- [#1630](https://github.com/PathableAI-org/styles/pull/1630) [`6944c01`](https://github.com/PathableAI-org/styles/commit/6944c01b8bcb8795e94cdf45d806184c6ade6ab9) - The React consumer guidance now lists components in
  `agent-guidance/pathable-react/references/component-index.md`, which `SKILL.md`
  links to, instead of listing them in `SKILL.md` itself.

- [#1611](https://github.com/PathableAI-org/styles/pull/1611) [`343f944`](https://github.com/PathableAI-org/styles/commit/343f94455f52907947378724701f9d235e600dd7) - The agent guidance entry point, `agent-guidance/pathable-react/SKILL.md`, is
  worded more tightly so it stays below its 8 KiB limit as components are added.
  Its advice is unchanged.

- [#1547](https://github.com/PathableAI-org/styles/pull/1547) [`2e74e71`](https://github.com/PathableAI-org/styles/commit/2e74e71b8f5875fd76380d1b1921e26330f8fe33) - The consumer guidance for interactive components now states a pre-hydration
  guarantee: before hydration the component renders the markup of its static
  example or its initial state, and hydrating it changes none of that markup,
  except to reach a state the component page names under **Guarantees**.

- [#1660](https://github.com/PathableAI-org/styles/pull/1660) [`0db8041`](https://github.com/PathableAI-org/styles/commit/0db8041e03215f0afb2fea670becce5aa67310ac) - The README's guide to adding an official React component now links to the repository's list of the files a component owns.

- [#1654](https://github.com/PathableAI-org/styles/pull/1654) [`8dd7f0c`](https://github.com/PathableAI-org/styles/commit/8dd7f0c684d6c6a7f8141360c74ca20de42e8ac6) - The README's guide to adding an official component no longer lists which
  components render on the server without their behaviour props. It states the
  rule and points to each component's page, which names those props, and to its
  conformance target declaration, which names the client modules they load.

- [#1573](https://github.com/PathableAI-org/styles/pull/1573) [`e0115ed`](https://github.com/PathableAI-org/styles/commit/e0115eddcf94314c7ee7b12df8bd44dcc5481788) - The package's source now passes strict type checking throughout, with no change
  to rendered markup, class names or public types.
- Updated dependencies [[`3d3136e`](https://github.com/PathableAI-org/styles/commit/3d3136e3dcd374c6e9b33254f3ab2889243b7247), [`ac8ddc7`](https://github.com/PathableAI-org/styles/commit/ac8ddc7b3823e9c6c9ca3037b0b26091236e63ac), [`4bd10c9`](https://github.com/PathableAI-org/styles/commit/4bd10c9029314d7a98a9051404f666ecb62e4221), [`cd5ae85`](https://github.com/PathableAI-org/styles/commit/cd5ae8551e025eb6230a7c83ba9f6aad949e44b3), [`75d463d`](https://github.com/PathableAI-org/styles/commit/75d463d674ba1041f2df5942c1b4bfe70cab3165), [`1cae939`](https://github.com/PathableAI-org/styles/commit/1cae93945d60da9b6f664bd959dab7a90bdb745e), [`b07c82b`](https://github.com/PathableAI-org/styles/commit/b07c82b459e186a7b3339e151dd3f36006ea28b3), [`4e46d98`](https://github.com/PathableAI-org/styles/commit/4e46d98009cc773e3bf582a3524be7da83acbdf2), [`1457a27`](https://github.com/PathableAI-org/styles/commit/1457a2738d4483ce634243fd6ffdc7b2c1509972), [`8144691`](https://github.com/PathableAI-org/styles/commit/8144691074ef39d27fd1b8b61a4dff370269b6de), [`c1d19d7`](https://github.com/PathableAI-org/styles/commit/c1d19d740b4cd5fb68c2f754972e8e2865863574), [`c1d19d7`](https://github.com/PathableAI-org/styles/commit/c1d19d740b4cd5fb68c2f754972e8e2865863574), [`c806f51`](https://github.com/PathableAI-org/styles/commit/c806f51a1a6772b975876f0c82f4e80675e80b40), [`dc39f94`](https://github.com/PathableAI-org/styles/commit/dc39f94cdb70a58396cd449b62fa60fe908c153f), [`ba31cd1`](https://github.com/PathableAI-org/styles/commit/ba31cd135204ad4686855c78f907308c4e27bbe9), [`69800f9`](https://github.com/PathableAI-org/styles/commit/69800f9f0f057f2add1c007f7b5540b66818ec0a), [`343f944`](https://github.com/PathableAI-org/styles/commit/343f94455f52907947378724701f9d235e600dd7), [`297102d`](https://github.com/PathableAI-org/styles/commit/297102dddf7f2bf387696bba0ccfec2cfcd3f3f7), [`43da321`](https://github.com/PathableAI-org/styles/commit/43da32119b8313d083967adf21d12c81667c9ada), [`108fc08`](https://github.com/PathableAI-org/styles/commit/108fc08a0e9d462621374cce6c7a19dd4cfaf23f), [`bde770d`](https://github.com/PathableAI-org/styles/commit/bde770dbebdcb1043bc3b217294cb36bc5a3f19c), [`bec9f55`](https://github.com/PathableAI-org/styles/commit/bec9f55bf0b16c2ef3976713a889b9a1833b3782), [`1a6dc9a`](https://github.com/PathableAI-org/styles/commit/1a6dc9ab12d5b70df59fcd1df637b9b7a1bfdab8), [`532314f`](https://github.com/PathableAI-org/styles/commit/532314ff31eb378fe9b309c4bcbd0ef4d18bd13f)]:
  - @pathableai/styles@0.9.0

## 0.8.0

### Minor Changes

- [#1463](https://github.com/PathableAI-org/styles/pull/1463) [`b622939`](https://github.com/PathableAI-org/styles/commit/b622939381f54a1f037c2c79a836fbff0daeb66b) - Adds the `Accordion` and `AccordionItem` exports, a list of sections whose
  headings show and hide their panels.

  - The accordion holds its own state with `defaultExpanded`, or you hold it with
    `expanded` and `onExpandedChange`. `multiple` lets several sections stay
    open.
  - The installed guidance now describes the accordion.
  - `@pathableai/styles` is now an exact dependency, so the accordion's styles
    match the installed version.

### Patch Changes

- [#1534](https://github.com/PathableAI-org/styles/pull/1534) [`d5dd0da`](https://github.com/PathableAI-org/styles/commit/d5dd0dac8f722ce1a91708f02601942cf99f9e83) - The accordion's page in `agent-guidance/` now lists, in its Behaviour section,
  that closing a section of a `multiple` accordion leaves the other expanded
  sections open.

- [#1482](https://github.com/PathableAI-org/styles/pull/1482) [`4bb0f70`](https://github.com/PathableAI-org/styles/commit/4bb0f7069632ab400974faea888ba27bfa68f929) - The JSX examples on the component pages in `agent-guidance/` now start their
  element with `<`, instead of with a stray `;` before it, so they paste cleanly
  into a component.

- [#1457](https://github.com/PathableAI-org/styles/pull/1457) [`7ff182c`](https://github.com/PathableAI-org/styles/commit/7ff182c064bcab6c3df1a68289d91ea50a482ed4) - The component pages in the installed guidance now say `kind: component` where they said `kind: static`. The pages' content and the components are unchanged.

- [#1460](https://github.com/PathableAI-org/styles/pull/1460) [`6457c67`](https://github.com/PathableAI-org/styles/commit/6457c6763181ddb68f2992e0faa44c8010719a6e) - The README's development notes describe a further export as any further public
  export that renders part of a component's examples, such as `AccordionItem`
  beside `Accordion`, and say that a component whose styles implementation is
  internal declares no classes for it.

- [#1444](https://github.com/PathableAI-org/styles/pull/1444) [`97ad0fa`](https://github.com/PathableAI-org/styles/commit/97ad0fabea9e462732f185a7af75ebb09e072b1c) - The README's development notes say that classes belonging to an internal
  implementation are not public API, and point to the component page, which
  says whether a component's React implementation is public or internal.

- [#1533](https://github.com/PathableAI-org/styles/pull/1533) [`b16179b`](https://github.com/PathableAI-org/styles/commit/b16179b04180cefff49fe2f47944760af1e800d0) - The README's development notes describe the `Mutation testing` pull request
  check, which requires each added or changed unit test to kill at least one
  mutant, and how to run it for one unit.
- Updated dependencies [[`ca22cd3`](https://github.com/PathableAI-org/styles/commit/ca22cd3b014dec31881e66f8bb387063c87aa341), [`7ff182c`](https://github.com/PathableAI-org/styles/commit/7ff182c064bcab6c3df1a68289d91ea50a482ed4), [`b622939`](https://github.com/PathableAI-org/styles/commit/b622939381f54a1f037c2c79a836fbff0daeb66b)]:
  - @pathableai/styles@0.8.1

## 0.7.0

### Minor Changes

- [#1213](https://github.com/PathableAI-org/styles/pull/1213) [`b920ad1`](https://github.com/PathableAI-org/styles/commit/b920ad1538c35595d4731b6d49c9ad0675be0351) - **Breaking change**: Breadcrumb `overflow="truncate"` no longer keeps the trail
  on one line. From 480px the trail wraps onto further lines like the default
  trail, instead of cutting its text off with an ellipsis. The generated guidance
  and TSDoc say so.

  **Migration**: no code change is needed; a truncated trail now takes as many
  lines as its labels need. Where a layout depends on a one-line trail, such as a
  fixed-height header, give the header room to grow or shorten the labels. The
  `overflow="truncate"` prop can be removed.

### Patch Changes

- [#1220](https://github.com/PathableAI-org/styles/pull/1220) [`feed2ca`](https://github.com/PathableAI-org/styles/commit/feed2ca07c01b7335caa9c89bd2cf7fe5c29739d) - `Alert` now imports the paragraph stylesheet, so
  `textClassName="pathable-paragraph"` is styled without a separate import. The
  emergency example uses it to make the message a paragraph, which takes the
  alert's text colour and the paragraph's line length of about 68 characters.

- [#1238](https://github.com/PathableAI-org/styles/pull/1238) [`f902c47`](https://github.com/PathableAI-org/styles/commit/f902c47822c332892f4c1870572a3c397012a675) - The generated React guidance for `Button` shows its styles and disabled
  examples inside a `ButtonGroup`, so stacked buttons and wrapped rows leave
  room for each focus ring.

- [#1152](https://github.com/PathableAI-org/styles/pull/1152) [`68aa71a`](https://github.com/PathableAI-org/styles/commit/68aa71a6e1c66358fb0f1a25748eec3cde68636e) - The generated React guidance for `ButtonGroup` gains a segmented example with
  Board as the current view, and its composition notes describe the column a
  segmented group becomes below a viewport width of 20em: on a screen narrower
  than 320 px, or a narrow screen with enlarged text.

- [#1114](https://github.com/PathableAI-org/styles/pull/1114) [`788bb31`](https://github.com/PathableAI-org/styles/commit/788bb3183cbeac663e409cc530bb783709cf258b) - The Button guidance now says a button has no right margin below a viewport
  width of 30em: a full-width button fills its row, and two buttons a width class
  puts side by side touch, so lay several buttons out in a `ButtonGroup`. From
  30em a button keeps its 0.5rem right margin.

- [#1297](https://github.com/PathableAI-org/styles/pull/1297) [`81aa08c`](https://github.com/PathableAI-org/styles/commit/81aa08c87e3ad9543476011a79e9a969e26a06be) - `Card` now imports the dark background stylesheet, so a card group inside a
  `pathable-dark-background` container is styled without a separate import.
  Paragraphs and spans in the card that have no `pathable-` class keep the
  card's colour there.

- [#1082](https://github.com/PathableAI-org/styles/pull/1082) [`df7d396`](https://github.com/PathableAI-org/styles/commit/df7d39605b9ececab89aefbdc012cf98da965a33) - The checkbox guidance's disabled example now also shows a disabled
  indeterminate `Checkbox`.

- [#1131](https://github.com/PathableAI-org/styles/pull/1131) [`7e8870d`](https://github.com/PathableAI-org/styles/commit/7e8870d75dd4eb6782ef2266f5bb6f14c177bb88) - The big footer React example now shows a short paragraph above the sign-up
  form, and the `signUp.form` description says it takes any content composed
  below the heading. `Footer` now imports the paragraph stylesheet, so a
  `pathable-paragraph` in the sign-up area is styled without a separate import.

- [#1241](https://github.com/PathableAI-org/styles/pull/1241) [`82cc00e`](https://github.com/PathableAI-org/styles/commit/82cc00e78dc3bf61186fd137e3651506aab6b039) - The generated guidance for `Form` gains a plain referral date field in its error
  example, and both date fields use `width="sm"`.

- [#1252](https://github.com/PathableAI-org/styles/pull/1252) [`de558c7`](https://github.com/PathableAI-org/styles/commit/de558c73ed78770152be1ad6429ecf5ac45eb615) - The generated guidance for `TextInput` with a prefix or suffix changes its error
  example, which has no value and the message "Enter an hourly wage, such as
  18.50.", and its suffix example, which shows a value.

- [#1228](https://github.com/PathableAI-org/styles/pull/1228) [`b904753`](https://github.com/PathableAI-org/styles/commit/b904753d32fd92c160c49c7ffb806551b4525632) - The generated `Link` guidance now says a link on a dark background, visited or
  not, takes the reverse link colour, #eef0f4.

- [#1254](https://github.com/PathableAI-org/styles/pull/1254) [`b56ee5e`](https://github.com/PathableAI-org/styles/commit/b56ee5e14752cd41b925b4158060dc54d59c78ae) - The generated guidance for `MemorableDate` gains an example of an error where
  only the month is wrong, using `month="text"` and `errorParts={['month']}`.

- [#1145](https://github.com/PathableAI-org/styles/pull/1145) [`f7e0843`](https://github.com/PathableAI-org/styles/commit/f7e08439b89600770ea5e14ac557916681078526) - The with-table Prose example in the generated React guidance now uses `Table`
  with `scrollable`.

- [#1343](https://github.com/PathableAI-org/styles/pull/1343) [`d5f381d`](https://github.com/PathableAI-org/styles/commit/d5f381d9144d71944f476bdfd92024cd8dcd5614) - The README's component inventory names each component page at its new source
  location in the repository, `components/pages/<slug>.md`.

- [#1129](https://github.com/PathableAI-org/styles/pull/1129) [`b92aaac`](https://github.com/PathableAI-org/styles/commit/b92aaac24991b001c75ca18042294d1e83bb901e) - Removes the explanation of `status: unmet` and `status: unverified` guarantees from the `pathable-react` agent skill's `SKILL.md`. No component page marks a guarantee with a status.

- [#1257](https://github.com/PathableAI-org/styles/pull/1257) [`51b3036`](https://github.com/PathableAI-org/styles/commit/51b3036bb98c2e0203524e4660466f182c284bcb) - The generated guidance for `Search` states that the search field keeps a 1 px
  border on all four sides, with square right corners, beside the submit
  button's square left corners, matching the `pathable-search` styles.

- [#1260](https://github.com/PathableAI-org/styles/pull/1260) [`c8a3633`](https://github.com/PathableAI-org/styles/commit/c8a3633b97212c57819f2e5c2d275f8dc3c0c3b0) - The generated guidance for `Select` gains an example with
  `aria-disabled="true"`, which stays in the tab order, and its error example
  now asks the same learning pathway question as the default example. Its The
  consumer owns says that `aria-disabled` does not stop the value changing, so
  the application must.

- [#1265](https://github.com/PathableAI-org/styles/pull/1265) [`0201df7`](https://github.com/PathableAI-org/styles/commit/0201df7dccce4ee49b395021d00a4318c58fd31a) - The `SideNavigation` focus ring guarantee now names the PathAble ink colour,
  and the generated guidance for it gains its Accessibility section, and
  its consumer-owned list says that the claims hold on the white page surface the
  examples use and that the contrast of any other surrounding surface is the
  application's to check.

- [#1259](https://github.com/PathableAI-org/styles/pull/1259) [`f95280f`](https://github.com/PathableAI-org/styles/commit/f95280f2560daf005af436ccf8c1d44304fd282b) - `SiteAlert` now imports the paragraph stylesheet, so
  `textClassName="pathable-paragraph"` is styled without a separate import. The
  emergency example uses it to make the message a paragraph, which takes the site
  alert's text colour and the paragraph's line length of about 68 characters. The
  installed `SiteAlert` guidance gains an Accessibility section, and its The
  consumer owns now names anything else put in the message, the surface around
  the banner, and wording that carries the urgency, since colour or the icon
  alone never does.

- [#1264](https://github.com/PathableAI-org/styles/pull/1264) [`418d115`](https://github.com/PathableAI-org/styles/commit/418d11553a74b6fc45e0be1299d40a29e0c9ff2f) - The generated guidance for `StepIndicator` gains six examples that show the
  second step upcoming, current and complete with each `counters` and `align`
  option.

- [#1135](https://github.com/PathableAI-org/styles/pull/1135) [`5e16524`](https://github.com/PathableAI-org/styles/commit/5e165248e31948bb0bbcd71e75c8fdfd3b0bee74) - The default, borderless, compact, striped and sticky-header Table examples in
  the generated React guidance now set `scrollable`.

- [#1267](https://github.com/PathableAI-org/styles/pull/1267) [`029591c`](https://github.com/PathableAI-org/styles/commit/029591cf7dddf3cb60207ffad285f5004a026c8e) - The generated guidance for `TextInput` gains an example with
  `aria-disabled="true"`, which stays in the tab order. Its The consumer owns
  says that `aria-disabled` does not stop the value changing, so the application
  must, and that the application explains in nearby visible text why a field is
  disabled, since the disabled state is shown by colour alone.
- Updated dependencies [[`feed2ca`](https://github.com/PathableAI-org/styles/commit/feed2ca07c01b7335caa9c89bd2cf7fe5c29739d), [`6605e22`](https://github.com/PathableAI-org/styles/commit/6605e22d18a91565b48bd24cfddde564cf2dac79), [`39c6bfe`](https://github.com/PathableAI-org/styles/commit/39c6bfe68dbcb444ee28345fbabc7a0c82dfc2f5), [`b920ad1`](https://github.com/PathableAI-org/styles/commit/b920ad1538c35595d4731b6d49c9ad0675be0351), [`b920ad1`](https://github.com/PathableAI-org/styles/commit/b920ad1538c35595d4731b6d49c9ad0675be0351), [`f7ee7a5`](https://github.com/PathableAI-org/styles/commit/f7ee7a534bbeade2999e05f0f5bbd83e52597544), [`b920ad1`](https://github.com/PathableAI-org/styles/commit/b920ad1538c35595d4731b6d49c9ad0675be0351), [`f902c47`](https://github.com/PathableAI-org/styles/commit/f902c47822c332892f4c1870572a3c397012a675), [`68aa71a`](https://github.com/PathableAI-org/styles/commit/68aa71a6e1c66358fb0f1a25748eec3cde68636e), [`788bb31`](https://github.com/PathableAI-org/styles/commit/788bb3183cbeac663e409cc530bb783709cf258b), [`e1d445b`](https://github.com/PathableAI-org/styles/commit/e1d445bdaca807de62b07ed6ad012211584a76d5), [`029b4fd`](https://github.com/PathableAI-org/styles/commit/029b4fd7758ede432ccde05846af8cde866faab1), [`81aa08c`](https://github.com/PathableAI-org/styles/commit/81aa08c87e3ad9543476011a79e9a969e26a06be), [`df7d396`](https://github.com/PathableAI-org/styles/commit/df7d39605b9ececab89aefbdc012cf98da965a33), [`df7d396`](https://github.com/PathableAI-org/styles/commit/df7d39605b9ececab89aefbdc012cf98da965a33), [`e6de9ff`](https://github.com/PathableAI-org/styles/commit/e6de9ff0bde8749bee32921143ec4f7ce6c1c6dc), [`73ec4a6`](https://github.com/PathableAI-org/styles/commit/73ec4a667c0705b16828864ffce044677234f114), [`7ac59c7`](https://github.com/PathableAI-org/styles/commit/7ac59c7dc99c5653e04468181cb8a65d2b6d9117), [`ea8eb35`](https://github.com/PathableAI-org/styles/commit/ea8eb35db1b9a41df6a517c6244f5caf333186af), [`7e8870d`](https://github.com/PathableAI-org/styles/commit/7e8870d75dd4eb6782ef2266f5bb6f14c177bb88), [`82cc00e`](https://github.com/PathableAI-org/styles/commit/82cc00e78dc3bf61186fd137e3651506aab6b039), [`e3f2c12`](https://github.com/PathableAI-org/styles/commit/e3f2c12ea469dcc181341d9aab3f0952967c63da), [`14c9326`](https://github.com/PathableAI-org/styles/commit/14c9326d57c0f86912d939180a9124248207288d), [`de558c7`](https://github.com/PathableAI-org/styles/commit/de558c73ed78770152be1ad6429ecf5ac45eb615), [`b904753`](https://github.com/PathableAI-org/styles/commit/b904753d32fd92c160c49c7ffb806551b4525632), [`67ac3b6`](https://github.com/PathableAI-org/styles/commit/67ac3b671ffb7bec3f121282c8f94b8f43122ac9), [`e91c475`](https://github.com/PathableAI-org/styles/commit/e91c4754ada9cead0b517f48548ff1175e0eeda6), [`b904753`](https://github.com/PathableAI-org/styles/commit/b904753d32fd92c160c49c7ffb806551b4525632), [`e41a414`](https://github.com/PathableAI-org/styles/commit/e41a4147418c19fc3a88cfab4e6a2e60ff596b66), [`b56ee5e`](https://github.com/PathableAI-org/styles/commit/b56ee5e14752cd41b925b4158060dc54d59c78ae), [`3ec1398`](https://github.com/PathableAI-org/styles/commit/3ec13989c279e2a95a632f7cecb5ba3ca0ea9cd3), [`4c6a1df`](https://github.com/PathableAI-org/styles/commit/4c6a1df7d5d4e026f717a7653a7c280619319f10), [`4c6a1df`](https://github.com/PathableAI-org/styles/commit/4c6a1df7d5d4e026f717a7653a7c280619319f10), [`f7e0843`](https://github.com/PathableAI-org/styles/commit/f7e08439b89600770ea5e14ac557916681078526), [`5cb576c`](https://github.com/PathableAI-org/styles/commit/5cb576c28aff78ac1f4c243ec111f6aae79441b1), [`2d5e281`](https://github.com/PathableAI-org/styles/commit/2d5e2818eae595eeb01bcc76c7ea4ae3b8af7dc6), [`72a5734`](https://github.com/PathableAI-org/styles/commit/72a57346312015f023686b4fcbd4873316a81b38), [`7801f77`](https://github.com/PathableAI-org/styles/commit/7801f77d52f45b0fecee03f6ce3570804f792244), [`6a14b89`](https://github.com/PathableAI-org/styles/commit/6a14b89a795e62febec3683f8eeabea7f30a5ad8), [`b92aaac`](https://github.com/PathableAI-org/styles/commit/b92aaac24991b001c75ca18042294d1e83bb901e), [`51b3036`](https://github.com/PathableAI-org/styles/commit/51b3036bb98c2e0203524e4660466f182c284bcb), [`6538e5c`](https://github.com/PathableAI-org/styles/commit/6538e5c35cdb753eb8e7607bbd9a4b4bfcad7a9c), [`78f7c82`](https://github.com/PathableAI-org/styles/commit/78f7c827ba2f23fb5c92cd14b7e749ebc9baf1ba), [`c8a3633`](https://github.com/PathableAI-org/styles/commit/c8a3633b97212c57819f2e5c2d275f8dc3c0c3b0), [`3ac91e5`](https://github.com/PathableAI-org/styles/commit/3ac91e5958eac4540422180d8c5c454784e0c103), [`0201df7`](https://github.com/PathableAI-org/styles/commit/0201df7dccce4ee49b395021d00a4318c58fd31a), [`f95280f`](https://github.com/PathableAI-org/styles/commit/f95280f2560daf005af436ccf8c1d44304fd282b), [`603fa9d`](https://github.com/PathableAI-org/styles/commit/603fa9d326e84a4a5b7ddd5e017292adca6d6ebd), [`418d115`](https://github.com/PathableAI-org/styles/commit/418d11553a74b6fc45e0be1299d40a29e0c9ff2f), [`41c0cb2`](https://github.com/PathableAI-org/styles/commit/41c0cb2a50c92363d81ebd96141747f6e95d5f8e), [`5e16524`](https://github.com/PathableAI-org/styles/commit/5e165248e31948bb0bbcd71e75c8fdfd3b0bee74), [`5e16524`](https://github.com/PathableAI-org/styles/commit/5e165248e31948bb0bbcd71e75c8fdfd3b0bee74), [`5e16524`](https://github.com/PathableAI-org/styles/commit/5e165248e31948bb0bbcd71e75c8fdfd3b0bee74), [`130d741`](https://github.com/PathableAI-org/styles/commit/130d741a9e606467969c5d6e805b189c13d02abf), [`029591c`](https://github.com/PathableAI-org/styles/commit/029591cf7dddf3cb60207ffad285f5004a026c8e)]:
  - @pathableai/styles@0.8.0

## 0.6.1

### Patch Changes

- [#1071](https://github.com/PathableAI-org/styles/pull/1071) [`c0eca90`](https://github.com/PathableAI-org/styles/commit/c0eca90dc45162ab8604acf56bda8a42b7a5e8be) - `IconList`, `ProcessList` and `StepIndicator` now refuse
  `dangerouslySetInnerHTML` in their types and ignore it at runtime, instead of
  accepting it and throwing when they render.

## 0.6.0

### Minor Changes

- [#1068](https://github.com/PathableAI-org/styles/pull/1068) [`8dc8d84`](https://github.com/PathableAI-org/styles/commit/8dc8d841b96bd6192bef62ea9c63effbe438b361) - **Breaking change**: Replaces the legacy components and the theming API with
  the official component catalog, drops React 18, and stops loading CSS from the
  `@pathableai/react` entry point.

  - **React 19 only.** The `react` and `react-dom` peer dependencies now accept
    `^19.0.0`.
  - **Root stylesheet.** Importing `@pathableai/react` no longer loads the theme
    tokens, fonts, component CSS or utility CSS. The new
    `@pathableai/react/styles.css` loads the base CSS (tokens and font faces) and
    the utility CSS of the `@pathableai/styles` copy that `@pathableai/react`
    resolves, and each component imports its own component CSS. The package
    declares only `styles.css` as having side effects, so bundlers drop the
    modules and CSS of components you do not use. `@pathableai/react/package.json`
    is now exported.
  - **Styles dependency.** `@pathableai/react` now depends on a caret range of
    `@pathableai/styles`, such as `^0.7.0`, instead of one exact version, so patch
    releases of `@pathableai/styles` install without a new `@pathableai/react`
    release.
  - **Official components.** The package exports `Alert`, `Breadcrumb`,
    `Button`, `ButtonGroup`, `Card`, `CardGroup`, `Checkbox`, `CheckboxGroup`,
    `Collection`, `Footer`, `Form`, `Icon`, `IconList`, `Link`, `List`,
    `MemorableDate`, `Pagination`, `ProcessList`, `Prose`, `Radio`, `RadioGroup`,
    `RangeSlider`, `Search`, `Select`, `SideNavigation`, `SiteAlert`,
    `StepIndicator`, `SummaryBox`, `Table`, `Tag` and `TextInput`. Each renders
    the markup of its `@pathableai/styles` component page, renders as a server
    component without client JavaScript and imports its own CSS. Its generated
    guidance page lists its props.
  - **Removed components.** `Accordion`, `ActivityList`, `AppShell`,
    `AppShellNavItem`, `Banner`, `CardGrid`, `Cluster`, `ComboBox`, `Container`,
    `DashboardHeader`, `DatePicker`, `DateRangePicker`, `EmptyState`,
    `ErrorMessage`, `Fieldset`, `FilterableOptionList`, `FormGroup`, `FormStack`,
    `Header`, `Heading`, `Hint`, `IconButton`, `IconTile`, `Inline`, `Input`,
    `Label`, `Loading`, `MediaBlock`, `Modal`, `OptionalFormSection`, `Page`,
    `PageError`, `Range`, `SegmentedControl`, `Sidenav`, `SidebarLayout`,
    `Skeleton`, `Skipnav`, `SplitLayout`, `Stack`, `Surface`, `Text`,
    `Textarea`, `Toast` and `ToastRegion` are no longer exported, with their
    types.
  - **Removed types.** The entry point exports components only, no types. The
    prop and item types of the components that keep their names, such as
    `BreadcrumbProps`, `BreadcrumbItem`, `CheckboxProps`, `FormProps`,
    `IconProps`, `PaginationItem`, `PaginationProps`, `ProcessItem`,
    `RadioProps`, `SearchProps`, `SelectProps` and `Step`, are no longer
    exported.
  - **Removed theming.** `createTheme`, `defaultTheme`, `ThemeProvider` and
    `themeColorToken` are no longer exported, nor are the `ThemeConfig`,
    `ThemeColors`, `DeepPartial`, `ThemeProviderProps`, `ColorScheme`,
    `TextTone`, `SurfaceTone`, `BorderTone` and `SurfaceElevation` types.
    Components render with the `@pathableai/styles` default theme.
  - **Agent guidance.** `agent-guidance/pathable-react/SKILL.md` is now generated
    at build time. It states the root stylesheet import, the supported React
    versions, the Server Component boundary and the accessibility boundary,
    shows how to resolve the `@pathableai/styles` guidance from
    `@pathableai/react`, and links one page per component in
    `references/components/` and the `className` page,
    `references/class-name.md`. Each component page shows the React example for
    every state, a Props table, the React prop for each variant value and the
    React guarantees, and points to its page in `@pathableai/styles`. The
    `className` page indexes every `pathable-*` class and the components that
    render it. `references/server-and-client.md` and
    `references/styling-and-theming.md` are removed, and theming guidance is no
    longer shipped.

  **Migration**:

  - Upgrade `react` and `react-dom` to React 19 before installing this release.
  - Import `@pathableai/react/styles.css` once in your application root, and
    remove any `import '@pathableai/react'` that was there only to load CSS. Do
    not add your own `@pathableai/styles` dependency; the root stylesheet always
    matches the installed components.
  - Remove `ThemeProvider` and the theme objects built with `createTheme` or
    `defaultTheme`; there is no replacement. Replace the tone and elevation types
    with your own types.
  - Replace each removed component with the official component of the same
    purpose, or with the matching `@pathableai/styles` markup. There is no
    replacement for every removed component. The closest are:
    - `Input` and `Textarea`: `TextInput`, with `multiline` for a text area.
    - `Range`: `RangeSlider`.
    - `Sidenav`: `SideNavigation`.
    - `FormGroup`, `Label`, `Hint`, `ErrorMessage` and `Fieldset` around a
      control: the `label` (or `legend`) and `hint` props of `TextInput`,
      `Select`, `RangeSlider` and `MemorableDate`, or `CheckboxGroup` and
      `RadioGroup` around choices. An error message goes in `error` with
      `state="error"` on a single-line `TextInput`, `Select` or `MemorableDate`;
      a multiline `TextInput` and `RangeSlider` have no error state.
  - Replace imported prop and item types with `ComponentProps<typeof Select>`
    (and so on) from `react`.
  - Official components that keep a legacy name have a new API. Read each one's
    generated guidance page; the changes most likely to affect existing code are:
    - `Alert`: add `role="alert"` or `role="status"` yourself, since there is no
      default role; pass `children` as text and inline content, since it is
      wrapped in a `<p>`; replace `slim` with `size="slim"`; give a `heading` a
      `headingLevel`; and pass `status="info"` for the info look, since it is no
      longer added for you.
    - `Breadcrumb`: replace `items` with `links`, a list of `{ href, label }`
      from the top of the site, and pass the current page's text as `current`.
    - `Button`: pass `type` yourself, since `type="button"` is no longer set and
      a button with no type inside a form submits it. Replace the `primary`,
      `save`, `continue`, `review`, `destructive` and `low-emphasis` variants
      with the default or another listed variant, `inverse` with
      `variant="outline" surface="inverse"`, and `width` and `maxWidth` with
      width utility classes through `className`.
    - `ButtonGroup`: it renders a `<ul>` that wraps each child in an `<li>`,
      not a `<div>`, and takes `<ul>` attributes.
    - `Card`: it renders an `<li>`; put cards in a `CardGroup`, which renders the
      `<ul role="list">` and needs `aria-label` or `aria-labelledby`.
    - `Checkbox` and `Radio`: pass the label as `label` instead of `children`.
      The root is a `<div>`, the label follows the input instead of wrapping it,
      and `className` goes to the visually hidden input, so wrap the choice in
      your own element for spacing or layout.
    - `Icon`: pass the `name` of a symbol in the PathAble sprite, and `sprite`
      for another sprite file, instead of drawing the SVG as `children`; pass
      `label` for an icon that carries meaning on its own.
    - `Link`: replace `presentation="external"` with `destination="external"`.
    - `List`: replace `presentation` and `items` with `as` and `marker`, and
      write the `<li>` items as `children`.
    - `Pagination`: pass `currentPage`, `totalPages` and `pageHref` instead of a
      list of items.
    - `Search`: rename `buttonLabel` to `submitText`, which takes a string, move
      `inputProps.id` to `inputId` and `inputProps.name` to the required `name`,
      and write the `<section aria-label>` that names the landmark around
      `Search` yourself. The default size now shows the submit text from 480px;
      pass `size="small"` to keep an icon-only button.
    - `ProcessList`: rename each item's `body` to `description`, drop its `id`,
      and pass the required `headingLevel`.
    - `Select`: pass the label, hint and error through `label`, `hint` and
      `error` instead of composing them in a `FormGroup`, and remove `width` and
      `maxWidth`.
    - `SiteAlert`: it renders a `<section>` with no default role, so pass
      `role="status"` or `role="alert"` yourself; replace `slim` with
      `size="slim"` and `status="default"` with no `status`; give a `heading` a
      `headingLevel`; and pass `children` as text and inline content, or several
      messages as `list`.
    - `StepIndicator`: pass `steps`, `currentStep`, `headingLevel` and
      `statusText`; the component derives each segment's state and the heading.
    - `SummaryBox`: pass `heading` and the required `headingLevel`; the
      component names the `<section>` from the heading, and `aria-labelledby` is
      not accepted.
    - `Table`: replace `presentation="borderless"`, `"compact"` and `"striped"`
      with `border="borderless"`, `density="compact"` and `rows="striped"`.
  - Links to `references/server-and-client.md` and
    `references/styling-and-theming.md` no longer resolve. The Server Component
    guidance is now in `SKILL.md`.

### Patch Changes

- Updated dependencies [[`5918814`](https://github.com/PathableAI-org/styles/commit/5918814ead5a128d1fe0f56e795305e1623becbe), [`3579cad`](https://github.com/PathableAI-org/styles/commit/3579cad117e65a775c527f4fe1a1654084771731), [`7e4d056`](https://github.com/PathableAI-org/styles/commit/7e4d056ccb4e9477a963f39356cc5fae5310b9bb), [`dfa926b`](https://github.com/PathableAI-org/styles/commit/dfa926bc56fd3cdb275e765e501082a8c030830d), [`a5b2979`](https://github.com/PathableAI-org/styles/commit/a5b29795963beaac96f616011030320de6e9725b), [`3e5328e`](https://github.com/PathableAI-org/styles/commit/3e5328e34dd7e0276934b4b124fc371729266b26), [`71d3dd1`](https://github.com/PathableAI-org/styles/commit/71d3dd1a251ac7e763247ca54e7002d2b009e734)]:
  - @pathableai/styles@0.7.0

## 0.5.1

### Patch Changes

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

- Updated dependencies [c5594e3]
  - @pathableai/styles@0.5.0

## 0.5.0

### Minor Changes

- 47aaa40: Add a Styles-first OptionalFormSection disclosure and React wrapper for retaining
  optional field state and submission behavior in collapsible form sections.

### Patch Changes

- Updated dependencies [47aaa40]
  - @pathableai/styles@0.4.0

## 0.4.0

### Minor Changes

- d82c526: Add the shared FilterableOptionList style contract and React component for accessible controlled or uncontrolled multi-selection with client or external filtering, native form values, and documented client-boundary usage.

### Patch Changes

- Updated dependencies [d82c526]
  - @pathableai/styles@0.3.0

## 0.3.0

### Minor Changes

- 1bcae8a: Modal open presentation now uses a styles-owned portal DOM shell: wrapper → overlay → dialog (instead of a bare dialog under `document.body`).

  **Migration**

  - If you queried `document.body > .pathable-modal` or similar direct-child selectors, update queries for the new wrapper/overlay/dialog tree.
  - If you added temporary consumer overlay CSS or custom overlay wrappers to force a backdrop, remove them after upgrading — the package now owns the dimmer. Leaving ad-hoc overlays in place can cause double backdrops / stacked dimmers.

### Patch Changes

- Updated dependencies [1bcae8a]
  - @pathableai/styles@0.2.0

## 0.2.0

### Minor Changes

- 4c8c1f2: Add accessible-by-default FormGroup composition that generates stable field IDs and associates supported labels, hints, and errors while preserving explicit consumer ARIA attributes.

## 0.1.0

### Minor Changes

- 80e3074: Add a dedicated FormStack layout contract that expands supported controls to the available form width, preserves explicit control constraints, and documents Form versus FormStack usage.

### Patch Changes

- Updated dependencies [7c0b34a]
- Updated dependencies [80e3074]
  - @pathableai/styles@0.1.0

## 0.0.5

### Patch Changes

- a9830f4: Load the default theme token layer automatically so React components have complete fallback styling without a separate `@pathableai/styles` import. The defaults use zero selector specificity so application-owned `:root` tokens and scoped `ThemeProvider` values override them regardless of stylesheet order.

  When upgrading `@pathableai/react` from `0.0.4`, remove stylesheet imports added to restore that version's omitted defaults. Use `ThemeProvider` for scoped runtime overrides or application-owned `:root` declarations for global overrides.

- Updated dependencies [a9830f4]
- Updated dependencies [ba07c56]
  - @pathableai/styles@0.0.4

## 0.0.4

### Patch Changes

- 5841748: Make Activity List status labels visible and accessible, constrain row metadata,
  and add the typed React ActivityList wrapper.
- e0eeb31: Harden React SegmentedControl controlled selection, disabled, keyboard, and static one-option behavior.
- cd6d566: Publish the semantic Heading SCSS and typed React contracts with independent document and visual levels, tokenized level-1 weight, and verified accessibility behavior.
- c119150: Add shared semantic color and tone vocabulary (TextTone, SurfaceTone, BorderTone) with pure class resolvers, and migrate Text to consume the shared types.
- c119150: Add sizing and external-spacing props (width, maxWidth, margin) to Card, backed by semantic utility classes with no extra wrapper elements.
- 0e9d4d0: Add `defaultTheme` export and `createTheme` factory for typed theming.

  - `defaultTheme`: a complete ThemeConfig constant with the 25 default semantic color token values matching the CSS custom properties.
  - `createTheme(input)`: accepts a partial ThemeConfig, deep-merges with defaultTheme, validates all required tokens and color values, and returns a fully resolved ThemeConfig.

- c119150: Add Inline (non-wrapping row) and Cluster (wrapping row) layout primitives with constrained gap, alignment, and polymorphic `as` support.
- d755135: Add consumer-configurable AppShell landmarks, skip links, and an opt-in shared
  navigation mode that keeps all destinations available across breakpoints. Keep
  mobile navigation visible while main content scrolls, and add an accessible
  active-text token while preserving existing active-color overrides.
- c119150: Add Container layout primitive with a semantic `size` prop (desktop, tablet, content, full) that standardizes the centered max-width page pattern.
- c119150: Add Text typographic primitive with semantic variant (body, small, caption) and tone (default, muted, danger, success) props, plus new typography and color tokens in styles.
- c119150: Add Surface primitive with variant (default, subtle, primary), elevation, and border tone props coordinating foreground, background, border, and focus treatment, plus new token-driven SCSS modifiers.
- 3629001: Add DashboardHeader component
- b7cb803: Document IconTile and SegmentedControl usage, props, behavior, and accessibility requirements.
- 8bce99a: Ship a cross-platform Agent Skill-shaped consumer guide with focused styling,
  theming, accessibility, and client-boundary guidance. Include the guide in the
  npm package and document an opt-in repository instruction pointer.
- e8ffe78: Change the package entry point to import only the structural style layers (`@pathableai/styles/components` and `@pathableai/styles/utilities`) instead of the full default theme token layer.

  - Consumers who provide their own tokens via `ThemeProvider` no longer import the default token layer, so their tokens are not overridden by a package stylesheet.
  - **Breaking change**: consumers who relied on `@pathableai/react`'s implicit side-effect import of `@pathableai/styles` must now add `import '@pathableai/styles'` (or `import '@pathableai/styles/theme'`) at the application boundary to keep the default token layer.

- c119150: Add Heading primitive with level prop (1–6) controlling both the rendered HTML heading element and visual style, with deliberate document-outline semantics.
- c119150: Add higher-level composition primitives (CardGrid, Page, SidebarLayout, FormStack, SplitLayout) built from existing layout primitives for common application patterns.
- c119150: Add internal semantic-prop type system and pure class resolvers that map typed React prop values to verified @pathableai/styles CSS classes.
- c119150: Add Grid layout primitive for design-system-approved column and gap patterns via a constrained `cols` prop.
- cfbcb6d: Add `ThemeProvider` component, `ThemeProviderProps`, and `ColorScheme` types.

  - `ThemeProvider` accepts an optional `theme?: ThemeConfig` (defaults to `defaultTheme`) and an optional `colorScheme` hook, plus optional `as` prop (defaults to `div`) for the wrapper element.
  - Renders a wrapper element with every resolved `--pathable-color-*` CSS custom property applied as inline `style`.
  - Suppresses the wrapper element when the provided theme deep-equals `defaultTheme`.
  - Supports nesting; an inner `ThemeProvider` overrides its ancestor's resolved tokens.
  - New public exports: `ColorScheme` and `ThemeProviderProps` types.

- 982ee6a: Add the typed theme vocabulary: `ThemeColors` and `ThemeConfig` types, a pure
  `themeColorToken` camelCase-to-kebab-case mapping function, and public re-exports
  of the `TextTone`, `SurfaceTone`, `BorderTone`, and `SurfaceElevation` types.
- f8cee08: Added theming documentation: token vocabulary reference, consumer guide, and acceptance criteria verification (`docs/theming/`). Updated READMEs in both packages with cross-links to the new theming docs. Added Storybook end-to-end test asserting partial-theme color resolution via `ThemeProvider`.
- c119150: Add Box layout primitive with polymorphic `as` prop, shared sizing/spacing capabilities, ref forwarding, and deterministic server-renderable output.
- c119150: Add Stack layout primitive for vertical stacking relationships with constrained gap, child alignment, and polymorphic `as` support.
- c119150: Add width and maxWidth sizing props to Button, TextInput, Select, TextArea, and other form controls with no extra wrapper elements.
- Updated dependencies [5841748]
- Updated dependencies [cd6d566]
- Updated dependencies [aad62f4]
- Updated dependencies [647bcbd]
- Updated dependencies [5c2505a]
- Updated dependencies [7eab2bd]
- Updated dependencies [d755135]
- Updated dependencies [c119150]
- Updated dependencies [c119150]
- Updated dependencies [f8cee08]
  - @pathableai/styles@0.0.3

## 0.0.4-alpha.7

### Patch Changes

- e8ffe78: Change the package entry point to import only the structural style layers (`@pathableai/styles/components` and `@pathableai/styles/utilities`) instead of the full default theme token layer.

  - Consumers who provide their own tokens via `ThemeProvider` no longer import the default token layer, so their tokens are not overridden by a package stylesheet.
  - **Breaking change**: consumers who relied on `@pathableai/react`'s implicit side-effect import of `@pathableai/styles` must now add `import '@pathableai/styles'` (or `import '@pathableai/styles/theme'`) at the application boundary to keep the default token layer.

- f8cee08: Added theming documentation: token vocabulary reference, consumer guide, and acceptance criteria verification (`docs/theming/`). Updated READMEs in both packages with cross-links to the new theming docs. Added Storybook end-to-end test asserting partial-theme color resolution via `ThemeProvider`.
- Updated dependencies [f8cee08]
  - @pathableai/styles@0.0.3-alpha.4

## 0.0.4-alpha.6

### Patch Changes

- 0e9d4d0: Add `defaultTheme` export and `createTheme` factory for typed theming.

  - `defaultTheme`: a complete ThemeConfig constant with the 25 default semantic color token values matching the CSS custom properties.
  - `createTheme(input)`: accepts a partial ThemeConfig, deep-merges with defaultTheme, validates all required tokens and color values, and returns a fully resolved ThemeConfig.

- cfbcb6d: Add `ThemeProvider` component, `ThemeProviderProps`, and `ColorScheme` types.

  - `ThemeProvider` accepts an optional `theme?: ThemeConfig` (defaults to `defaultTheme`) and an optional `colorScheme` hook, plus optional `as` prop (defaults to `div`) for the wrapper element.
  - Renders a wrapper element with every resolved `--pathable-color-*` CSS custom property applied as inline `style`.
  - Suppresses the wrapper element when the provided theme deep-equals `defaultTheme`.
  - Supports nesting; an inner `ThemeProvider` overrides its ancestor's resolved tokens.
  - New public exports: `ColorScheme` and `ThemeProviderProps` types.

- 982ee6a: Add the typed theme vocabulary: `ThemeColors` and `ThemeConfig` types, a pure
  `themeColorToken` camelCase-to-kebab-case mapping function, and public re-exports
  of the `TextTone`, `SurfaceTone`, `BorderTone`, and `SurfaceElevation` types.

## 0.0.4-alpha.5

### Patch Changes

- Updated dependencies [7eab2bd]
  - @pathableai/styles@0.0.3-alpha.3

## 0.0.4-alpha.4

### Patch Changes

- cd6d566: Publish the semantic Heading SCSS and typed React contracts with independent document and visual levels, tokenized level-1 weight, and verified accessibility behavior.
- b7cb803: Document IconTile and SegmentedControl usage, props, behavior, and accessibility requirements.
- Updated dependencies [cd6d566]
- Updated dependencies [aad62f4]
  - @pathableai/styles@0.0.3-alpha.2

## 0.0.4-alpha.3

### Patch Changes

- e0eeb31: Harden React SegmentedControl controlled selection, disabled, keyboard, and static one-option behavior.

## 0.0.4-alpha.2

### Patch Changes

- Updated dependencies [647bcbd]
  - @pathableai/styles@0.0.3-alpha.1

## 0.0.4-alpha.1

### Patch Changes

- 5841748: Make Activity List status labels visible and accessible, constrain row metadata,
  and add the typed React ActivityList wrapper.
- Updated dependencies [5841748]
  - @pathableai/styles@0.0.3-alpha.0

## 0.0.4-alpha.0

### Patch Changes

- 3629001: Add DashboardHeader component

## 0.0.3

### Patch Changes

- 994c482: Prevent invalid DateRangePicker drafts from exposing stale ISO form values and keep native validity on the visible date inputs.

## 0.0.2

### Patch Changes

- b0b2fe0: Fix Next.js App Router consumption by using the consumer's React runtime,
  retaining automatic styles, and packaging every compiled CSS asset.
- Updated dependencies [b0b2fe0]
  - @pathableai/styles@0.0.2

## 0.0.1

### Patch Changes

- 2df9552: Align the basic Header markup and mobile navigation styles with the patched
  USWDS runtime, including the overlay and background scroll lock.
- 32579a0: Keep ComboBox required validation on its visible input and prevent duplicate form values from input attributes.
- fix: Release workflow with changesets
- Updated dependencies [2df9552]
- Updated dependencies
  - @pathableai/styles@0.0.1
