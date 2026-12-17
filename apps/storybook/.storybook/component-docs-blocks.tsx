/**
 * Doc blocks for the generated component pages (apps/storybook/generated/,
 * written by scripts/component-docs).
 *
 * CodeTabs shows a fixture story's HTML verbatim. It comes from the story's
 * `parameters.componentDocs`, not from Storybook's generated snippet, so the
 * code shown is exactly what the tests check. The preview above it is the
 * fixture rendered with styles.css. When the story also carries a React
 * example (`componentDocs.react`), it is shown after the HTML, each under a
 * label, as plain Source blocks: no tabs or switch, and React is never
 * rendered live there. A React-only page's story (`componentDocs` has `react`
 * and no `html`) is rendered live with React by its generated stories file;
 * its code panel shows only the JSX, as one labelled Source block.
 *
 * PackageNote marks content that applies to one package only.
 */

import React from 'react'
import type { ReactNode } from 'react'
import { Source, useOf } from '@storybook/addon-docs/blocks'

type Sources = { html?: string; react?: string }

export function CodeTabs({ of }: { of: unknown }) {
  const resolved = useOf(of as Parameters<typeof useOf>[0], ['story'])
  const sources = (resolved.story.parameters as { componentDocs?: Sources })
    .componentDocs
  if (!sources) {
    throw new Error(
      `CodeTabs: story ${resolved.story.id} has no parameters.componentDocs`,
    )
  }
  if (sources.html === undefined) {
    if (sources.react === undefined) {
      throw new Error(
        `CodeTabs: story ${resolved.story.id} has neither componentDocs.html nor componentDocs.react`,
      )
    }
    return (
      <>
        <p style={labelStyle}>React (@pathableai/react)</p>
        <Source code={sources.react} language="jsx" dark />
      </>
    )
  }
  if (sources.react === undefined) {
    return <Source code={sources.html} language="html" dark />
  }
  return (
    <>
      <p style={labelStyle}>HTML</p>
      <Source code={sources.html} language="html" dark />
      <p style={labelStyle}>React (@pathableai/react)</p>
      <Source code={sources.react} language="jsx" dark />
    </>
  )
}

const labelStyle = { fontWeight: 700, margin: '1rem 0 0.25rem' }

const packageLabels = {
  styles: 'HTML and CSS (@pathableai/styles) only',
  react: 'React (@pathableai/react) only',
}

export function PackageNote({
  name,
  children,
}: {
  name: keyof typeof packageLabels
  children: ReactNode
}) {
  return (
    <div
      style={{
        borderLeft: '4px solid var(--pathable-color-bg)',
        margin: '1rem 0',
        paddingLeft: '1rem',
      }}
    >
      <p style={{ fontWeight: 700, margin: 0 }}>{packageLabels[name]}</p>
      {children}
    </div>
  )
}
