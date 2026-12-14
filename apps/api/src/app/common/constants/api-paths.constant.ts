export const HEALTH_PATH = '/health';

// Every plane mounts under its own prefix; a path outside these is a 404 before any handler runs.
export const API_PLANE_PREFIXES = ['/v1', '/agent/v1'] as const;
