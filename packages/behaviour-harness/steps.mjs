/**
 * Step matching: every step of a feature must match exactly one registry
 * pattern.
 */

import {
  CucumberExpression,
  ParameterType,
  ParameterTypeRegistry,
} from '@cucumber/cucumber-expressions'
import {
  featureSteps,
  invariantScenarios,
} from '@pathableai/behaviour-specification'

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

/** The kind of each registry pattern, keyed by pattern. */
export function patternKinds(registry) {
  return new Map(registry.map((entry) => [entry.pattern, entry.kind]))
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

/**
 * Checks that each `@invariant` scenario only observes: an optional first
 * step `the {example} example`, which names the example (an invariant holds at
 * every width its example is walked, so no other `given` may), then steps of
 * kind `assertion`, and no Background with steps above it. A walk runs an
 * invariant's steps after every action, so an action or a second render there
 * would change the state it observes.
 *
 * @returns {any[]} The problems.
 */
export function checkInvariantSteps(feature, file, registry, parameterTypes) {
  const { expressions } = compilePatterns(
    registry.map((entry) => entry.pattern),
    parameterTypes,
  )
  const kinds = patternKinds(registry)
  const problems = []
  for (const invariant of invariantScenarios(feature)) {
    if (invariant.background) {
      problems.push({
        file,
        line: invariant.line,
        message: `the @invariant scenario "${invariant.name}" sits under a Background with steps; a walk does not run a Background, so name the example in the invariant's first step instead`,
      })
    }
    for (const [index, step] of invariant.steps.entries()) {
      const matches = expressions.filter(({ expression }) =>
        expression.match(step.text),
      )
      // Undefined and ambiguous steps are reported by checkSteps.
      if (matches.length !== 1) continue
      const kind = kinds.get(matches[0].pattern)
      const namesExample = matches[0].pattern === 'the {example} example'
      if (kind === 'assertion' || (namesExample && index === 0)) continue
      let message = `the @invariant scenario "${invariant.name}" uses the ${kind} step "${step.text}"; an invariant may only assert`
      if (kind === 'given') {
        message =
          index === 0
            ? `the @invariant scenario "${invariant.name}" uses the step "${step.text}", but an invariant holds at every width its example is walked, so it may name its example only with \`the {example} example\``
            : `the @invariant scenario "${invariant.name}" may name its example only in its first step`
      }
      problems.push({ file, line: step.line, message })
    }
  }
  return problems
}
