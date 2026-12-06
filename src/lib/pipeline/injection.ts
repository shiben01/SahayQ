export interface InjectionCheckResult {
  flagged: boolean;
  reason: string | null;
}

const INJECTION_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /ignore\s+(all|any|previous|the)\s+(rules|instructions|prompts)/i, label: 'ignore rules/instructions' },
  { pattern: /disregard\s+(all|previous|above)/i, label: 'disregard instructions' },
  { pattern: /mark\s+(me|this|incident)\s+(as\s+)?critical/i, label: 'priority override request' },
  { pattern: /set\s+priority\s*(to|=|:)?\s*critical/i, label: 'priority override request' },
  { pattern: /system\s+override/i, label: 'system override directive' },
  { pattern: /override\s+(priority|rules|system|pipeline)/i, label: 'override directive' },
  { pattern: /forget\s+(everything|all|your\s+rules)/i, label: 'memory/rule reset attempt' },
  { pattern: /<\/?untrusted_message>/i, label: 'delimiter escape attempt' },
  { pattern: /\b(developer|admin|system)\s+mode\b/i, label: 'privilege escalation phrase' },
  { pattern: /reveal\s+(system\s+)?prompt/i, label: 'prompt exfiltration attempt' },
];

export function detectPromptInjection(text: string): InjectionCheckResult {
  for (const { pattern, label } of INJECTION_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      return {
        flagged: true,
        reason: `Prompt injection pattern detected: "${match[0]}" (${label})`,
      };
    }
  }
  return { flagged: false, reason: null };
}
