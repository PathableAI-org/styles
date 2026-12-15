/**
 * Parsing and linting of behaviour specifications: Gherkin feature files.
 */

import {
  AstBuilder,
  GherkinClassicTokenMatcher,
  Parser,
} from '@cucumber/gherkin'
import { IdGenerator } from '@cucumber/messages'

/**
 * @typedef {{ file?: string, line?: number, message: string }} Problem
 */

/**
 * Parses Gherkin text. Returns the document, or the parse errors as problems.
 *
 * @param {string} text
 * @param {string} [file]
 * @returns {{ document?: any, problems: Problem[] }}
 */
export function parseFeature(text, file) {
  try {
    const parser = new Parser(
      new AstBuilder(IdGenerator.uuid()),
      new GherkinClassicTokenMatcher(),
    )
    return { document: parser.parse(text), problems: [] }
  } catch (error) {
    const errors = error.errors ?? [error]
    return {
      problems: errors.map((each) => ({
        file,
        line: each.location?.line,
        message: `Gherkin parse error: ${String(each.message).split('\n')[0]}`,
      })),
    }
  }
}

/**
 * Every step of a feature, Background included, with its line.
 *
 * @param {any} feature
 * @returns {{ text: string, line: number }[]}
 */
export function featureSteps(feature) {
  const steps = []
  const visit = (children) => {
    for (const child of children) {
      if (child.rule) visit(child.rule.children)
      const holder = child.background ?? child.scenario
      for (const step of holder?.steps ?? []) {
        steps.push({ text: step.text, line: step.location.line })
      }
    }
  }
  visit(feature.children)
  return steps
}

/** The feature-level tags, as `{ name, line }`. */
export function featureTags(feature) {
  return feature.tags.map((tag) => ({
    name: tag.name,
    line: tag.location.line,
  }))
}

/**
 * Lints a parsed document: one Feature, no Scenario Outline or Examples, no
 * data tables.
 *
 * @param {any} document
 * @param {string} [file]
 * @returns {Problem[]}
 */
export function lintDocument(document, file) {
  if (!document.feature) {
    return [
      { file, message: 'the file holds no Feature; it needs exactly one' },
    ]
  }
  const problems = []
  const visit = (children) => {
    for (const child of children) {
      if (child.rule) visit(child.rule.children)
      const holder = child.background ?? child.scenario
      if (!holder) continue
      if (child.scenario && child.scenario.examples.length > 0) {
        problems.push({
          file,
          line: child.scenario.location.line,
          message: `"${child.scenario.name}" is a Scenario Outline with Examples; write one Scenario per case`,
        })
      }
      for (const step of holder.steps) {
        if (step.dataTable) {
          problems.push({
            file,
            line: step.dataTable.location.line,
            message: `the step "${step.text}" holds a data table; data tables are not allowed`,
          })
        }
      }
    }
  }
  visit(document.feature.children)
  return problems
}

/**
 * Parses and lints one feature file's text. A second Feature is a Gherkin
 * parse error, so it is reported by the parse step.
 *
 * @param {string} text
 * @param {string} [file]
 * @returns {{ document?: any, problems: Problem[] }}
 */
export function lintFeature(text, file) {
  const parsed = parseFeature(text, file)
  if (!parsed.document) return parsed
  return {
    document: parsed.document,
    problems: lintDocument(parsed.document, file),
  }
}
