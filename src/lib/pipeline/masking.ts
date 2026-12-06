export interface MaskResult {
  maskedText: string;
  contactPresent: boolean;
}

const PHONE_REGEX =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}\b/g;

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Matches common caller prefixes or self-introduced names:
// e.g. "Rajesh Kumar (+91...):", "My name is Priya Sharma", "mera naam Suresh hai", "amar naam Debashis", "From: Dr. Kavita Roy"
const INTRO_NAME_REGEX =
  /\b(my name is|i am|this is|mera naam|naam|amar naam|from|caller|contact)\s*:?\s+((?:Dr\.?\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/gi;

const PREFIX_CALLER_REGEX =
  /^((?:Dr\.?\s+)?[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})(\s*\([^)]*\)\s*:)/;

function maskToken(val: string): string {
  const digits = val.replace(/\D/g, '');
  if (digits.length < 7) return val;
  if (val.trim().startsWith('+91') && digits.length >= 12) {
    const local = digits.slice(-10);
    return `+91 ${local.slice(0, 2)}••••••${local.slice(-2)}`;
  }
  const first = digits.slice(0, 2);
  const last = digits.slice(-2);
  const middle = '•'.repeat(Math.max(4, digits.length - 4));
  return `${first}${middle}${last}`;
}

function maskPersonName(name: string): string {
  const trimmed = name.trim();
  const drMatch = trimmed.match(/^(Dr\.?\s+)(.+)$/i);
  if (drMatch) {
    const rest = drMatch[2].trim();
    return `${drMatch[1]}${rest.charAt(0).toUpperCase()}••••`;
  }
  return `${trimmed.charAt(0).toUpperCase()}••••`;
}

export function maskPII(rawText: string): MaskResult {
  let contactPresent = false;

  // First check phone numbers
  let masked = rawText.replace(PHONE_REGEX, (match) => {
    const digits = match.replace(/\D/g, '');
    // Avoid masking short numbers like "3 people", "11kV", "5ft", "2026", "999"
    if (digits.length < 7) return match;
    contactPresent = true;
    return maskToken(match);
  });

  // Mask emails
  masked = masked.replace(EMAIL_REGEX, (match) => {
    contactPresent = true;
    const parts = match.split('@');
    return `${parts[0].charAt(0)}•••@••••`;
  });

  // Mask leading "Name (+91...):" pattern
  masked = masked.replace(PREFIX_CALLER_REGEX, (_full, name: string, rest: string) => {
    contactPresent = true;
    return `${maskPersonName(name)}${rest}`;
  });

  // Mask self-introduced names
  const nonNameStopwords = new Set([
    'trapped',
    'stranded',
    'calling',
    'stuck',
    'injured',
    'diabetic',
    'pregnant',
    'here',
    'critical',
    'urgent',
    'help',
    'inside',
    'water',
  ]);

  masked = masked.replace(INTRO_NAME_REGEX, (full, prefix: string, name: string) => {
    const firstWord = name.trim().split(/\s+/)[0].toLowerCase();
    if (nonNameStopwords.has(firstWord)) {
      return full;
    }
    contactPresent = true;
    return `${prefix} ${maskPersonName(name)}`;
  });

  return { maskedText: masked, contactPresent };
}
