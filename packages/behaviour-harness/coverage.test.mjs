import assert from 'node:assert/strict'
import { test } from 'node:test'
import { packageOf, repositorySpecifications } from './check.mjs'
import {
  PACKAGES_WITHOUT_BEHAVIOUR_CODE,
  checkCoverage,
  checkTargetPackages,
  checkTargetsTagged,
  defineTarget,
} from './target.mjs'
import { targets } from './targets.mjs'

const render = async () => {}

const page = (implementations) => ({
  slug: 'synthetic',
  file: 'synthetic.md',
  data: { kind: 'component', implementations },
})

const interactive = { behaviour: 'interactive', visibility: 'public' }

const reactTarget = defineTarget({
  name: 'synthetic-react',
  package: '@pathableai/react',
  modules: ['packages/react/src/a.tsx'],
  examples: { A: render },
})

test('V-001: coverage fails a page whose interactive implementation in a package that ships behaviour code has no declared target', () => {
  const problems = checkCoverage(
    [
      {
        page: page({ react: interactive }),
        file: 'synthetic.feature',
        targets: [],
      },
    ],
    [reactTarget],
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /synthetic/)
  assert.match(problems[0].message, /@pathableai\/react/)
})

test('V-001: coverage fails when the declared target is not tagged by the specification', () => {
  const problems = checkCoverage(
    [
      {
        page: page({ react: interactive }),
        file: 'synthetic.feature',
        targets: ['reference'],
      },
    ],
    [reactTarget],
  )
  assert.equal(problems.length, 1)
})

test('V-001: coverage fails when the only tagged target belongs to another package', () => {
  const other = defineTarget({
    name: 'synthetic-other',
    package: '@pathableai/other',
    modules: ['packages/other/a.mjs'],
    examples: { A: render },
  })
  const problems = checkCoverage(
    [
      {
        page: page({ react: interactive }),
        file: 'synthetic.feature',
        targets: ['synthetic-other'],
      },
    ],
    [reactTarget, other],
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /@pathableai\/react/)
})

test('V-001: coverage passes when a tagged target declares the package', () => {
  const problems = checkCoverage(
    [
      {
        page: page({ react: interactive }),
        file: 'synthetic.feature',
        targets: ['synthetic-react'],
      },
    ],
    [reactTarget],
  )
  assert.deepEqual(problems, [])
})

test('V-001: coverage passes a page whose only interactive implementation without a target is in @pathableai/styles', () => {
  assert.ok(PACKAGES_WITHOUT_BEHAVIOUR_CODE.includes('@pathableai/styles'))
  const problems = checkCoverage(
    [
      {
        page: page({ styles: interactive }),
        file: 'synthetic.feature',
        targets: [],
      },
    ],
    [],
  )
  assert.deepEqual(problems, [])
})

test('V-001: the package check fails a target whose behaviour modules lie outside its declared package', () => {
  const owners = (path) =>
    path.startsWith('packages/react/') ? '@pathableai/react' : undefined
  const stray = defineTarget({
    name: 'stray',
    package: '@pathableai/react',
    modules: ['packages/react/src/a.tsx', 'packages/other/b.tsx'],
    examples: { A: render },
  })
  const problems = checkTargetPackages([stray], owners)
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /packages\/other\/b\.tsx/)
  assert.deepEqual(checkTargetPackages([reactTarget], owners), [])
})

test('V-001: defineTarget throws for a non-reference target with no package, and for a reference with one', () => {
  assert.throws(() =>
    defineTarget({ name: 'x', modules: ['a.mjs'], examples: { A: render } }),
  )
  assert.throws(() =>
    defineTarget({
      name: 'reference',
      package: '@pathableai/react',
      examples: { A: render },
    }),
  )
})

test('V-001: the real accordion has no coverage or ownership problems', () => {
  assert.deepEqual(
    checkTargetPackages(targets, (path) => packageOf(path)),
    [],
  )
  const specifications = repositorySpecifications()
  assert.ok(specifications.some(({ page: { slug } }) => slug === 'accordion'))
  assert.deepEqual(checkCoverage(specifications, targets), [])
})

test('a declared target tagged by no behaviour specification fails', () => {
  const problems = checkTargetsTagged(
    [{ page: page({}), file: 'synthetic.feature', targets: [] }],
    [reactTarget],
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /"synthetic-react"/)
  assert.match(problems[0].message, /tagged by no behaviour specification/)
})

test('every declared target tagged by a behaviour specification passes', () => {
  assert.deepEqual(
    checkTargetsTagged(
      [
        {
          page: page({}),
          file: 'synthetic.feature',
          targets: ['synthetic-react'],
        },
      ],
      [reactTarget],
    ),
    [],
  )
})
