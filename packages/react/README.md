# @pathableai/react

React components for the PathAble design system, wrapping `@pathableai/styles` with idiomatic React components.

## Installation

```bash
# In a pnpm workspace
pnpm add @pathableai/react
```

Import the root stylesheet once, in your application's root (for example its
root layout or entry module):

```tsx
import '@pathableai/react/styles.css'
```

The root stylesheet loads the base CSS (tokens and font faces) and the utility
CSS of the `@pathableai/styles` copy that `@pathableai/react` resolves. It
carries no component CSS. Components never import the base or utility CSS
themselves, so leaving out the root import is an error: components render
without tokens, fonts or utility classes.

Component CSS arrives with each component: a component imports the
per-component `@pathableai/styles` CSS it renders. The package declares only
`styles.css` as having side effects, so bundlers drop the modules and CSS of
components you do not use. The main `@pathableai/react` entry point loads no
CSS.

Do not add your own `@pathableai/styles` dependency or import its stylesheets
in an application that uses `@pathableai/react`. `@pathableai/react` depends
on a caret range of `@pathableai/styles`, and the root stylesheet resolves the
copy that package uses, so the CSS always matches the installed components. A
separate dependency can resolve a different styles version.

`@pathableai/react/package.json` is exported, so tooling can locate the
installed package and resolve the `@pathableai/styles` copy it uses.

To customize tokens, use `ThemeProvider`. Its scoped inline custom properties
override the root defaults, while tokens outside the provider continue to use
the default theme:

```tsx
import type { ReactNode } from 'react'
import { ThemeProvider, createTheme } from '@pathableai/react'

const brand = createTheme({ colors: { accent: '#7c3aed' } })

export function BrandedArea({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={brand}>{children}</ThemeProvider>
}
```

Package CSS sits in cascade layers, so application-owned CSS outside a layer,
such as `:root` token declarations, overrides it regardless of stylesheet
order. Prefer `ThemeProvider` for scoped runtime overrides.

Do not import a private `dist` stylesheet path or add a bundler asset
workaround.

## Agent guidance

This package ships a cross-platform Agent Skill-shaped guide. Skills installed
under an agent's discovery directory are found automatically; a guide inside
`node_modules` is version-aligned but is not automatically discovered by most
agents. To opt in without installing or copying files, add this pointer to the
consumer repository's root `AGENTS.md`, `CLAUDE.md`, or equivalent agent
instructions:

> When creating or editing UI that uses `@pathableai/react`, locate the
> installed `@pathableai/react` package and read
> `agent-guidance/pathable-react/SKILL.md` from that package before making
> changes. Read only the linked reference relevant to the task.

The usual npm layout places the guide at
`node_modules/@pathableai/react/agent-guidance/pathable-react/SKILL.md`, but
agents should resolve the installed package rather than assume that location;
pnpm workspaces and other package managers may use a different physical path.

## Theming

Override colors with a typed, scoped theme instead of hand-writing CSS. The
canonical theming documentation lives under `docs/theming/`:

- [Consumer guide on GitHub](https://github.com/PathableAI-org/styles/blob/main/docs/theming/consumer-guide.md)
  — override with `createTheme` + `ThemeProvider` and extend `defaultTheme`.
- [Token vocabulary on GitHub](https://github.com/PathableAI-org/styles/blob/main/docs/theming/token-vocabulary.md)
  — every overridable color token with its CSS custom property, default value,
  and role.

## Usage

The main entry point no longer exports the components documented below. Their
documentation is kept for reference until it is replaced; import only what the
installed declarations export.

```tsx
import {
  Accordion,
  ActivityList,
  Alert,
  AppShell,
  AppShellNavItem,
  Banner,
  Breadcrumb,
  Button,
  ButtonGroup,
  Card,
  DatePicker,
  DateRangePicker,
  ComboBox,
  ErrorMessage,
  Checkbox,
  EmptyState,
  Form,
  FilterableOptionList,
  FormGroup,
  Fieldset,
  Header,
  Hint,
  Icon,
  IconButton,
  IconTile,
  Input,
  Label,
  Link,
  List,
  MediaBlock,
  Loading,
  Modal,
  OptionalFormSection,
  PageError,
  Pagination,
  ProcessList,
  Radio,
  Range,
  Search,
  SegmentedControl,
  SiteAlert,
  Skeleton,
  Skipnav,
  SrOnly,
  StepIndicator,
  SummaryBox,
  Table,
  Tag,
  Select,
  Sidenav,
  Toast,
  ToastRegion,
  Textarea,
} from '@pathableai/react'

function App() {
  return (
    <>
      <Skipnav href="#main-content">Skip to main content</Skipnav>

      <Header
        brand="PathAble"
        brandHref="#main-content"
        navigationLabel="Primary navigation"
        items={[
          {
            id: 'participants',
            content: 'Participants',
            href: '#participants',
          },
          { id: 'sessions', content: 'Coaching sessions', href: '#sessions' },
          { id: 'resources', content: 'Resources', href: '#resources' },
        ]}
      />

      <main id="main-content">
        <h1>Participant dashboard</h1>
        <p>Review coaching sessions and agreed action plans.</p>
      </main>

      <Breadcrumb
        aria-label="Breadcrumbs"
        items={[
          { content: 'Home', href: '#home', key: 'home' },
          { content: 'Participant resources', current: true, key: 'resources' },
        ]}
      />

      <Pagination
        aria-label="Participant result pages"
        currentPage={3}
        previous={{ href: '/participants?page=2' }}
        items={[
          {
            key: 'page-1',
            type: 'page',
            page: 1,
            href: '/participants?page=1',
          },
          {
            key: 'page-2',
            type: 'page',
            page: 2,
            href: '/participants?page=2',
          },
          {
            key: 'page-3',
            type: 'page',
            page: 3,
            href: '/participants?page=3',
          },
          {
            key: 'page-4',
            type: 'page',
            page: 4,
            href: '/participants?page=4',
          },
          { key: 'overflow', type: 'overflow' },
          {
            key: 'page-10',
            type: 'page',
            page: 10,
            href: '/participants?page=10',
          },
        ]}
        next={{ href: '/participants?page=4' }}
      />

      <Sidenav
        aria-label="Participant navigation"
        currentId="all-participants"
        items={[
          { id: 'overview', content: 'Overview', href: '/participants' },
          {
            id: 'participants',
            content: 'Participants',
            children: [
              {
                id: 'all-participants',
                content: 'All participants',
                href: '/participants/all',
              },
              {
                id: 'add-participant',
                content: 'Add participant',
                href: '/participants/new',
              },
            ],
          },
        ]}
      />

      <Card
        title="Upcoming coaching session"
        footer={<a href="/sessions/42">Open session</a>}
        className="dashboard-card"
      >
        <p>Review the participant notes and prepare the next action plan.</p>
      </Card>

      <EmptyState
        variant="no-results"
        icon={
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5z" />
          </svg>
        }
        heading="No matching results"
        body="Try adjusting your search terms or filters."
        action={
          <a href="#clear-filters" className="pathable-button">
            Clear filters
          </a>
        }
      />

      <PageError
        layout="compact"
        heading="Unable to load data"
        body="The data for this section could not be retrieved. Please try again."
        retry={<Button>Try again</Button>}
        nav={<a href="#go-back">Go back</a>}
      />

      <ToastRegion aria-label="Notifications">
        <Toast
          variant="success"
          message="Participant records saved successfully."
          dismissible
        />
      </ToastRegion>

      <p>Loading participant summary</p>
      <Skeleton>
        <Skeleton variant="text-heading" />
        <Skeleton variant="text-body" />
        <Skeleton variant="text-body" />
      </Skeleton>

      <Loading text="Loading participant records..." />

      <Card
        presentation="media"
        title="Resource spotlight"
        media={<img src="/resource.jpg" alt="Resource preview" />}
      >
        <p>Share a helpful resource with the participant.</p>
      </Card>

      <Card
        presentation="workflow"
        title="Employment progress report"
        metadata="Generated today"
        status="Completed"
        actions={<Button variant="secondary">Download report</Button>}
        tabIndex={0}
      >
        <p>All employment goal milestones have been met this period.</p>
      </Card>

      <Button>Click Me</Button>
      <Button variant="primary" size="big">
        Primary
      </Button>
      <Button variant="outline">Outline</Button>
      <Button variant="destructive" disabled>
        Disabled
      </Button>

      <ButtonGroup>
        <Button variant="save">Save</Button>
        <Button variant="continue">Continue</Button>
      </ButtonGroup>

      <IconButton appearance="subtle" aria-label="Close participant panel">
        <Icon>
          <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
        </Icon>
      </IconButton>

      <Search
        size="big"
        label="Search participant resources"
        buttonLabel="Search resources"
        action="/resources"
        method="get"
        inputProps={{
          id: 'participant-resource-search',
          name: 'query',
          placeholder: 'Search coaching resources',
        }}
      />

      <Link href="/sessions/42">Open coaching session</Link>

      <Link href="https://external.example.com" presentation="external">
        External resource
      </Link>

      <List
        items={[
          'Review participant goals',
          'Prepare coaching resources',
          'Send follow-up notes',
        ]}
      />

      <List
        presentation="ordered"
        items={[
          'Complete intake notes',
          'Schedule follow-up session',
          'Send resource summary',
        ]}
      />

      <List
        presentation="unstyled"
        className="dashboard-list"
        aria-label="Session actions"
        items={[
          {
            content: <a href="/sessions/42">Open session notes</a>,
            key: 'session-notes',
          },
          {
            content: <strong>Confirm next appointment</strong>,
            key: 'next-appointment',
          },
        ]}
      />

      <MediaBlock
        media={
          <img
            src="/participants/jordan-lee.jpg"
            alt="Portrait of participant Jordan Lee"
            width={96}
            height={96}
          />
        }
        title={<h2>Jordan Lee</h2>}
        description="Employment coaching participant"
        aria-label="Participant summary for Jordan Lee"
      >
        <p>Current goal: prepare for a customer-service placement interview.</p>
      </MediaBlock>

      <Table
        presentation="striped"
        className="my-custom-class"
        id="my-table-1"
        aria-label="Data table"
      >
        <caption>Team members</caption>
        <thead>
          <tr>
            <th scope="col">Header 1</th>
            <th scope="col">Header 2</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Data 1</td>
            <td>Data 2</td>
          </tr>
        </tbody>
      </Table>

      <Form
        aria-label="Participant details"
        onSubmit={(event) => {
          event.preventDefault()
          // Consumer-owned submission handling goes here.
        }}
      >
        <label htmlFor="session-note">Session note</label>
        <Textarea
          id="session-note"
          name="sessionNote"
          rows={5}
          aria-describedby="session-note-hint"
        />
        <Hint id="session-note-hint">Include the agreed next action.</Hint>

        <FormGroup>
          <Label>Participant email</Label>
          <Input
            name="participantEmail"
            type="email"
            required
            aria-invalid="true"
          />
          <ErrorMessage role="alert">
            Enter an email address in the format name@example.com.
          </ErrorMessage>
        </FormGroup>

        <Fieldset>
          <legend>Employment preferences</legend>
          <FormGroup>
            <Label>Employment goal</Label>
            <Select name="employmentGoal">
              <option value="">Select a goal</option>
              <option value="job-search">Job search skills</option>
              <option value="interview">Interview preparation</option>
            </Select>
          </FormGroup>
          <FormGroup>
            <Label>Preferred weekly hours</Label>
            <Input name="employmentHours" type="number" min={1} max={40} />
          </FormGroup>

          <FormGroup>
            <Label>Session duration</Label>
            <Hint>Choose a duration from 15 to 120 minutes.</Hint>
            <Range
              name="sessionDuration"
              min={15}
              max={120}
              step={15}
              defaultValue={45}
            />
          </FormGroup>
        </Fieldset>

        <Radio name="employmentGoal" value="job-search" defaultChecked>
          Job search skills
        </Radio>
        <Checkbox
          name="sessionReminders"
          value="enabled"
          description="You can change this preference at any time."
        >
          Send session reminders
        </Checkbox>

        <Button type="submit">Save participant details</Button>
      </Form>

      <Tag>Active</Tag>

      <Tag size="big">Urgent</Tag>
    </>
  )
}
```

## Application Shell

`AppShell` defaults to the existing compact mobile bottom navigation. Use
`mobileNavigation="shared"` when the same complete destination set must remain
available in one navigation landmark at every breakpoint without JavaScript.

```tsx
<AppShell
  mainProps={{
    'aria-label': 'Participant workspace',
    id: 'participant-workspace',
    tabIndex: -1,
  }}
  mobileNavigation="shared"
  navigationLabel="Product"
  sidebarNav={
    <>
      <AppShellNavItem href="/dashboard" active>
        Dashboard
      </AppShellNavItem>
      <AppShellNavItem href="/participants">Participants</AppShellNavItem>
      <AppShellNavItem href="/programs">Programs</AppShellNavItem>
      <AppShellNavItem href="/reports">Reports</AppShellNavItem>
      <AppShellNavItem href="/resources">Resources</AppShellNavItem>
      <AppShellNavItem href="/settings">Settings</AppShellNavItem>
    </>
  }
  skipLinkText="Skip product navigation"
  topBarTitle="PathAble"
>
  <h1>Participant dashboard</h1>
</AppShell>
```

The skip-link target is derived from a trimmed, non-empty `mainProps.id` without
whitespace or null characters, falling back to `main-content`; URL-significant
characters are encoded in the link fragment. Empty or non-string runtime
`skipLinkText` values fall back to `Skip to main content` so the focusable link
remains named.
Consumer classes are appended to the shell's required main classes, and other
native main attributes are forwarded except `children` and
`dangerouslySetInnerHTML`; main content remains owned by `AppShell` children.
Those content-owning keys are also stripped from unexpected runtime input.
`navigationLabel` defaults to `Primary`, trims consumer strings, falls back when
empty, and names both the sidebar navigation and the legacy bottom navigation
when present.

In the default `bottom` mode, pass up to five icon-and-label destinations with
`bottomNavItems`; the desktop sidebar remains hidden below 1024px. In `shared`
mode, `bottomNavItems` is not rendered. Instead, the existing `sidebarNav`
landmark becomes a horizontally scrollable mobile row so all destinations stay
available without duplicate landmarks. Sidebar brand and account content remain
desktop-only in this mode. The shared landmark remains before main content in
DOM and keyboard order while CSS places it in the bottom grid row on mobile;
the first-focusable skip link lets keyboard users move directly to main content.
If `sidebarNav` is structurally empty, or if `mobileNavigation` has an unexpected
runtime value, the shell falls back to the legacy `bottom` behavior. Elements
and custom components count as consumer-provided navigation content; booleans
and reusable iterables containing only empty values do not. One-shot iterables
are treated as supplied content without inspection so AppShell does not consume
them before React renders them.

| Prop               | Type                                                                                                                                 | Default                  | Description                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `mainProps`        | `Omit<HTMLAttributes<HTMLElement>, 'children' \| 'dangerouslySetInnerHTML'> & { children?: never; dangerouslySetInnerHTML?: never }` | —                        | Native main-landmark attributes; content-owning keys are forbidden, `className` is merged, and a valid normalized `id` controls the skip target. |
| `navigationLabel`  | `string`                                                                                                                             | `'Primary'`              | Accessible name for navigation landmarks; empty values use the default.                                                                          |
| `skipLinkText`     | `string`                                                                                                                             | `'Skip to main content'` | Localizable skip-link text; empty values use the default.                                                                                        |
| `mobileNavigation` | `'bottom' \| 'shared'`                                                                                                               | `'bottom'`               | Selects compact bottom items or the complete shared navigation.                                                                                  |

## Activity List

Use `ActivityList` for ordered dashboard events or tasks. Each item supplies a
stable ID, title, context, date or time, owner, status value, and visible
`statusLabel`. The label is the status meaning available to sighted users and
assistive technology; marker color and shape are supplementary.

```tsx
<ActivityList
  aria-label="Recent activity"
  items={[
    {
      id: 'assessment-complete',
      title: 'Intake assessment completed',
      context: 'Participant: Maria Gonzalez',
      date: <time dateTime="2026-09-30T14:30:00">2:30 PM</time>,
      owner: 'You',
      status: 'completed',
      statusLabel: 'Completed',
      actions: <a href="/activity/assessment-complete">View assessment</a>,
    },
  ]}
/>
```

The component preserves supplied item order, valid HTML and ARIA attributes,
consumer class names, semantic `<time>` content, links, and named controls.
Actions are optional and remain consumer-owned; no empty action container is
rendered when they are absent. The component does not infer or localize status
labels, format dates, fetch data, or perform workflow transitions. Unfamiliar
status values keep their supplied visible label and receive the neutral marker.

Use `groups` instead of `items` when activity is already organized by the
consumer. Empty groups are omitted. Every remaining group heading is visually
adjacent to, and programmatically labels, its row list. Set
`groupHeadingLevel` from 2 through 6 to fit the surrounding document outline.
The component preserves group and row order and never sorts or infers groups.

`density="compact"` and `density="comfortable"` map to the shared source
variants; omit `density` or use `"default"` for the standard treatment. The
shared stylesheet wraps the title and context, and keeps status, date, and
owner text to one line with ellipsis when space is constrained. The row wraps
its other parts onto a new line before the title and context column is narrower
than 12rem, and its existing viewport behavior wraps rows and exposes actions
at 640 pixels and below.

For zero items or only empty groups, provide `emptyContent`. The component
renders only the shared empty region and does not fabricate a message, row,
heading, loading state, or error state. `ActivityList` is server-compatible by
default and owns no fetching, filtering, pagination, or browser-only state.
Import it only from `@pathableai/react`; the package loads its shared styling
automatically.

The rendered components include the corresponding `pathable-*` CSS classes with all PathAble styling. Consumers import components from `@pathableai/react`; they do not need to import `@pathableai/styles` separately in application code.

Header's mobile navigation uses the USWDS JavaScript distributed by `@pathableai/styles`. Import it once at the application boundary; do not import it in individual components:

```tsx
import '@pathableai/styles/js'
```

> **Navigation policy**: The `external` Link presentation changes only the visual treatment (adds `pathable-link--external`). Consumers remain responsible for `href`, `target`, `rel`, download behavior, and any routing logic.

### Link Props

| Prop         | Type                      | Default     | Description                                                                         |
| ------------ | ------------------------- | ----------- | ----------------------------------------------------------------------------------- |
| presentation | `'default' \| 'external'` | `'default'` | Selects an implemented Link treatment. Unsupported values fall back to `'default'`. |
| children     | `React.ReactNode`         | —           | Consumer-supplied link content. Preserved unchanged inside the anchor.              |
| className    | `string`                  | —           | Additional root class names. Appended without replacing `pathable-link`.            |

Any other valid anchor attributes (e.g., `href`, `target`, `rel`, `aria-*`, `data-*`, event handlers) are forwarded to the root `<a>` element.

### Tag Props

| Prop      | Type                 | Default     | Description                                                                   |
| --------- | -------------------- | ----------- | ----------------------------------------------------------------------------- |
| size      | `'default' \| 'big'` | `'default'` | Selects an implemented Tag size. Unsupported values fall back to `'default'`. |
| children  | `React.ReactNode`    | —           | Consumer-supplied inline content. Preserved unchanged inside the span.        |
| className | `string`             | —           | Additional root class names. Appended without replacing `pathable-tag`.       |

The Tag is a non-interactive presentational inline label. Any other valid span attributes (e.g., `aria-*`, `data-*`, event handlers) are forwarded to the root `<span>` element.

### List Props

| Prop         | Type                                       | Default       | Description                         |
| ------------ | ------------------------------------------ | ------------- | ----------------------------------- |
| presentation | `'unordered' \| 'ordered' \| 'unstyled'`   | `'unordered'` | Existing Pathable list presentation |
| items        | `Array<React.ReactNode \| ListItemObject>` | —             | Ordered list item content           |
| children     | `React.ReactNode`                          | —             | Consumer-composed list content      |
| className    | `string`                                   | —             | Additional root element class names |

`ListItemObject` supports `content`, optional `key`, optional `className`, and optional `attributes` for item-level `aria-*`, `data-*`, and standard list item attributes.

### MediaBlock Props

`MediaBlock` composes consumer-owned media with optional supporting content using the existing PathAble media-block regions. It does not alter the media element, invent alt text, or choose a heading level.

| Prop        | Type              | Default  | Description                                                                                                         |
| ----------- | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------- |
| media       | `React.ReactNode` | required | Consumer-owned image, SVG, video, iframe, or other media. Its native semantics and attributes remain unchanged.     |
| title       | `React.ReactNode` | —        | Optional title content in a neutral styled region. Supply a heading element when the document outline requires one. |
| description | `React.ReactNode` | —        | Optional concise supporting content in the description region.                                                      |
| children    | `React.ReactNode` | —        | Optional rich body content rendered after the title and description.                                                |
| className   | `string`          | —        | Additional root class names appended after `pathable-media-block`.                                                  |

Any other standard `<div>` attributes, including `id`, `aria-*`, `data-*`, and event handlers, are forwarded to the root element. The body is omitted when `title`, `description`, and `children` are all empty; empty title and description regions are never rendered.

#### MediaBlock Accessibility

Provide meaningful `alt` text for informative images and `alt=""` for decorative images. Supply semantic title content, such as the heading level appropriate to the surrounding page, because MediaBlock intentionally does not create an implicit heading. Keep interactive media and body content responsible for their own native keyboard and accessible-name behavior.

### Card Props

| Prop         | Type                                                          | Default  | Description                         |
| ------------ | ------------------------------------------------------------- | -------- | ----------------------------------- |
| children     | `React.ReactNode`                                             | —        | Main card body content              |
| title        | `React.ReactNode`                                             | —        | Card heading content                |
| footer       | `React.ReactNode`                                             | —        | Footer region content               |
| media        | `React.ReactNode`                                             | —        | Media region content                |
| presentation | `'base' \| 'media' \| 'flag' \| 'header-first' \| 'workflow'` | `'base'` | Existing Pathable card presentation |
| metadata     | `React.ReactNode`                                             | —        | Workflow metadata content           |
| status       | `React.ReactNode`                                             | —        | Workflow status content             |
| actions      | `React.ReactNode`                                             | —        | Workflow action content             |
| className    | `string`                                                      | —        | Additional root element class names |

### EmptyState Props

`EmptyState` renders a structured empty view using the `pathable-empty-state` class and one of its four supported variants.

| Prop      | Type                                                           | Default     | Description                                                                                  |
| --------- | -------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------- |
| variant   | `'no-data' \| 'no-results' \| 'setup-required' \| 'completed'` | `'no-data'` | Empty-state context and matching PathAble modifier.                                          |
| icon      | `React.ReactElement`                                           | —           | Optional decorative icon. It receives `pathable-empty-state__icon` and `aria-hidden="true"`. |
| heading   | `React.ReactNode`                                              | required    | Primary message rendered as an `<h2>`.                                                       |
| body      | `React.ReactNode`                                              | required    | Explanation rendered as a `<p>`.                                                             |
| action    | `React.ReactElement`                                           | —           | Optional link or button. The element must accept `className`.                                |
| className | `string`                                                       | —           | Additional root class names appended after the PathAble empty-state classes.                 |

Any other standard `<div>` attributes, including `id`, `aria-*`, `data-*`, and event handlers, are forwarded to the root element.

#### EmptyState Accessibility

Use the variant that accurately describes why content is absent. Provide a clear heading and explanation. Icons are decorative and hidden from assistive technology. Use a meaningful link or button for `action`; the component preserves its native keyboard behavior and event handlers.

### Skeleton Props

`Skeleton` renders a decorative loading placeholder using the existing PathAble skeleton classes. It does not manage loading state, replacement content, timers, or announcements.

| Prop      | Type                                                                          | Default | Description                                                                    |
| --------- | ----------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| variant   | `'text-heading' \| 'text-body' \| 'avatar' \| 'card' \| 'table-row' \| 'row'` | —       | Selects an implemented placeholder shape; omit it for a composition container. |
| children  | `React.ReactNode`                                                             | —       | Optional placeholder composition, primarily when `variant` is omitted.         |
| className | `string`                                                                      | —       | Additional root class names appended after the PathAble skeleton classes.      |

Any other standard non-focusable `<div>` attributes, including `id` and `data-*`, are forwarded to the root element. The wrapper always renders `aria-hidden="true"`; consumers cannot override the accessibility-tree exclusion or make the root focusable through `tabIndex` or `contentEditable`.

#### Skeleton Accessibility

Match each placeholder to the approximate dimensions of the content it replaces to reduce layout shift. Skeletons are decorative and excluded from the accessibility tree, so keep interactive or meaningful content outside them. Provide separate visible or assistive loading status text when users need an announcement. Replace Skeleton with real content when loading completes in consumer-owned state; the component does not run timers or make that transition itself.

### PageError Props

`PageError` renders a page-level error using the `pathable-page-error` class, a compact or full-page layout, and the supported generic, not-found, and access-restricted variants.

| Prop      | Type                                              | Default     | Description                                                                                 |
| --------- | ------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| layout    | `'compact' \| 'full-page'`                        | `'compact'` | Selects the inline panel or full-page layout.                                               |
| variant   | `'generic' \| 'not-found' \| 'access-restricted'` | `'generic'` | Error context and matching PathAble modifier.                                               |
| icon      | `React.ReactElement`                              | —           | Optional decorative icon. It receives `pathable-page-error__icon` and `aria-hidden="true"`. |
| heading   | `React.ReactNode`                                 | required    | Primary message rendered as an `<h2>` for compact or `<h1>` for full-page layout.           |
| body      | `React.ReactNode`                                 | required    | Explanation rendered as a `<p>`.                                                            |
| retry     | `React.ReactElement`                              | —           | Retry action: use `Button` or a native button with `pathable-button`; accepts `className`.  |
| nav       | `React.ReactElement`                              | —           | Optional navigation action. The element must accept `className`.                            |
| className | `string`                                          | —           | Additional root class names appended after the PathAble page-error classes.                 |

The wrapper adds `pathable-page-error__retry` to the retry action but does not add button styling automatically.

Any other standard `<div>` attributes, including `id`, `aria-*`, `data-*`, and event handlers, are forwarded to the root element.

#### PageError Accessibility

Use `compact` for an inline error panel and `full-page` for a page-level failure. Provide a clear heading and explanation, use a retry action when recovery is possible, and provide navigation when the user needs another destination. Icons are decorative and hidden from assistive technology.

### Loading Props

`Loading` renders the existing `pathable-loading` inline indicator with a decorative spinner and optional status text. It does not own loading state, timers, requests, or the replacement content shown when work completes.

| Prop      | Type                               | Default     | Description                                                                                        |
| --------- | ---------------------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| size      | `'default' \| 'large'`             | `'default'` | Selects the 24px default indicator or the 40px `pathable-loading--large` treatment.                |
| text      | `React.ReactNode`                  | —           | Optional visible status text rendered with `pathable-loading__text`.                               |
| className | `string`                           | —           | Additional class names appended after the PathAble loading classes.                                |
| role      | `string`                           | —           | Optional consumer-selected role, such as `status` for spinner-only usage.                          |
| aria-live | `'off' \| 'polite' \| 'assertive'` | `'polite'`  | Live-region politeness for status text; consumers may override it for their announcement strategy. |

Any other standard `<div>` attributes, including `id`, `aria-label`, `data-*`, and event handlers, are forwarded to the root element. The spinner always receives `aria-hidden="true"`.

#### Loading Accessibility

Use concise `text` that identifies what is loading. The root defaults to `aria-live="polite"`; use a consumer-provided `role="status"` and accessible `aria-label` when rendering spinner-only loading. Consumers remain responsible for showing and replacing the indicator, choosing announcement timing, and providing any page-level loading status required by the application.

### Button Props

| Prop      | Type                                                                                                                                                                                  | Default     | Description                    |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------ |
| variant   | `'primary' \| 'secondary' \| 'accent-cool' \| 'accent-warm' \| 'outline' \| 'inverse' \| 'base' \| 'unstyled' \| 'save' \| 'continue' \| 'review' \| 'destructive' \| 'low-emphasis'` | `'primary'` | Visual variant of the button   |
| size      | `'default' \| 'big'`                                                                                                                                                                  | `'default'` | Size variant of the button     |
| children  | `React.ReactNode`                                                                                                                                                                     | —           | Button content                 |
| disabled  | `boolean`                                                                                                                                                                             | —           | Whether the button is disabled |
| className | `string`                                                                                                                                                                              | —           | Additional CSS class names     |

### Icon Props

`Icon` is a thin native SVG wrapper that applies `pathable-icon` to consumer-provided artwork. It does not provide artwork, a named icon registry, size variants, interactions, tooltips, or application-specific meaning.

| Prop        | Type                          | Default       | Description                                                                                         |
| ----------- | ----------------------------- | ------------- | --------------------------------------------------------------------------------------------------- |
| children    | `React.ReactNode`             | —             | Consumer-provided SVG shapes such as `path`, `circle`, or `g`.                                      |
| viewBox     | `string`                      | `'0 0 24 24'` | Native SVG coordinate system.                                                                       |
| aria-hidden | `boolean`                     | `true`        | Excludes decorative icons from the accessibility tree. Explicitly set `false` for meaningful icons. |
| focusable   | `'auto' \| 'true' \| 'false'` | `'false'`     | Prevents a non-interactive icon from becoming an extra keyboard stop.                               |
| className   | `string`                      | —             | Additional class names appended after `pathable-icon`.                                              |

All other native SVG attributes, including `style`, `role`, `aria-*`, `data-*`, and event handlers, are forwarded to the `<svg>` element. `width`, `height`, and `fill` are forwarded too, but `pathable-icon` overrides them; see [Icon Sizing and Fill](#icon-sizing-and-fill).

#### Icon Sizing and Fill

`pathable-icon` is `1em` square and paints with `fill: currentColor`. These CSS rules override the SVG `width`, `height`, and `fill` attributes, so passing those attributes has no visible effect.

- Size an icon through `font-size`, on the icon or a parent. `1.5rem` renders a 24px icon.
- Set its color through `color`.
- Use filled artwork, such as the USWDS icon set. `fill="none"` on the `Icon` itself is overridden, so stroke-only artwork that relies on it renders as solid shapes.

```tsx
<Icon style={{ fontSize: '1.5rem' }}>
  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
</Icon>
```

`IconButton` and `IconTile` size the icon inside them through their own rules.

#### Icon Accessibility

Icons are decorative by default. When an icon communicates information that is not available in adjacent text, set `aria-hidden={false}`, `role="img"`, and provide an accessible name with `aria-label` or `aria-labelledby`. Icon is not interactive; place it inside a labelled Button or IconButton when it represents an action.

### IconButton Props

`IconButton` is an icon-only native button for compact actions such as closing a panel, opening a menu, or saving a record. It applies the existing `pathable-icon-button` visual contract and does not require separate CSS or JavaScript imports.

| Prop       | Type                                                             | Default     | Description                                                                                        |
| ---------- | ---------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| appearance | `'bare' \| 'subtle' \| 'bordered' \| 'inverse' \| 'destructive'` | `'bare'`    | Visual treatment for the action and surrounding surface.                                           |
| size       | `'compact' \| 'default' \| 'large'`                              | `'default'` | Selects the 32px, 44px, or 52px target. Compact is intended only for dense desktop interfaces.     |
| shape      | `'square' \| 'circle'`                                           | `'square'`  | Selects the default rounded-square target or circular treatment.                                   |
| children   | `React.ReactNode`                                                | required    | Consumer-provided icon content, normally a decorative SVG.                                         |
| className  | `string`                                                         | —           | Additional class names appended after the PathAble IconButton classes.                             |
| disabled   | `boolean`                                                        | —           | Uses the native disabled state, preventing pointer and keyboard activation.                        |
| type       | `'button' \| 'submit' \| 'reset'`                                | `'button'`  | Native button type. Explicitly use `submit` only when the icon action submits its containing form. |

Any other standard button attributes, including event handlers, `aria-*`, `data-*`, and form attributes, are forwarded to the native `<button>`.

#### IconButton Accessibility

Every IconButton requires an accessible name through `aria-label` or `aria-labelledby`; the icon alone is not a sufficient name. Decorative SVG children should use `aria-hidden="true"` and `focusable="false"`. Use the 44px default size for normal application and touch interfaces. Reserve the 32px compact size for constrained desktop toolbars. IconButton does not add a tooltip, loading behavior, or toggle state; consumers may forward native `aria-pressed` when appropriate, but persistent toggle styling is outside this component's contract.

### IconTile Props

`IconTile` is a non-interactive `<span>` container that gives decorative or meaningful icons consistent sizing, shape, status color, and alignment within the tile. Use `IconButton` instead when the icon performs an action. IconTile applies the existing `pathable-icon-tile` visual contract and does not require separate CSS or JavaScript imports.

```tsx
<span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
  <IconTile status="success" aria-hidden="true">
    <Icon>
      <path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" />
    </Icon>
  </IconTile>
  <span>Training record verified</span>
</span>
```

| Prop      | Type                                                       | Default     | Description                                                               |
| --------- | ---------------------------------------------------------- | ----------- | ------------------------------------------------------------------------- |
| size      | `'compact' \| 'default' \| 'large'`                        | `'default'` | Selects the 32px, 44px, or 52px tile and corresponding icon size.         |
| shape     | `'square' \| 'circle'`                                     | `'square'`  | Selects the default rounded-square tile or circular treatment.            |
| status    | `'default' \| 'success' \| 'error' \| 'warning' \| 'info'` | `'default'` | Applies a status foreground treatment; status color must not stand alone. |
| children  | `React.ReactNode`                                          | required    | Consumer-provided SVG or Icon content.                                    |
| className | `string`                                                   | —           | Additional class names appended after the PathAble IconTile classes.      |

Any other standard `<span>` attributes, including `id`, `aria-*`, `data-*`, styles, and event handlers, are forwarded to the root element. Unsupported runtime variant values receive no unsupported modifier class.

#### IconTile Accessibility

For a decorative tile that repeats nearby text, set `aria-hidden="true"` on IconTile. When the icon communicates information not available in adjacent text, expose the child SVG with `aria-hidden={false}`, `role="img"`, and an accessible name through `aria-label` or `aria-labelledby`. Reinforce status color with visible text or another non-color visual cue. IconTile does not add focus, button semantics, a tooltip, an accessible name, or a live announcement.

### SegmentedControl Props

`SegmentedControl` presents a compact set of approximately two to five short choices. Its default single-select mode is a controlled radiogroup; `mode="multi"` renders controlled toggle buttons. Use native radio controls or Select for longer choices and larger option sets. Do not use SegmentedControl for navigation or unrelated actions. It does not require USWDS JavaScript.

```tsx
import { useState } from 'react'

function ViewModeControl() {
  const [value, setValue] = useState('list')

  return (
    <SegmentedControl
      aria-label="View mode"
      options={[
        { value: 'list', label: 'List' },
        { value: 'grid', label: 'Grid' },
        { value: 'detail', label: 'Detail' },
      ]}
      value={value}
      onValueChange={setValue}
    />
  )
}
```

| Common prop | Type                                | Default        | Description                                                               |
| ----------- | ----------------------------------- | -------------- | ------------------------------------------------------------------------- |
| mode        | `'single' \| 'multi'`               | `'single'`     | Selects mutually exclusive radio behavior or independent toggle behavior. |
| options     | `readonly SegmentedControlOption[]` | required       | Ordered options with stable, unique values.                               |
| orientation | `'horizontal' \| 'vertical'`        | `'horizontal'` | Selects a scrolling horizontal row or stacked vertical layout.            |
| className   | `string`                            | —              | Additional class names appended after the root PathAble classes.          |

| Mode   | Required state              | Change callback                                        |
| ------ | --------------------------- | ------------------------------------------------------ |
| Single | `value: string`             | `onValueChange?: (value: string) => void`              |
| Multi  | `values: readonly string[]` | `onValuesChange?: (values: readonly string[]) => void` |

Each `SegmentedControlOption` requires a unique string `value` and visible `label`. Options may also provide an `icon`, `disabled`, `className`, and native button `attributes`. The component owns button type, role, selected ARIA state, disabled behavior, click handling, children, and option classes, so those fields cannot be replaced through `attributes`.

The component is controlled: consumers update `value` or `values` when the corresponding callback runs. Omitting the relevant callback makes every option in a multi-option control natively disabled. If a single-select `value` does not match an option, the first option not marked `disabled` is displayed as selected, or the first option when every option is marked `disabled`; the fallback is not written back to consumer state. A one-option set renders as a static root `<div>` containing a `<span>` indicator, with no button, radio, group, or focus semantics. Common static option metadata such as `id`, `title`, `aria-*`, `data-*`, and styles is preserved, while `tabIndex` is suppressed.

Supported root `<div>` attributes are forwarded except `children` and `onChange`; SegmentedControl owns its rendered children and the root role. On multi-option controls, single mode owns its roving `tabIndex`, while multi mode forwards root `tabIndex` and option attributes, including `tabIndex`; consumers that override them remain responsible for preserving a logical focus order. Static mode suppresses root and option `tabIndex` values. Horizontal controls scroll internally when constrained; vertical controls stack their options.

#### SegmentedControl Accessibility

Give every multi-option SegmentedControl an accessible name with `aria-label` or `aria-labelledby`. Single mode with multiple options renders a radiogroup whose radio buttons expose `aria-checked`; when `onValueChange` is provided, Arrow keys wrap through enabled options, move focus, and request the corresponding controlled value. Multi mode with multiple options renders a named group of native toggle buttons with `aria-pressed`; when `onValuesChange` is provided, Tab follows the normal button order, and Space or Enter requests a toggle. Decorative option icons should be hidden from assistive technology.

### ButtonGroup Props

| Prop      | Type              | Description                |
| --------- | ----------------- | -------------------------- |
| children  | `React.ReactNode` | Button group content       |
| className | `string`          | Additional CSS class names |

### Header Props

`Header` renders the one-level basic USWDS header hierarchy and mobile overlay with both `pathable-*` runtime classes and the required `usa-*` styling compatibility classes. It does not support dropdowns or megamenus, own mobile-menu state, or import the USWDS JavaScript bundle.

| Prop            | Type                       | Default                | Description                                                   |
| --------------- | -------------------------- | ---------------------- | ------------------------------------------------------------- |
| brand           | `React.ReactNode`          | required               | Visible content for the native brand link                     |
| brandHref       | `string`                   | required               | Consumer-owned destination for the brand link                 |
| items           | `readonly HeaderNavItem[]` | required               | Consumer-owned primary-navigation records                     |
| menuLabel       | `string`                   | `'Menu'`               | Visible label for the mobile menu button                      |
| closeLabel      | `string`                   | `'Close navigation'`   | Accessible name for the icon-only mobile close button         |
| navigationLabel | `string`                   | `'Primary navigation'` | Accessible name for the navigation landmark                   |
| className       | `string`                   | —                      | Additional class names appended after the Header root classes |

Each `HeaderNavItem` requires a stable `id`, `content`, `href`, and accepts optional native anchor `attributes`. Destinations, routing, link callbacks, targets, and relationships remain consumer-owned.

#### Header Accessibility And JavaScript

Import `@pathableai/styles/js` once at the application boundary to enable USWDS mobile menu opening, overlay visibility, focus movement to the close button, Escape handling, and focus restoration. The wrapper deliberately has no `open` prop or internal open state, preventing competing React and USWDS state owners. Without JavaScript, the semantic header, labeled navigation landmark, brand link, and navigation links remain in the DOM as native elements.

### Breadcrumb Props

`Breadcrumb` renders a semantic navigation landmark with a PathAble ordered list. It applies the nested PathAble classes for items and links so consumers only provide content, destinations, and current-page meaning.

| Prop      | Type               | Default | Description                               |
| --------- | ------------------ | ------- | ----------------------------------------- |
| items     | `BreadcrumbItem[]` | `[]`    | Breadcrumb content and navigation records |
| className | `string`           | —       | Additional CSS class names                |

Each `BreadcrumbItem` supports `content`, optional `href`, optional `current`, optional `key`, `className`, `attributes` for native list-item attributes, `linkClassName`, and `linkAttributes` for native anchor attributes. Current items render as text with `aria-current="page"`; items without an `href` also render as text.

Any other standard navigation attributes, including `aria-label`, `data-*`, and event handlers, are forwarded to the underlying `<nav>` element.

#### Breadcrumb Accessibility

Provide an accessible navigation name with `aria-label` or another accessible naming mechanism. Mark exactly one current page when the breadcrumb represents the current location. Keep labels concise and preserve a meaningful page heading separately.

### Pagination Props

`Pagination` renders a consumer-supplied page window as native links inside a semantic navigation landmark. The component does not calculate which pages to show, change `currentPage`, intercept navigation, or integrate with a router.

| Prop        | Type                        | Default  | Description                                                                        |
| ----------- | --------------------------- | -------- | ---------------------------------------------------------------------------------- |
| items       | `readonly PaginationItem[]` | required | Ordered page and overflow records supplied by the consumer.                        |
| currentPage | `number`                    | required | Consumer-owned page number. The matching page link receives `aria-current="page"`. |
| previous    | `PaginationLink`            | —        | Optional previous-page native link. Omit it when there is no previous destination. |
| next        | `PaginationLink`            | —        | Optional next-page native link. Omit it when there is no next destination.         |
| className   | `string`                    | —        | Additional root class names appended without replacing `pathable-pagination`.      |

Any other standard navigation attributes, including `aria-label`, `aria-labelledby`, `id`, `data-*`, and event handlers, are forwarded to the root `<nav>` element.

`PaginationItem` is a discriminated union. Page records require `key`, `type: 'page'`, `page`, and `href`, plus optional native anchor `attributes`. Overflow records contain only `key` and `type: 'overflow'`; they render as a non-interactive ellipsis. `PaginationLink` requires `href` and accepts an optional accessible `label` and native anchor `attributes`. Anchor destinations, targets, relations, download behavior, and event handlers remain consumer-owned.

#### Pagination Accessibility

Give each Pagination landmark a concise accessible name. Supply `currentPage` from application state; if it does not match a page record, Pagination renders no false current marker. Previous, next, and page destinations are native anchors and retain browser keyboard and navigation behavior. Overflow is presentational and cannot receive focus or activation.

### Sidenav Props

`Sidenav` renders persistent application or section navigation as an `<aside>` containing recursive lists and native anchors. The application derives `currentId` from its routing state; Sidenav does not intercept navigation or own active or expansion state.

| Prop         | Type                     | Default | Description                                                                        |
| ------------ | ------------------------ | ------- | ---------------------------------------------------------------------------------- |
| items        | `readonly SidenavItem[]` | —       | Immutable recursive destination and section records.                               |
| currentId    | `string`                 | —       | Stable item ID to receive `pathable-current` and `aria-current="page"`.            |
| className    | `string`                 | —       | Additional root class names appended after `pathable-sidenav`.                     |
| `aria-label` | `string`                 | —       | Accessible name for the side-navigation landmark. `aria-labelledby` is also valid. |

Each `SidenavItem` requires a stable `id` and `content`. An optional `href` renders a native anchor; without one, content remains text and is not exposed as a fake link. Optional recursive `children` render a nested `pathable-sidenav__sublist`. Records may provide `className` and `attributes` for the list item, `linkClassName` and `linkAttributes` for its anchor, and `listClassName` and `listAttributes` for its child list.

`currentId` is matched depth-first. An omitted or unknown ID marks no item current. If malformed data repeats an ID, only the first match receives current-page semantics, preserving the single-current contract.

#### Sidenav Accessibility

Give every Sidenav an accessible name with `aria-label` or `aria-labelledby`. Keep destination labels concise and use stable, unique item IDs. Derive `currentId` from the router without duplicating route state inside the wrapper. Native anchors preserve browser navigation and keyboard order; section labels without `href` remain non-interactive text.

### Table Props

| Prop         | Type                                                  | Default     | Description                                                                                 |
| ------------ | ----------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| children     | `React.ReactNode`                                     | —           | Table content, typically `<caption>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` elements |
| className    | `string`                                              | —           | Additional CSS class names to apply to the table element                                    |
| presentation | `'default' \| 'borderless' \| 'compact' \| 'striped'` | `'default'` | Visual presentation of the table. Unsupported values fall back to `'default'`               |

Any other standard HTML attributes (e.g., `id`, `aria-label`, `data-testid`) can also be passed directly as props and will be applied to the underlying `<table>` element.

#### Table Accessibility

Use a `<caption>` element or `aria-label` to give the table an accessible name. Use `scope="col"` or `scope="row"` on `<th>` elements to identify header cells.

### DatePicker Props

`DatePicker` is a single-date control with React-owned calendar behavior. It renders a visible `MM/DD/YYYY` input and a hidden ISO `YYYY-MM-DD` form value. It does not require a separate `@pathableai/styles/js` import.

```tsx
<DatePicker
  label="Coaching appointment"
  defaultDate="2026-03-10"
  minDate="2026-03-01"
  maxDate="2026-03-31"
  defaultMonth="2026-03-01"
  inputProps={{
    id: 'coaching-date',
    name: 'coachingDate',
    required: true,
    'aria-describedby': 'coaching-date-hint',
  }}
  onDateChange={(date) => {
    // The committed date is an ISO YYYY-MM-DD value.
    console.log(date)
  }}
/>
```

| Prop         | Type                     | Default  | Description                                                                                      |
| ------------ | ------------------------ | -------- | ------------------------------------------------------------------------------------------------ |
| label        | `React.ReactNode`        | required | Visible accessible label for the date input.                                                     |
| inputProps   | `DatePickerInputProps`   | `{}`     | Native input attributes, including `id`, `name`, `required`, `disabled`, and `aria-describedby`. |
| date         | `string`                 | —        | Controlled ISO date, such as `2026-03-10`.                                                       |
| defaultDate  | `string`                 | `''`     | Initial uncontrolled ISO date.                                                                   |
| minDate      | `string`                 | —        | Inclusive ISO lower bound.                                                                       |
| maxDate      | `string`                 | —        | Inclusive ISO upper bound.                                                                       |
| defaultMonth | `string`                 | —        | Initial ISO month/date used when no selected date determines the calendar month.                 |
| onDateChange | `(date: string) => void` | —        | Called after a changed, valid text commit, calendar selection, or value clearing.                |
| className    | `string`                 | —        | Additional root class names appended after the PathAble DatePicker classes.                      |

Use `date` with `onDateChange` for controlled state or `defaultDate` for uncontrolled state. `inputProps.onChange` receives each visible text edit, while `onDateChange` receives only committed ISO values. The supplied `inputProps.name` is applied to the hidden ISO input used for form submission.

#### DatePicker Accessibility

DatePicker associates its visible label with the text input, marks invalid or out-of-range text with `aria-invalid`, and announces validation errors through a polite status region. The calendar supports arrow keys, Home/End, PageUp/PageDown, Shift+PageUp/Shift+PageDown, Enter, Space, and Escape. Calendar selection and Escape restore focus to the input. Use `inputProps.aria-describedby` for persistent format hints and consumer-owned validation messages.

### DateRangePicker Props

`DateRangePicker` is a two-field date range control with React-owned calendar behavior. It renders visible `MM/DD/YYYY` inputs and hidden ISO `YYYY-MM-DD` form values. It does not require a separate `@pathableai/styles/js` import.

| Prop             | Type                              | Default  | Description                                                                                            |
| ---------------- | --------------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| startLabel       | `React.ReactNode`                 | required | Accessible label for the start-date input.                                                             |
| endLabel         | `React.ReactNode`                 | required | Accessible label for the end-date input.                                                               |
| startInputProps  | `DateRangeInputProps`             | `{}`     | Native start input attributes, including `id`, `name`, `required`, `disabled`, and `aria-describedby`. |
| endInputProps    | `DateRangeInputProps`             | `{}`     | Native end input attributes, including `id`, `name`, `required`, `disabled`, and `aria-describedby`.   |
| startDate        | `string`                          | —        | Controlled ISO start date, such as `2026-03-10`.                                                       |
| endDate          | `string`                          | —        | Controlled ISO end date, such as `2026-03-18`.                                                         |
| defaultStartDate | `string`                          | `''`     | Initial uncontrolled ISO start date.                                                                   |
| defaultEndDate   | `string`                          | `''`     | Initial uncontrolled ISO end date.                                                                     |
| minDate          | `string`                          | —        | Inclusive ISO lower bound for both dates.                                                              |
| maxDate          | `string`                          | —        | Inclusive ISO upper bound for both dates.                                                              |
| defaultMonth     | `string`                          | —        | Initial ISO month/date used when no selected date determines the calendar month.                       |
| onRangeChange    | `(value: DateRangeValue) => void` | —        | Called with ISO start and end values after calendar or valid text selection.                           |
| className        | `string`                          | —        | Additional root class names appended after the PathAble date-range classes.                            |

#### DateRangePicker Accessibility

The visible fields use native labels, `aria-invalid` for invalid or out-of-range text, and calendar buttons with accessible date names. Use `startInputProps.aria-describedby` and `endInputProps.aria-describedby` for hints or validation messages. Calendar selection supports arrow keys, Home/End, PageUp/PageDown, Shift+PageUp/Shift+PageDown, and Escape. The hidden inputs submit ISO values under the supplied `name` attributes.

### ComboBox Props

`ComboBox` is a searchable single-choice control. It keeps a visually hidden native `<select>` as the form-value source and renders the searchable input and listbox with React-owned behavior. It does not require a separate `@pathableai/styles/js` import.

| Prop             | Type                        | Default  | Description                                                                                            |
| ---------------- | --------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| label            | `React.ReactNode`           | required | Visible label for the combobox input.                                                                  |
| options          | `readonly ComboBoxOption[]` | required | Options with `value`, `label`, and optional `disabled` properties.                                     |
| selectProps      | `ComboBoxSelectProps`       | `{}`     | Native select attributes, including `id`, `name`, `value`, `defaultValue`, `required`, and `disabled`. |
| inputProps       | `ComboBoxInputProps`        | `{}`     | Visible input attributes, including `placeholder`, `aria-describedby`, and event handlers.             |
| disableFiltering | `boolean`                   | `false`  | Shows all options while typing instead of filtering the list.                                          |
| className        | `string`                    | —        | Additional root class names appended after the PathAble ComboBox classes.                              |

`ComboBoxOption` requires a string `value` and `label`; `disabled` options remain visible but cannot be selected. Empty option values are reserved for the hidden native placeholder option.

#### ComboBox Accessibility

ComboBox supplies the visible label, `combobox` role, `listbox` relationship, active-descendant state, keyboard navigation, and polite result announcements. Use `inputProps.aria-describedby` for hints or validation messages. The hidden native select retains the submitted field name and selected value. Use `selectProps.value` with `selectProps.onChange` for controlled selection or `selectProps.defaultValue` for uncontrolled selection.

### FilterableOptionList Props

Use `FilterableOptionList` when people need to compare, filter, and select
multiple entries from a known catalog of dozens or hundreds of options. Use a
single `Checkbox` for one choice, `Radio` or `Select` for one-of-many selection,
and `ComboBox` for one searchable choice. For thousands of simultaneously
available records, use a product-owned remote or virtualized experience instead.

```tsx
<FilterableOptionList
  legend="Service standards"
  filterLabel="Filter standards"
  filterPlaceholder="Search by label"
  name="serviceStandards"
  defaultValues={['employment']}
  options={[
    {
      id: 'employment',
      label: 'Employment support',
      description: 'Services related to obtaining or retaining work.',
      meta: 'EMP-01',
    },
    {
      id: 'transportation',
      label: 'Transportation planning',
      description: 'Route planning and travel training.',
      meta: 'TRN-03',
    },
  ]}
/>
```

| Prop                | Type                                                   | Default                   | Description                                                                                               |
| ------------------- | ------------------------------------------------------ | ------------------------- | --------------------------------------------------------------------------------------------------------- |
| `legend`            | `string`                                               | required                  | Non-empty visible accessible name for the checkbox group.                                                 |
| `options`           | `readonly FilterableOption[]`                          | required                  | Ordered options with unique non-empty IDs, labels, and optional description, metadata, or disabled state. |
| `values`            | `readonly string[]`                                    | —                         | Controlled ordered selection; IDs absent from `options` remain selected.                                  |
| `defaultValues`     | `readonly string[]`                                    | `[]`                      | Initial ordered selection for uncontrolled usage.                                                         |
| `onValuesChange`    | `(values: readonly string[]) => void`                  | —                         | Receives the complete next selection in stable order.                                                     |
| `filterable`        | `boolean`                                              | `true`                    | Shows the labeled filter input.                                                                           |
| `filterMode`        | `'client' \| 'external'`                               | `'client'`                | Applies local matching or renders consumer-supplied results without filtering again.                      |
| `query`             | `string`                                               | —                         | Controlled query.                                                                                         |
| `defaultQuery`      | `string`                                               | `''`                      | Initial query for uncontrolled usage.                                                                     |
| `onQueryChange`     | `(query: string) => void`                              | —                         | Reports every query change.                                                                               |
| `filterOption`      | `(option: FilterableOption, query: string) => boolean` | label substring matching  | Custom client-side policy for active queries; invalid when `filterMode="external"`.                       |
| `filterLabel`       | `string`                                               | `'Filter options'`        | Non-empty visible accessible label for the search input.                                                  |
| `filterPlaceholder` | `string`                                               | —                         | Supplemental placeholder; not a replacement for `filterLabel`.                                            |
| `name`              | `string`                                               | —                         | Native form name used once for each selected ID.                                                          |
| `emptyMessage`      | `React.ReactNode`                                      | `'No options available.'` | Message for an empty supplied catalog.                                                                    |
| `noMatchesMessage`  | `React.ReactNode`                                      | `'No matches.'`           | Message for a client or external query with no results.                                                   |
| `disabled`          | `boolean`                                              | `false`                   | Disables the fieldset, filter, and all options.                                                           |
| `className`         | `string`                                               | —                         | Additional root fieldset classes.                                                                         |

Other standard fieldset attributes, including `id`, `form`, `aria-*`, and
`data-*`, are forwarded to the root. The component owns its children, so
`children` and `dangerouslySetInnerHTML` are not accepted. When `form` is
supplied, the fieldset, search input, checkboxes, and hidden submission inputs
all use that explicit form owner, including when the component is rendered
inside a different form.

Each `FilterableOption` requires a unique, non-empty string `id` and a concise
string `label`. `legend` and `filterLabel` accept meaningful, non-empty strings
so the group and filter always have accessible names. `description` and `meta`
accept non-interactive inline React content and are exposed as descriptions
rather than becoming part of the checkbox name. Empty labels and duplicate or
empty IDs throw a generic error instead of creating unnamed or ambiguous
selections or exposing identifier values.

Client mode uses trimmed, case-insensitive label substring matching unless an
active query and `filterOption` supply another policy. An empty or whitespace-only
query renders the full catalog without invoking `filterOption`. External mode
calls `onQueryChange` and renders `options` exactly as supplied, so the application
owns remote requests, loading, errors, authorization, and result replacement.
Supplying `filterOption` with external mode is rejected by the public type and at
runtime. An empty client catalog remains distinct from a query with no matches;
an empty externally supplied result set with a query is a no-match state.
Filtering never removes selected IDs that are hidden or absent from the current
options. The status includes the active query so equal-count result replacements
are announced, and selection counts and form values continue to include hidden
IDs. Use either `values` or `defaultValues`, and either `query` or `defaultQuery`,
independently according to where each piece of state belongs. Native form reset
restores uncontrolled defaults and reports the restored `defaultQuery` through
`onQueryChange` so external result owners can synchronize their result set.
Controlled query and selection props remain authoritative after reset.
Group-level validation such as "choose at least one" remains application-owned.

#### FilterableOptionList Accessibility

The component renders a native fieldset and legend, a visibly labeled search
input, a list of native checkboxes, and one polite atomic status. Tab moves
through the filter and enabled checkboxes in native order; Space toggles a
focused checkbox. Keep labels concise and put supporting content in
`description` or `meta`. Do not add listbox roles or custom arrow-key behavior.
When `name` is supplied, repeated hidden inputs submit every selected ID exactly
once, including IDs hidden by filtering or absent from external results.

`FilterableOptionList` produces meaningful initial server HTML, but its state,
effects, and input handlers require it to render beneath a client boundary in a
React Server Component framework. Keep controlled state, callbacks, and the
component together in that client module. When composing it with `FormGroup` and
other controls, place the entire `FormGroup` composition in the same client
module. A server-rendered `FormGroup` cannot inspect a client-reference proxy as
the registered composite control and may infer the wrong association. It does
not require `@pathableai/styles/js`.

### Input Props

`Input` wraps a native `<input>` with the `pathable-input` class and forwards standard input attributes.

| Prop         | Type                                    | Default | Description                                              |
| ------------ | --------------------------------------- | ------- | -------------------------------------------------------- |
| type         | `React.HTMLInputTypeAttribute`          | —       | Native input type, such as `text`, `email`, or `search`. |
| className    | `string`                                | —       | Additional CSS class names                               |
| value        | `string \| number \| readonly string[]` | —       | Controlled field value                                   |
| defaultValue | `string \| number \| readonly string[]` | —       | Initial uncontrolled field value                         |
| disabled     | `boolean`                               | —       | Prevents interaction and form submission                 |
| readOnly     | `boolean`                               | —       | Allows reading and selection without editing             |
| required     | `boolean`                               | —       | Enables native required-field validation                 |

Any other standard input attributes, including `id`, `name`, `placeholder`, `min`, `max`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<input>` element.

#### Input Accessibility

Provide a visible associated `<label>` or an appropriate ARIA label. When Input is composed directly with PathAble Label, Hint, or ErrorMessage inside a FormGroup, FormGroup supplies missing IDs and associations. Wire standalone or custom-wrapped compositions explicitly. Use `value` with `onChange` for controlled fields and `defaultValue` for uncontrolled fields.

### Search Props

`Search` renders a native search landmark with an associated search input and submit button. It applies the existing `pathable-search` contract and uses the package's `Input` and `Button` primitives. The search icon is a fixed decorative SVG and does not depend on the public Icon wrapper.

| Prop        | Type                     | Default     | Description                                                                                  |
| ----------- | ------------------------ | ----------- | -------------------------------------------------------------------------------------------- |
| size        | `'default' \| 'big'`     | `'default'` | Selects the icon-button treatment or the big treatment with a visible button label.          |
| label       | `React.ReactNode`        | required    | Accessible label associated with the native search input.                                    |
| buttonLabel | `React.ReactNode`        | `'Search'`  | Accessible submit action label; visually hidden at the default size and visible in big mode. |
| inputProps  | `SearchInputProps`       | `{}`        | Native search input attributes other than `type`, which is always `search`.                  |
| className   | `string`                 | —           | Additional class names appended after the PathAble search classes.                           |
| onSubmit    | `React.FormEventHandler` | —           | Native form submit handler; the wrapper does not prevent default submission.                 |

Any other standard form attributes, including `id`, `action`, `method`, `target`, `aria-*`, `data-*`, and event handlers, are forwarded to the root `<form role="search">`. `inputProps` forwards native input attributes such as `name`, `placeholder`, `value`, `defaultValue`, `onChange`, `disabled`, `required`, `aria-*`, and `data-*`.

#### Search Accessibility

Use a specific `label` that describes what content is searched. The wrapper associates that label with the searchbox, hides the decorative SVG from assistive technology, and keeps `buttonLabel` available as the submit button's accessible name in both sizes. Big mode shows that label at wider viewports and follows the owning responsive search contract by collapsing to the named icon button on small viewports. The input and button retain native keyboard and submission behavior: Enter in the searchbox or activation of the submit button submits the form once.

Search does not own the query, results, validation, request, or keyboard routing. Use controlled input attributes when the application owns the query, or native `defaultValue` for an uncontrolled field. A disabled search input remains disabled according to native behavior; disable or remove the submit action at the application level only when that action is also unavailable.

### Form Props

`Form` wraps a native `<form>` with the `pathable-form` class and forwards standard form attributes. Use it for short, linear forms that benefit from the USWDS form measure. Use `FormStack` instead for wider multi-field or multi-section layouts.

| Prop       | Type                                                  | Default | Description                                                                   |
| ---------- | ----------------------------------------------------- | ------- | ----------------------------------------------------------------------------- |
| children   | `React.ReactNode`                                     | —       | Labeled form controls and submit or other form actions.                       |
| className  | `string`                                              | —       | Additional class names appended after `pathable-form`.                        |
| action     | `React.FormHTMLAttributes<HTMLFormElement>['action']` | —       | Native submission URL or React form action.                                   |
| method     | `React.FormHTMLAttributes<HTMLFormElement>['method']` | `'get'` | Native browser submission method.                                             |
| noValidate | `boolean`                                             | —       | Disables native constraint validation; provide an equivalent accessible flow. |

Any other standard form attributes, including `id`, `encType`, `target`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<form>` element.

#### Form Accessibility

Use a visible heading with `aria-labelledby` or an appropriate `aria-label` when the form needs an accessible name. Give every contained control an accessible label and provide a clearly labeled submit action. Do not nest forms. Form does not manage control state, validation, submission requests, or server responses.

### FormStack Props

`FormStack` renders a native `<form>` by default with `pathable-stack` and `pathable-form-stack`. It provides consistent vertical spacing for multi-field forms and lets PathAble inputs, selects, and textareas use the available form-column width without per-control sizing props.

| Prop      | Type                           | Default  | Description                                                                 |
| --------- | ------------------------------ | -------- | --------------------------------------------------------------------------- |
| children  | `React.ReactNode`              | —        | Form groups, fieldsets, form rows, and form actions.                        |
| gap       | `'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'`   | Vertical spacing between direct children.                                   |
| maxWidth  | `'tablet' \| 'desktop'`        | —        | Optional maximum width; omission uses the available container width.        |
| as        | `React.ElementType`            | `'form'` | Root element; use `div` only when composing inside an existing native form. |
| className | `string`                       | —        | Additional classes appended after the FormStack classes.                    |

Any other standard form attributes, including `id`, `action`, `method`, `aria-*`, `data-*`, and event handlers, are forwarded to the root element.

Use `Form` and `FormStack` as alternative form roots; do not nest them. When an existing form already owns submission, render `FormStack` with `as="div"`. An explicit `maxWidth` prop on an individual control overrides FormStack's automatic control expansion.

#### FormStack Accessibility

Give the form an accessible name when needed, preserve each control's label and description associations, and provide a clearly labeled submit action. FormStack owns layout only; it does not manage field state, validation, submission requests, or server responses.

### OptionalFormSection Props

`OptionalFormSection` progressively discloses optional form fields while keeping
its child controls mounted. Use it to shorten forms without clearing, disabling,
or removing successful controls from submission. Use `Accordion` for general
page-content disclosures and `Fieldset` when related controls need one group
name.

```tsx
<OptionalFormSection
  heading="Additional contact details"
  headingLevel={3}
  defaultExpanded={false}
>
  <FormGroup>
    <Label>Alternate email</Label>
    <Input name="alternateEmail" type="email" />
  </FormGroup>
</OptionalFormSection>
```

Use controlled state when the application needs to coordinate expansion:

```tsx
import { useState } from 'react'

function ControlledOptionalSection() {
  const [expanded, setExpanded] = useState(false)

  return (
    <OptionalFormSection
      heading="Additional contact details"
      headingLevel={3}
      expanded={expanded}
      onExpandedChange={setExpanded}
    >
      <FormGroup>
        <Label>Alternate email</Label>
        <Input name="alternateEmail" type="email" />
      </FormGroup>
    </OptionalFormSection>
  )
}
```

| Prop               | Type                          | Default | Description                                                        |
| ------------------ | ----------------------------- | ------- | ------------------------------------------------------------------ |
| `heading`          | `string`                      | —       | Required non-empty visible heading and disclosure name.            |
| `headingLevel`     | `2 \| 3 \| 4 \| 5 \| 6`       | —       | Required level matching the surrounding document hierarchy.        |
| `children`         | `React.ReactNode`             | —       | Form controls or supporting optional content.                      |
| `expanded`         | `boolean`                     | —       | Consumer-owned expanded state.                                     |
| `defaultExpanded`  | `boolean`                     | `false` | Initial state when expansion is internally owned.                  |
| `onExpandedChange` | `(expanded: boolean) => void` | —       | Reports the requested next state after native button activation.   |
| `className`        | `string`                      | —       | Additional classes appended after the shared component root class. |

Other standard `<div>` attributes, including `id`, `aria-*`, `data-*`, and
event handlers, are forwarded to the root. The root `id` does not replace the
component's hydration-stable button and content relationship IDs.

#### OptionalFormSection Accessibility

Choose `headingLevel` from the surrounding page hierarchy rather than for visual
size. The native button supports pointer, Enter, and Space activation, retains
focus when toggled, and never submits its containing form. Collapsed content is
hidden from presentation and keyboard navigation but remains mounted, so nested
field values and component state survive toggles and successful fields still
submit while collapsed.

Applications own validation. Expand a collapsed section before directing a
person to an invalid nested field; the component does not inspect validity,
clear values, disable controls, or move focus. `OptionalFormSection` has no
disabled or animated mode. It owns disclosure state and event handling, so place
it below a client boundary in React Server Component applications; its initial
server HTML remains meaningful and hydration-stable. The component supports the
package's supported React version.

### FormGroup Props

`FormGroup` wraps a native `<div>` with the `pathable-form-group` class, forwards standard div attributes, and supplies accessible associations for one supported PathAble control.

| Prop      | Type              | Default | Description                                                  |
| --------- | ----------------- | ------- | ------------------------------------------------------------ |
| children  | `React.ReactNode` | —       | Label, form control, and related hint or validation content. |
| className | `string`          | —       | Additional class names appended after `pathable-form-group`. |
| id        | `string`          | —       | Optional native div ID.                                      |

Any other standard div attributes, including `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<div>` element.

#### FormGroup Accessibility

Compose one `Input`, `Select`, `Textarea`, or `Range` directly with one `Label` and any `Hint` or `ErrorMessage` children. FormGroup generates hydration-stable IDs when needed, connects the Label through `htmlFor`, and lists Hint and ErrorMessage IDs in `aria-describedby` source order. Fragment children are supported. Generated IDs are implementation details and should not be used as durable selectors.

Explicit non-empty control IDs, Label `htmlFor`, and description IDs are preserved, as are control ARIA attributes. A non-empty `aria-labelledby` opts out of automatic Label wiring. An explicit `aria-describedby`, including an empty string, opts out of automatic description wiring; other ARIA attributes do not disable the remaining defaults. FormGroup replaces missing, empty, or invalid association IDs so generated relationships remain usable. It does not infer `aria-invalid`, `role="alert"`, validation state, or announcement timing.

Automatic wiring is disabled when a FormGroup contains more than one direct field control, including a supported control mixed with a native or PathAble composite control. More than one direct Label is left unchanged, while Hint and ErrorMessage wiring can still apply to the single PathAble control. FormGroup does not wire native elements, custom wrappers, or composite controls such as Checkbox, Radio, ComboBox, DatePicker, or DateRangePicker. Wire those compositions explicitly. FormGroup does not create a semantic group or group name; use `Fieldset` when related controls need a shared name.

### Hint Props

`Hint` wraps a native `<span>` with the `pathable-hint` class and forwards standard span attributes.

| Prop      | Type              | Default | Description                                                       |
| --------- | ----------------- | ------- | ----------------------------------------------------------------- |
| children  | `React.ReactNode` | —       | Supplemental guidance for completing the associated form control. |
| id        | `string`          | —       | Explicit identifier; FormGroup supplies one when needed.          |
| className | `string`          | —       | Additional class names appended after `pathable-hint`.            |

Any other standard span attributes, including `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<span>` element.

#### Hint Accessibility

Keep guidance concise and specific. FormGroup connects a direct Hint to its supported control automatically. Give standalone or custom-wrapped hints an `id` and connect them with `aria-describedby`. Use ErrorMessage for validation recovery guidance and do not use Hint as an announcement or general status message.

### Label Props

`Label` wraps a native `<label>` with the `pathable-label` class and forwards standard label attributes.

| Prop      | Type              | Default | Description                                                        |
| --------- | ----------------- | ------- | ------------------------------------------------------------------ |
| children  | `React.ReactNode` | —       | Visible text or inline content naming the associated form control. |
| htmlFor   | `string`          | —       | Explicit control ID; FormGroup supplies it when omitted.           |
| className | `string`          | —       | Additional CSS class names appended after `pathable-label`.        |

Any other standard label attributes, including `id`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<label>` element.

#### Label Accessibility

Give each form control an accessible name with a visible `Label`. FormGroup supplies the matching `htmlFor`/`id` pair for one direct supported control; standalone and custom-wrapped compositions require an explicit pair or a control placed inside the label. Use `aria-describedby` for supporting hints or validation messages rather than putting all instructions in the label.

### Textarea Props

`Textarea` wraps a native `<textarea>` with the `pathable-textarea` class and forwards standard textarea attributes.

| Prop         | Type                                    | Default | Description                                  |
| ------------ | --------------------------------------- | ------- | -------------------------------------------- |
| className    | `string`                                | —       | Additional CSS class names                   |
| rows         | `number`                                | —       | Visible number of text rows                  |
| cols         | `number`                                | —       | Visible number of character columns          |
| value        | `string \| number \| readonly string[]` | —       | Controlled field value                       |
| defaultValue | `string \| number \| readonly string[]` | —       | Initial uncontrolled field value             |
| disabled     | `boolean`                               | —       | Prevents interaction and form submission     |
| readOnly     | `boolean`                               | —       | Allows reading and selection without editing |

Any other standard textarea attributes, including `id`, `name`, `placeholder`, `required`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<textarea>` element.

#### Textarea Accessibility

Provide a visible associated `<label>` or an appropriate ARIA label. FormGroup supplies missing Label and description associations for direct Textarea compositions; wire standalone or custom-wrapped compositions explicitly. Use `value` with `onChange` for controlled fields and `defaultValue` for uncontrolled fields.

### Skipnav Props

`Skipnav` wraps a native `<a>` with the `pathable-skipnav` class. It is intended for bypassing repeated navigation and moving keyboard users directly to the page's main content.

| Prop      | Type              | Default | Description                                                   |
| --------- | ----------------- | ------- | ------------------------------------------------------------- |
| children  | `React.ReactNode` | —       | Visible text describing the main content destination.         |
| href      | `string`          | —       | Fragment or URL for the main content target.                  |
| className | `string`          | —       | Additional CSS class names appended after `pathable-skipnav`. |

Any other standard anchor attributes, including `id`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<a>` element.

#### Skipnav Accessibility

Place Skipnav near the beginning of the page or application shell. Point `href` to a unique `id` on the page's main content landmark, for example `<main id="main-content">`. Provide meaningful link text and keep the target landmark present in the rendered page.

### SrOnly Props

`SrOnly` renders text that is hidden visually but still read by screen readers. It wraps a native `<span>` with the `pathable-sr-only` class.

| Prop      | Type                                                    | Default  | Description                                                   |
| --------- | ------------------------------------------------------- | -------- | ------------------------------------------------------------- |
| children  | `React.ReactNode`                                       | —        | The hidden text.                                              |
| as        | `'span' \| 'p' \| 'h2' \| 'h3' \| 'h4' \| 'h5' \| 'h6'` | `'span'` | The element to render. Only non-focusable text elements.      |
| className | `string`                                                | —        | Additional CSS class names appended after `pathable-sr-only`. |

Any other standard attributes, including `id`, `aria-*`, `data-*`, and event handlers, are forwarded to the rendered element. `tabIndex`, `autoFocus` and `contentEditable` are not accepted, because they would make the hidden element focusable.

```tsx
<a href="/participants/42/edit">
  Edit<SrOnly> Jordan Lee's profile</SrOnly>
</a>

<section aria-labelledby="upcoming-sessions">
  <SrOnly as="h2" id="upcoming-sessions">
    Upcoming sessions
  </SrOnly>
  <p>Three sessions are booked for this week.</p>
</section>
```

#### SrOnly Accessibility

Use SrOnly for context sighted users get from the layout: the row name after repeated "Edit" links, status text beside an indicator hidden from assistive technology, or a heading for a region whose purpose is clear visually. Start hidden text with a space when it continues a visible phrase. Do not put links, buttons or other focusable content inside, because it stays hidden when focused; use `Skipnav` for a skip link. Hidden text must agree with what the page shows.

### Select Props

`Select` wraps a native `<select>` with the `pathable-select` class and forwards standard select attributes.

| Prop         | Type                                    | Default | Description                              |
| ------------ | --------------------------------------- | ------- | ---------------------------------------- |
| children     | `React.ReactNode`                       | —       | Native `<option>` elements               |
| className    | `string`                                | —       | Additional CSS class names               |
| multiple     | `boolean`                               | —       | Allows selecting multiple options        |
| size         | `number`                                | —       | Number of visible options                |
| value        | `string \| number \| readonly string[]` | —       | Controlled field value                   |
| defaultValue | `string \| number \| readonly string[]` | —       | Initial uncontrolled field value         |
| disabled     | `boolean`                               | —       | Prevents interaction and form submission |
| required     | `boolean`                               | —       | Enables native required-field validation |

Any other standard select attributes, including `id`, `name`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<select>` element.

#### Select Accessibility

Provide a visible associated `<label>` or an appropriate ARIA label. FormGroup supplies missing Label and description associations for direct Select compositions; wire standalone or custom-wrapped compositions explicitly. For required fields, provide a prompt option with an empty value rather than treating instructional text as a valid selection.

### Fieldset Props

`Fieldset` wraps a native `<fieldset>` with the `pathable-fieldset` class and forwards standard fieldset attributes.

| Prop      | Type              | Default | Description                                                     |
| --------- | ----------------- | ------- | --------------------------------------------------------------- |
| children  | `React.ReactNode` | —       | Related form controls with a meaningful first-child `<legend>`. |
| className | `string`          | —       | Additional class names appended after `pathable-fieldset`.      |
| disabled  | `boolean`         | —       | Disables descendant form controls through native behavior.      |
| name      | `string`          | —       | Optional native fieldset name.                                  |

Any other standard fieldset attributes, including `id`, `form`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<fieldset>` element.

#### Fieldset Accessibility

Use a meaningful `<legend>` as the first child so assistive technology can identify the group. Use Fieldset for related controls, not as a generic layout container. Disabled Fieldset descendants follow native browser behavior.

### ErrorMessage Props

`ErrorMessage` wraps a native `<span>` with the `pathable-error-message` class and forwards standard span attributes. It does not automatically set `role="alert"` or manage validation state.

| Prop      | Type                               | Default  | Description                                                             |
| --------- | ---------------------------------- | -------- | ----------------------------------------------------------------------- |
| children  | `React.ReactNode`                  | required | Human-readable recovery guidance                                        |
| className | `string`                           | —        | Additional CSS class names appended after `pathable-error-message`      |
| id        | `string`                           | —        | Explicit identifier; FormGroup supplies one when needed                 |
| role      | `string`                           | —        | Optional consumer-selected role, such as `alert` or `status`            |
| aria-live | `'off' \| 'polite' \| 'assertive'` | —        | Optional live-region behavior selected by the consuming validation flow |

Any other standard span attributes, including `aria-*`, `data-*`, and event handlers, are forwarded to the underlying `<span>` element.

#### ErrorMessage Accessibility

Provide specific recovery guidance. FormGroup associates a direct ErrorMessage with its supported control automatically; wire standalone or custom-wrapped messages explicitly. Use `aria-invalid="true"` on the associated control when application validation identifies an error. Choose `role="alert"` or `aria-live` only when the validation flow should announce the message immediately.

### Radio Props

`Radio` renders a native `<input type="radio">` inside a PathAble label structure. It forwards native radio attributes while applying the PathAble input, label, and optional description classes.

| Prop           | Type              | Default  | Description                                           |
| -------------- | ----------------- | -------- | ----------------------------------------------------- |
| children       | `React.ReactNode` | required | Visible radio label and accessible name               |
| description    | `React.ReactNode` | —        | Optional supporting content rendered inside the label |
| className      | `string`          | —        | Additional classes appended to the root label         |
| checked        | `boolean`         | —        | Controlled selected state; use with `onChange`        |
| defaultChecked | `boolean`         | —        | Initial selected state for an uncontrolled radio      |
| disabled       | `boolean`         | —        | Prevents interaction and form submission              |
| required       | `boolean`         | —        | Enables native required-field validation              |
| name           | `string`          | —        | Native group name shared by mutually exclusive radios |
| value          | `string`          | —        | Native value submitted when selected                  |

Any other supported native input attributes, including `id`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying radio input. The wrapper does not manage selected state, validation, or submission.

The wrapper exposes the default radio contract only. The `pathable-radio--tile` modifier is not exposed because it is not implemented by the owning stylesheet contract. For related choices, compose Radio instances inside a native `<fieldset>` with a `<legend>` and give every option the same `name`.

#### Radio Accessibility

The required `children` content supplies the visible label through a native `<label>`. Use `aria-describedby` to associate external hints or validation messages, and use `aria-invalid` when application validation identifies an error. Native arrow-key navigation is preserved for radios that share a `name`.

### Range Props

`Range` wraps a native `<input type="range">` with the `pathable-range` class. It forwards supported native input attributes while fixing `type` to `range`; it does not render a label, displayed value, tick labels, or application state.

| Prop           | Type               | Default | Description                                                                  |
| -------------- | ------------------ | ------- | ---------------------------------------------------------------------------- |
| min            | `number \| string` | `0`     | Inclusive native lower bound.                                                |
| max            | `number \| string` | `100`   | Inclusive native upper bound.                                                |
| step           | `number \| string` | `1`     | Native increment between valid values.                                       |
| value          | `string \| number` | —       | Controlled current value; use with `onChange`.                               |
| defaultValue   | `string \| number` | —       | Initial value for an uncontrolled slider.                                    |
| disabled       | `boolean`          | —       | Prevents pointer and keyboard interaction and excludes the field from forms. |
| name           | `string`           | —       | Native form field name.                                                      |
| className      | `string`           | —       | Additional class names appended after `pathable-range`.                      |
| aria-valuetext | `string`           | —       | Human-readable value when the numeric value alone is insufficient.           |

Any other supported native range input attributes, including `id`, `form`, `list`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying input. The wrapper does not clamp, normalize, format, or announce values; those behaviors remain native or consumer-owned.

#### Range Accessibility

Provide a visible associated `Label` whenever possible. FormGroup supplies missing Label and description associations for direct Range compositions; wire standalone or custom-wrapped compositions explicitly. Show the current value when users need precision. Use `aria-valuetext` for units or qualitative meanings, such as `45 minutes` or `moderate`, while keeping the numeric `value`, `min`, `max`, and `step` coherent. Avoid repeating the same value through both `aria-describedby` and `aria-valuetext`. Native arrow keys and Home/End behavior are preserved.

### Checkbox Props

`Checkbox` renders a native `<input type="checkbox">` inside a PathAble label structure. It forwards native checkbox attributes while applying the PathAble input, label, and optional description classes.

| Prop           | Type              | Default  | Description                                           |
| -------------- | ----------------- | -------- | ----------------------------------------------------- |
| children       | `React.ReactNode` | required | Visible checkbox label and accessible name            |
| description    | `React.ReactNode` | —        | Optional supporting content rendered inside the label |
| className      | `string`          | —        | Additional classes appended to the root label         |
| checked        | `boolean`         | —        | Controlled checked state; use with `onChange`         |
| defaultChecked | `boolean`         | —        | Initial checked state for an uncontrolled checkbox    |
| disabled       | `boolean`         | —        | Prevents interaction and form submission              |
| required       | `boolean`         | —        | Enables native required-field validation              |
| name           | `string`          | —        | Native form field name                                |
| value          | `string`          | —        | Native value submitted when checked                   |

Any other supported native input attributes, including `id`, `aria-*`, `data-*`, and event handlers, are forwarded to the underlying checkbox input. The wrapper does not manage checked state, validation, or submission.

The wrapper exposes the default checkbox contract only. The `pathable-checkbox--tile` modifier is not exposed because it is not implemented by the owning stylesheet contract. For related choices, compose Checkbox instances inside a native `<fieldset>` with a `<legend>`.

#### Checkbox Accessibility

The required `children` content supplies the visible label through a native `<label>`. Use `aria-describedby` to associate external hints or validation messages, and use `aria-invalid` when application validation identifies an error. Use a radio group instead when choices are mutually exclusive.

### Toast Props

`Toast` renders an individual transient notification using the existing `pathable-toast` classes. `ToastRegion` renders the stacking container that positions and spaces multiple toasts. Neither component owns visibility, queuing, auto-dismiss timers, or application state.

#### ToastRegion Props

| Prop      | Type              | Default | Description                                                 |
| --------- | ----------------- | ------- | ----------------------------------------------------------- |
| children  | `React.ReactNode` | —       | One or more Toast instances rendered in the stacking region |
| className | `string`          | —       | Additional classes appended after `pathable-toast__region`  |

Any other standard `<div>` attributes, including `id`, `aria-*`, `data-*`, `style`, and event handlers, are forwarded to the region.

#### Toast Props

| Prop         | Type                                                        | Default           | Description                                                                                  |
| ------------ | ----------------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------- |
| variant      | `'info' \| 'progress' \| 'success' \| 'warning' \| 'error'` | `'info'`          | Notification context and matching PathAble modifier class.                                   |
| message      | `React.ReactNode`                                           | required          | Concise notification content rendered in the message region.                                 |
| icon         | `React.ReactElement`                                        | —                 | Optional decorative icon. It receives the toast icon class and `aria-hidden="true"`.         |
| action       | `React.ReactElement`                                        | —                 | Optional link or button. It must accept `className` so the action class can be merged.       |
| dismissible  | `boolean`                                                   | `false`           | Adds the dismiss button and `pathable-toast--dismissible` modifier.                          |
| dismissLabel | `string`                                                    | `'Dismiss'`       | Accessible label for the dismiss button.                                                     |
| onDismiss    | `React.MouseEventHandler<HTMLButtonElement>`                | —                 | Called when the consumer activates dismiss; removing the toast remains consumer-owned.       |
| role         | `'status' \| 'alert'`                                       | variant-dependent | Live-region urgency. Info/progress/success default to `status`; warning/error default alert. |
| className    | `string`                                                    | —                 | Additional classes appended after the PathAble toast classes.                                |

Any other standard `<div>` attributes, including `id`, `aria-*`, `data-*`, `style`, and event handlers, are forwarded to the individual toast. The action receives `pathable-toast__action`; a supplied icon receives `pathable-toast__icon` and is forced decorative.

#### Toast Accessibility

Use `role="status"` for polite operational updates and `role="alert"` for urgent, time-sensitive messages. Toast derives that role from the variant by default but allows an explicit override. Give messages enough context to stand alone, keep icons decorative, provide a meaningful `dismissLabel`, and ensure action content describes what will happen. Consumers remain responsible for visibility timing, removal, queueing, focus policy, and announcements when a toast appears or is dismissed.

### Modal Props

`Modal` portals an accessible dialog into `document.body` with focus trapping, Escape close, scroll locking, and focus restoration. When `open` is `true`, React emits the styles-owned dual-class open shell (`wrapper → overlay → dialog`); when `open` is `false`, it renders `null`. Backdrop dimming and dialog centering come from `@pathableai/styles` via those classes — consumers must not add custom overlay or wrapper CSS.

| Prop                 | Type                                   | Default         | Description                                                                                                                          |
| -------------------- | -------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| open                 | `boolean`                              | —               | When `true`, portals the open presentation; when `false`, renders `null`.                                                            |
| onClose              | `() => void`                           | —               | Called on Escape, the close control, and consumer-driven actions; also on overlay click when `closeOnBackdropClick` is `true`.       |
| closeOnBackdropClick | `boolean`                              | `false`         | When `false` (default), the backdrop is visual-only. When `true`, overlay click calls `onClose`; dialog content clicks do not close. |
| title                | `React.ReactNode`                      | —               | Dialog accessible name source (required).                                                                                            |
| description          | `React.ReactNode`                      | —               | Optional body copy wired to `aria-describedby`.                                                                                      |
| children             | `React.ReactNode`                      | —               | Dialog body content.                                                                                                                 |
| footer               | `React.ReactNode`                      | —               | Optional footer region.                                                                                                              |
| closeLabel           | `string`                               | `'Close modal'` | Accessible name for the close control.                                                                                               |
| initialFocusRef      | `React.RefObject<HTMLElement \| null>` | —               | Optional initial focus override; defaults to the close control.                                                                      |
| className            | `string`                               | —               | Additional classes appended after `pathable-modal usa-modal` on the dialog.                                                          |

Any other standard `<div>` attributes, including `id`, `aria-*`, `data-*`, `style`, and event handlers, are forwarded to the **dialog** element (not the wrapper or overlay).

#### Modal open shell

When `open` is `true`, the portal tree is:

```text
.pathable-modal-wrapper.usa-modal-wrapper.is-visible
  └── .pathable-modal-overlay.usa-modal-overlay
        └── .pathable-modal.usa-modal[role=dialog] …
```

React applies both PathAble and USWDS companion classes on the wrapper and overlay. Do not invent consumer overlay CSS or a separate overlay wrapper — that risks double backdrops once the styles-owned shell is present.

#### Modal Accessibility

Keep focus inside the dialog while open; Escape and the close control call `onClose`. Provide a meaningful `title` and `closeLabel`. Prefer `closeOnBackdropClick={false}` (the default) unless product requirements need backdrop dismiss; when enabled, dialog content clicks still do not close.

### Communication Components

| Component     | Description                                                                                                                                                          | Props                                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Accordion     | Expandable disclosure panels with single or multiple selection. Supports controlled/uncontrolled expanded state and disabled items.                                  | `items`, `expandedIds`, `defaultExpandedIds`, `allowMultiple`, `onExpandedChange`                                        |
| Alert         | Status messages with info, success, warning, error, and emergency severity levels. Optional slim variant.                                                            | `status`, `slim`, `heading`, `children`, `role`                                                                          |
| Banner        | Official site banner with disclosure toggle. Controlled/uncontrolled expanded state.                                                                                 | `summary`, `children`, `expanded`, `defaultExpanded`, `onExpandedChange`                                                 |
| Modal         | Portal dialog with dual-class open shell (`wrapper → overlay → dialog`), focus trap, Escape close, scroll lock, and optional `closeOnBackdropClick` (default false). | `open`, `onClose`, `closeOnBackdropClick`, `title`, `description`, `children`, `footer`, `closeLabel`, `initialFocusRef` |
| Toast         | Transient feedback notification with five variants, optional action, and optional dismiss control.                                                                   | `variant`, `message`, `icon`, `action`, `dismissible`, `dismissLabel`, `role`                                            |
| ToastRegion   | Fixed stacking container for one or more Toast instances.                                                                                                            | `children`, `className`                                                                                                  |
| Loading       | Inline CSS-only loading indicator with optional status text and a large page-level treatment.                                                                        | `size`, `text`, `role`, `aria-live`                                                                                      |
| ProcessList   | Ordered list of process steps with headings and body content.                                                                                                        | `items` (array of `{id, heading, body}`)                                                                                 |
| SiteAlert     | Site-wide notifications. Supports default, info, and emergency statuses. Optional slim variant.                                                                      | `status`, `slim`, `heading`, `children`, `role`                                                                          |
| StepIndicator | Multi-step progress indicator with derived completed/current states. One-based current step validation.                                                              | `steps`, `currentStep`, `heading`                                                                                        |
| SummaryBox    | Key information callout box with optional heading.                                                                                                                   | `heading`, `children`                                                                                                    |

## Guidance

- See the `@pathableai/styles`
  [brand rules on GitHub](https://github.com/PathableAI-org/styles/blob/main/packages/styles/BRAND_RULES.md)
  for full color and typography guidance.
- See the shipped [agent guide](agent-guidance/pathable-react/SKILL.md) for
  operational rules intended for coding agents.
- Contributors can use the
  [Storybook standard on GitHub](https://github.com/PathableAI-org/styles/blob/main/STORYBOOK_STANDARD.md)
  for the story authoring checklist and PR requirements.

## Development

### Using className as Escape Hatch

When a desired utility from `@pathableai/styles` does not yet have a semantic
prop mapped in the resolver layer, consumers can use the standard `className`
prop directly with the CSS class name from the `@pathableai/styles` utility
catalog.

```tsx
// Direct className usage when no semantic prop exists:
<Card className="pathable-margin-y-4 pathable-border-2" />
```

Semantic props and `className` compose together. When both are used, the consumer `className` appears last in the class attribute, giving it the final say via CSS cascade.

```bash
# Build the package
pnpm build

# Start the standalone React Storybook (port 6007)
pnpm --filter @pathable/storybook-react storybook

# Start the main Storybook (port 6006) with React composition
pnpm --filter @pathable/storybook storybook
```

### Component inventory

This table is generated from the React source and the component pages' front
matter. Regenerate it with `pnpm inventory:react`; `pnpm check:react-inventory`
fails when it is stale. A row with no component page is a public export outside
the component catalog.

<!-- react-inventory:start -->

| Component                 | Visibility | Realises or used by                                              | CSS it imports                                                                |
| ------------------------- | ---------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `Icon`                    | public     | page `components/icon.md`, fixtures `fixtures/icon/`             | `css/icon.css`                                                                |
| `TextInput`               | public     | page `components/text-input.md`, fixtures `fixtures/text-input/` | `css/button.css`, `css/input.css`, `css/shared-input.css`, `css/textarea.css` |
| `ThemeProvider`           | public     | no component page                                                | none                                                                          |
| `FormFieldErrorMessage`   | internal   | used by `TextInput`                                              | `css/error-message.css`                                                       |
| `FormFieldFieldset`       | internal   | not yet used by a public component                               | `css/fieldset.css`                                                            |
| `FormFieldGroup`          | internal   | used by `TextInput`                                              | `css/form-group.css`                                                          |
| `FormFieldHint`           | internal   | used by `TextInput`                                              | `css/hint.css`                                                                |
| `FormFieldLabel`          | internal   | used by `TextInput`                                              | `css/label.css`                                                               |
| `FormFieldLegend`         | internal   | not yet used by a public component                               | `css/legend.css`                                                              |
| `FormFieldRequiredMarker` | internal   | not yet used by a public component                               | `css/hint.css`                                                                |

<!-- react-inventory:end -->

### Adding an official React component

Follow these rules when you add a React component for an official component.
The `TextInput` component is the pilot.

- Start from the component page in `components/` and its HTML fixtures, not
  from a legacy component.
- Give each page one public export in `src/components/<Name>/`, re-exported
  from `src/index.ts`. The component is server-safe: no `'use client'`, state,
  effects, context or event handlers of its own. `useId` is allowed.
- When a legacy component already occupies `src/components/<Name>/`, put the
  official component in `src/components/<Name>/official/` and leave the legacy
  files untouched. Deleting the legacy component moves the official one up.
- Keep internal parts, such as the form group, label, hint and error message
  in `src/internal/form-field/`, out of the public exports. A part may be
  built ahead of the component that will use it; the inventory lists it as not
  yet used by a public component. Each part imports its own per-component
  `@pathableai/styles/css/<module>.css`. A component and its parts import
  exactly the CSS modules their rendered markup needs, plus the modules the
  styles CSS manifest says those require.
- Write a `fixtures/<slug>/<state>.jsx` example for every `<state>.html`, using
  only the public API. The parity, server-safe and CSS coverage checks are
  `pnpm --filter @pathableai/fixtures check:react-parity`, `check:react-server`
  and `check:react-css`.
- Declare `react.export` and `react.props`, with descriptions, on the page. Add
  a `react: { prop, value }` binding to every variant value. The props check in
  the React build compares them with the built types.
- Put guidance that differs for React, such as consumer ownership the
  component takes over, in a `<!-- package: react -->` block beside a
  `<!-- package: styles -->` block. The installed styles page must not change.
- Regenerate the component inventory with `pnpm inventory:react`.
  `pnpm check:react-inventory` fails until you do.
- Record the change with a changeset, as the
  [changeset skill on GitHub](https://github.com/PathableAI-org/styles/blob/main/.agents/skills/changeset/SKILL.md)
  describes.
- To tell which official components already have a React component, look in
  `fixtures/`. A fixture folder with `.jsx` React examples is covered and gets
  a generated React page.

For the page and fixture rules, see the
[component pages guide](https://github.com/PathableAI-org/styles/blob/main/components/README.md)
and the
[fixtures guide](https://github.com/PathableAI-org/styles/blob/main/fixtures/README.md).

## Peer Dependencies

Supported React version: React 19, tested against the single version in the repository's lockfile.

- `react` ^19.0.0
- `react-dom` ^19.0.0

## License

Proprietary — PathAble
