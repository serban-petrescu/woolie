export const LESSON_KINDS = ['skill', 'memory'] as const;
// Seeds are only ever active, superseded, or retired; proposed, rejected, and withdrawn exist only for learned
// lessons. A human rejects a proposal; the turns of its thread withdraw it.
export const LESSON_STATUSES = ['proposed', 'active', 'rejected', 'withdrawn', 'superseded', 'retired'] as const;
// The statuses `wai lesson ls` filters by: what a turn needs to avoid proposing something twice.
export const LEARNED_LESSON_STATUSES = ['proposed', 'active', 'rejected', 'withdrawn'] as const;

// Pi's skill naming rule, so a lesson's name is also a valid skill directory and command name.
export const LESSON_NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const LESSON_NAME_MAX_LENGTH = 64;
export const LESSON_DESCRIPTION_MAX_LENGTH = 1024;
export const LESSON_BODY_MAX_LENGTH = 32_000;

// Memories are listed by title in every turn's system prompt, so their total size is what the prompt pays for.
export const MEMORY_INDEX_MAX_ENTRIES = 60;
