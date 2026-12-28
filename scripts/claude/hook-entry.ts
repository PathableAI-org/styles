/**
 * The start of a Claude Code hook program: it reads standard input, loads the
 * hook's implementation and fails closed when that cannot be loaded.
 *
 * It imports no package, so that it still runs before `pnpm install`.
 */

/** What a hook says when its implementation cannot be loaded. */
export interface FailClosedMessages {
  /** The reason shown to the person, before the tool call runs. */
  readonly ask: (detail: string) => string
  /** Written to stderr as it is, after the tool call ran. */
  readonly stop: (detail: string) => string
}

interface HookProgram {
  /** Names the hook in the default messages. */
  readonly name: string
  readonly load: () => Promise<{
    readonly run: (input: string) => Promise<void>
  }>
  readonly messages?: FailClosedMessages
  /**
   * For a hook that crashes on input that is not JSON: such input ends the
   * program with exit code 1 before anything is loaded.
   */
  readonly requireJson?: boolean
}

const defaultMessages = (name: string): FailClosedMessages => ({
  ask: (detail) =>
    `The ${name} hook could not be loaded (${detail}), so this tool call was not checked. Run \`pnpm install\`, then approve the call only if it is safe unchecked.`,
  stop: (detail) =>
    `Stop: the ${name} hook could not be loaded (${detail}), so this tool call was not checked. Run \`pnpm install\`, tell the person, and ask them to review the working tree before you go on.\n`,
})

async function readStdin(): Promise<string> {
  const chunks: Array<Buffer> = []
  try {
    for await (const chunk of process.stdin) chunks.push(chunk as Buffer)
  } catch {
    return ''
  }
  // Not a `TextDecoder`, which would drop a leading byte order mark.
  return Buffer.concat(chunks).toString('utf8')
}

function eventName(input: string): unknown {
  try {
    return (JSON.parse(input) as { hook_event_name?: unknown } | null)
      ?.hook_event_name
  } catch {
    return undefined
  }
}

// A crash would exit 1, which Claude Code treats as non-blocking, so every
// tool call would go unchecked.
function failClosed(
  input: string,
  error: unknown,
  messages: FailClosedMessages,
): void {
  const detail =
    String((error as { message?: unknown } | null)?.message ?? error).split(
      '\n',
    )[0] ?? ''
  const event = eventName(input)
  if (event === 'PostToolUse' || event === 'PostToolUseFailure') {
    process.stderr.write(messages.stop(detail))
    process.exitCode = 2
    return
  }
  process.stdout.write(
    `${JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: messages.ask(detail),
      },
    })}\n`,
  )
}

/**
 * Runs a hook on this process's standard input. Only a failure to load is
 * caught: an error the hook throws while running is left to end the process.
 */
export async function runHookEntry({
  name,
  load,
  messages = defaultMessages(name),
  requireJson = false,
}: HookProgram): Promise<void> {
  const input = await readStdin()
  if (requireJson) JSON.parse(input)
  let hook
  try {
    hook = await load()
  } catch (error) {
    failClosed(input, error, messages)
    return
  }
  await hook.run(input)
}
