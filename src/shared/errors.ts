/** Error constructors shared by Host and Client. */

import type { CommandResult, TaskwallError, TaskwallErrorCode } from './types.ts'

export function taskwallError(
  code: TaskwallErrorCode,
  message: string,
  details?: Record<string, unknown>,
): TaskwallError {
  return details === undefined ? { code, message } : { code, message, details }
}

export function failed(code: TaskwallErrorCode, message: string, details?: Record<string, unknown>): CommandResult {
  return { ok: false, error: taskwallError(code, message, details) }
}
