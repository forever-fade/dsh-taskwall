/** Shared limits and enums for TaskWall. Runtime code on both Host and Client imports this file. */

/** Wire protocol version. Bumped only on incompatible request/response changes. */
export const PROTOCOL_VERSION = 1

/** Stored file schema version. Bumped only on incompatible stored-data changes. */
export const SCHEMA_VERSION = 1

/** App marker written into every store file. */
export const APP_MARKER = 'dsh-taskwall'

export const MAX_TITLE_LENGTH = 200
export const MAX_NOTES_LENGTH = 5000
export const MAX_TASKS = 5000
/** RPC envelope cap; imports travel inside a JSON string, so this is larger than the store. */
export const MAX_REQUEST_BYTES = 24 * 1024 * 1024
/** Maximum accepted import payload before JSON parsing. */
export const MAX_IMPORT_BYTES = 8 * 1024 * 1024

export const TASK_COLORS = ['amber', 'rose', 'mint', 'blue', 'violet', 'slate'] as const
export const TASK_PHASES = ['board', 'archive', 'trash'] as const
export const ARCHIVE_REASONS = ['completed', 'cancelled'] as const

/** `YYYY-MM-DD`, the only date format accepted for task start/due dates. */
export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** UUID v4-shaped id check used by the Host. Loose enough for test fixtures. */
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
