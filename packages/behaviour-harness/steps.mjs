/**
 * Step matching: every step of a feature must match exactly one registry
 * pattern.
 */

import {
  CucumberExpression,
  ParameterType,
  ParameterTypeRegistry,
} from '@cucumber/cucumber-expressions'
import { featureSteps } from './parse.mjs'

/** The parameter type registry for `parameterTypes`, plus Cucumber's own. */
export function buildParameterRegistry(parameterTypes) {
  const registry = new ParameterTypeRegistry()
  for (const type of parameterTypes) {
    registry.defineParameterType(
      new ParameterType(
        type.name,
        type.regexp,
        String,
        (value) => value,
        true,
        false,
      ),
    )
  }
  return registry
}

/**
 * Compiles each registry pattern. Returns the expressions and a problem for
 * each pattern that does not compile.
 */
export function compilePatterns(patterns, parameterTypes) {
  const parameters = buildParameterRegistry(parameterTypes)
  const expressions = []
  const problems = []
  for (const pattern of patterns) {
    try {
      expressions.push({
        pattern,
        expression: new CucumberExpression(pattern, parameters),
      })
    } catch (error) {
      problems.push({
        message: `the pattern "${pattern}" is not a valid Cucumber expression: ${error.message}`,
      })
    }
  }
  return { expressions, problems }
}

/**
 * Checks each step of a feature against the registry patterns.
 *
 * @returns {{ problems: any[], examples: { name: string, line: number }[] }}
 *   The problems, and the `{example}` arguments the steps name.
 */
export function checkSteps(feature, file, registry, parameterTypes) {
  const { expressions } = compilePatterns(
    registry.map((entry) => entry.pattern),
    parameterTypes,
  )
  const problems = []
  const examples = []
  for (const step of featureSteps(feature)) {
    const matches = expressions
      .map(({ pattern, expression }) => ({
        pattern,
        args: expression.match(step.text),
      }))
      .filter((match) => match.args)
    if (matches.length === 0) {
      problems.push({
        file,
        line: step.line,
        message: `undefined step "${step.text}": it matches no registry entry`,
      })
    } else if (matches.length > 1) {
      problems.push({
        file,
        line: step.line,
        message: `ambiguous step "${step.text}": it matches ${matches
          .map((match) => `"${match.pattern}"`)
          .join(' and ')}`,
      })
    } else {
      for (const arg of matches[0].args) {
        if (arg.parameterType.name === 'example') {
          examples.push({ name: arg.getValue(null), line: step.line })
        }
      }
    }
  }
  return { problems, examples }
}
