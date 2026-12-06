/**
 * Validates ?next= redirect targets to prevent open redirects.
 * Only allows internal relative paths starting with a single "/".
 */
export function sanitizeNextPath(
  nextParam: string | null | undefined,
  fallback = '/admin'
): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback;
  if (/[\r\n]/.test(trimmed) || trimmed.includes('://')) return fallback;
  return trimmed;
}
