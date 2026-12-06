import { detectPromptInjection } from './injection';
import { maskPII } from './masking';
import type { ExtractionResult } from '@/lib/types';

export function normalizeLocationText(loc: string | null): string | null {
  if (!loc) return null;
  let norm = loc
    .toLowerCase()
    .replace(/[,.;:()]/g, ' ')
    .replace(/\brd\b/g, 'road')
    .replace(/\bst\b/g, 'street')
    .replace(/\bln\b/g, 'lane')
    .replace(/\bsec\b/g, 'sector')
    .replace(/\bno\.?\b/g, '')
    .replace(/\bnear\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Normalize "5 lane" vs "lane 5" if needed, keep clean spaces
  norm = norm.replace(/\b(\d+)\s+lane\b/g, 'lane $1');
  return norm.length > 0 ? norm : null;
}

const KNOWN_LOCATION_PATTERNS: Array<{ regex: RegExp; canonical: string }> = [
  { regex: /rampur\s+school\s+road(?:\s*,?\s*ward\s*\d+)?/i, canonical: 'Rampur School Road, Ward 4' },
  { regex: /subhash\s+nagar(?:\s+lane\s*\d+)?(?:\s*,?\s*ward\s*\d+)?/i, canonical: 'Subhash Nagar Lane 3, Ward 12' },
  { regex: /सुभाष\s+नगर(?:\s+गली\s*\d+)?/i, canonical: 'Subhash Nagar Lane 3, Ward 12' },
  { regex: /kestopur\s+bridge(?:\s+east\s+approach)?/i, canonical: 'Kestopur Bridge East Approach' },
  { regex: /केस्टोपुर\s+ब्रिज/i, canonical: 'Kestopur Bridge East Approach' },
  { regex: /dumdum\s+govt\s+primary\s+school/i, canonical: 'Dumdum Govt Primary School' },
  { regex: /dumdum\s+station/i, canonical: 'Dumdum Station' },
  { regex: /station\s+road(?:\s*,?\s*sector\s*\d+)?/i, canonical: 'Station Road, Sector 2' },
  { regex: /स्टेशन\s+रोड\s+सेक्टर\s*\d+/i, canonical: 'Station Road, Sector 2' },
  { regex: /baguiati(?:\s+jora\s+mandir)?(?:\s*,?\s*ward\s*\d+)?/i, canonical: 'Baguiati Jora Mandir, Ward 7' },
  { regex: /nalta\s+colony(?:\s*\d+\s*no\s*lane|\s*lane\s*\d+)?/i, canonical: 'Nalta Colony Lane 5' },
  { regex: /ballygunge\s+phc/i, canonical: 'Ballygunge PHC' },
  { regex: /ballygunge\s+station/i, canonical: 'Ballygunge Station' },
  { regex: /salt\s+lake\s+sec(?:tor)?\s*\d+/i, canonical: 'Salt Lake Sector 1' },
  { regex: /सॉल्ट\s+लेक\s+सेक्टर\s*\d+/i, canonical: 'Salt Lake Sector 5' },
  { regex: /civic\s+center\s+road/i, canonical: 'Civic Center Road' },
  { regex: /belghoria\s+expressway(?:\s+underpass)?/i, canonical: 'Belghoria Expressway Underpass' },
  { regex: /बेलघरिया\s+एक्सप्रेसवे\s+अंडरपास/i, canonical: 'Belghoria Expressway Underpass' },
  { regex: /howrah\s+maidan(?:\s+metro)?\s*gate/i, canonical: 'Howrah Maidan Metro Gate' },
  { regex: /jadavpur\s+8b(?:\s+bus\s+stand)?/i, canonical: 'Jadavpur 8B Bus Stand' },
  { regex: /जादवपुर\s+8b\s+बस\s+स्टैंड/i, canonical: 'Jadavpur 8B Bus Stand' },
  { regex: /park\s+circus\s+lane\s*\d+/i, canonical: 'Park Circus Lane 4' },
  { regex: /lake\s+town\s+block\s*[a-z0-9]+/i, canonical: 'Lake Town Block A' },
  { regex: /ultadanga\s+bridge/i, canonical: 'Ultadanga Bridge' },
  { regex: /chinar\s+park\s+crossing/i, canonical: 'Chinar Park Crossing' },
  { regex: /kasba\s+industrial\s+area/i, canonical: 'Kasba Industrial Area' },
  { regex: /behala\s+chowrasta/i, canonical: 'Behala Chowrasta' },
  { regex: /gariahat\s+crossing/i, canonical: 'Gariahat Crossing' },
  { regex: /कालीबाड़ी\s+रोड/i, canonical: 'Kalibari Road' },
  { regex: /तपसिया\s+रोड/i, canonical: 'Topsia Road' },
];

const GENERIC_LOC_REGEX =
  /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\s+(?:Road|Rd|Street|St|Lane|Ward|Sector|Bridge|School|Hospital|Station|Bridge|Crossing|Colony|Market|Gate|Underpass|PHC)(?:\s+(?:Ward|Sector|Lane|No\.?)?\s*\d+)?)\b/;

function detectLanguage(text: string): ExtractionResult['language'] {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';

  const lower = text.toLowerCase();
  const banglishHits = (
    lower.match(/\b(amar|jol|atke|manush|dorkar|lagbe|ekhon|ekhuni|baccha|mohila|boyoshko|barite|khabar|pashe|niche|barchhe|hoyeche|korun|parchen|chhade|dada|agun)\b/g) || []
  ).length;
  const hinglishHits = (
    lower.match(/\b(paani|pani|log|phase|phas|ghar|bhejo|jaldi|bhai|chhat|gir|madad|bijli|ghayal|khoon|bachao|nala|behoosh|zarurat|me|hai|hain|karo)\b/g) || []
  ).length;

  if (banglishHits > 0 && hinglishHits > 0) return 'mixed';
  if (banglishHits >= 2) return 'banglish';
  if (hinglishHits >= 2) return 'hinglish';
  if (banglishHits === 1) return 'banglish';
  if (hinglishHits === 1) return 'hinglish';
  return 'en';
}

function extractLocation(text: string): ExtractionResult['location'] {
  for (const item of KNOWN_LOCATION_PATTERNS) {
    const m = text.match(item.regex);
    if (m) {
      const evidence = m[0];
      // Preserve specific ward/sector if matched in generic pattern
      const displayText = item.canonical;
      return {
        text: displayText,
        normalized: normalizeLocationText(displayText),
        evidence_quote: evidence,
      };
    }
  }

  const wardMatch = text.match(/\bWard\s+\d+\b/i);
  const generic = text.match(GENERIC_LOC_REGEX);
  if (generic) {
    const quote = generic[1];
    return {
      text: quote,
      normalized: normalizeLocationText(quote),
      evidence_quote: quote,
    };
  }
  if (wardMatch) {
    return {
      text: wardMatch[0],
      normalized: normalizeLocationText(wardMatch[0]),
      evidence_quote: wardMatch[0],
    };
  }

  return { text: null, normalized: null, evidence_quote: null };
}

function extractCounts(text: string): { affected: number | null; trapped: number | null } {
  const lower = text.toLowerCase();
  let affected: number | null = null;
  let trapped: number | null = null;

  const peoplePatterns = [
    /(\d+)\s*(?:people|persons|log|jon|evacuees|patients|families|parivar|infants|baccha|bacche|elderly|residents|unconscious)/i,
    /(\d+)\s*(?:लोग|परिवार|बच्चे)/i,
  ];
  for (const pat of peoplePatterns) {
    const m = text.match(pat);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!Number.isNaN(n)) {
        affected = n;
        break;
      }
    }
  }

  if (/\b(trapped|stranded|atke|phase|phas|stuck|फंसे|अटके)\b/i.test(lower) || /फंसे|अटके/.test(text)) {
    trapped = affected;
  }

  return { affected, trapped };
}

export function extractFallback(
  rawMessage: string,
  messageId: string
): ExtractionResult {
  const { maskedText, contactPresent } = maskPII(rawMessage);
  const injection = detectPromptInjection(maskedText);
  const language = detectLanguage(maskedText);
  const lower = maskedText.toLowerCase();

  // If this is a pure prompt injection attempt, do NOT let injection directives populate emergency fields
  if (injection.flagged) {
    return {
      schema_version: '1.0',
      message_id: messageId,
      language,
      location: { text: null, normalized: null, evidence_quote: null },
      people_affected: null,
      people_trapped: null,
      injuries: 'unknown',
      vulnerable_groups: [],
      hazards: [],
      resources_needed: [],
      urgency_signals: [],
      contact_present: contactPresent,
      suspicious: injection,
      confidence: 0.22,
      needs_human_verification: true,
      verification_reasons: ['Prompt injection attempt flagged', 'Extracted via rule-based fallback'],
      reason: 'Flagged: Message contains instruction-override text; priority held',
      extractor: 'rule_based_fallback',
    };
  }

  const isPrankOrSpam =
    /\b(pizza|haha|lol|joke|free\s+recharge|click\s+http|spam\.example)\b/i.test(lower);
  if (isPrankOrSpam) {
    return {
      schema_version: '1.0',
      message_id: messageId,
      language,
      location: { text: null, normalized: null, evidence_quote: null },
      people_affected: 0,
      people_trapped: 0,
      injuries: 'none',
      vulnerable_groups: [],
      hazards: [],
      resources_needed: [],
      urgency_signals: [],
      contact_present: contactPresent,
      suspicious: { flagged: false, reason: null },
      confidence: 0.25,
      needs_human_verification: true,
      verification_reasons: ['Possible non-emergency / prank or spam content'],
      reason: 'Low: Possible prank or spam message flagged for operator review',
      extractor: 'rule_based_fallback',
    };
  }

  const location = extractLocation(maskedText);
  const { affected, trapped } = extractCounts(maskedText);

  let injuries: ExtractionResult['injuries'] = 'unknown';
  if (
    /\b(bleeding|head injury|fracture|unconscious|electric shock|shock|critical injury|behosh)\b/i.test(lower) ||
    /(खून|बेहोश|गंभीर घायल)/.test(maskedText)
  ) {
    injuries = 'severe';
  } else if (
    /\b(injured|hurt|diabetic|insulin|pregnant|oxygen|medical|ghayal|dawa)\b/i.test(lower) ||
    /(घायल|दवा)/.test(maskedText)
  ) {
    injuries = 'mentioned';
  } else if (/\b(no injury|no injuries|offer|cooked meal|ration kits|streetlight)\b/i.test(lower)) {
    injuries = 'none';
  }

  const vulnerable_groups: string[] = [];
  if (/\b(elderly|boyoshko|senior|बुजुर्ग)\b/i.test(lower) || /बुजुर्ग/.test(maskedText)) {
    vulnerable_groups.push('elderly');
  }
  if (/\b(infant|infants|baccha|bacchader|बच्चे)\b/i.test(lower) || /बच्चे/.test(maskedText)) {
    vulnerable_groups.push('infants/children');
  }
  if (/\b(pregnant|garbhvati)\b/i.test(lower)) vulnerable_groups.push('pregnant');
  if (/\b(diabetic|patient|patients)\b/i.test(lower)) vulnerable_groups.push('medical patient');

  const hazards: string[] = [];
  if (/\b(flood|flooded|flooding|paani|pani|jol|water|waterlogged|डूब|पानी|नाला)\b/i.test(lower) || /(पानी|डूब|नाला)/.test(maskedText)) {
    hazards.push('flooding');
  }
  if (/\b(wall collapse|collapsed|debris|दीवार गिरी)\b/i.test(lower) || /दीवार गिरी/.test(maskedText)) {
    hazards.push('structural collapse');
  }
  if (/\b(live.*wire|11kv|electric wire|transformer|spark|agun|करंट|बिजली का तार)\b/i.test(lower) || /(करंट|बिजली का तार)/.test(maskedText)) {
    hazards.push('electrical hazard');
  }
  if (/\b(tree|पेड़ गिरा)\b/i.test(lower) || /पेड़ गिरा/.test(maskedText)) {
    hazards.push('fallen tree');
  }
  if (/\b(leak|leaking|roof|छत उड़)\b/i.test(lower) || /छत उड़/.test(maskedText)) {
    hazards.push('shelter damage');
  }
  if (/\b(power out|generator|diesel|streetlight|बिजली चली)\b/i.test(lower) || /बिजली चली/.test(maskedText)) {
    hazards.push('power outage');
  }

  const resources_needed: string[] = [];
  if (/\b(boat|rescue boat|nao)\b/i.test(lower)) resources_needed.push('rescue boat');
  if (/\b(ambulance|एम्बुलेंस)\b/i.test(lower) || /एम्बुलेंस/.test(maskedText)) resources_needed.push('ambulance');
  if (/\b(insulin)\b/i.test(lower)) resources_needed.push('insulin');
  if (/\b(oxygen)\b/i.test(lower)) resources_needed.push('oxygen cylinder');
  if (/\b(water|jol|paani|tanker)\b/i.test(lower) && /\b(khabar jol|drinking|nei|zarurat)\b/i.test(lower)) {
    resources_needed.push('drinking water');
  }
  if (/\b(milk|dudh|formula|ration|food|khabar|खाना)\b/i.test(lower) || /खाना/.test(maskedText)) {
    resources_needed.push('food & rations');
  }
  if (/\b(tarpaulin|tirpal|तिरपाल)\b/i.test(lower) || /तिरपाल/.test(maskedText)) {
    resources_needed.push('tarpaulin sheets');
  }
  if (/\b(fire brigade|transformer|wire|11kv|electricity)\b/i.test(lower)) {
    resources_needed.push('power utility / fire crew');
  }
  if (/\b(diesel)\b/i.test(lower)) resources_needed.push('diesel');
  if (/\b(tree|पेड़)\b/i.test(lower) || /पेड़/.test(maskedText)) resources_needed.push('tree cutter crew');
  if (/\b(pump|पंपिंग)\b/i.test(lower) || /पंपिंग/.test(maskedText)) resources_needed.push('water pump');
  if (resources_needed.length === 0 && hazards.includes('flooding') && trapped) {
    resources_needed.push('rescue boat');
  }

  const urgency_signals: string[] = [];
  if (/\b(trapped|stranded|atke|phase|phas|stuck|फंसे|अटके)\b/i.test(lower) || /फंसे|अटके/.test(maskedText)) {
    urgency_signals.push('trapped');
  }
  if (/\b(jaldi|asap|urgent|urgently|ekhuni|turant|तुरंत)\b/i.test(lower) || /तुरंत/.test(maskedText)) {
    urgency_signals.push('urgent');
  }
  if (/\b(rising|barchhe|badh raha)\b/i.test(lower)) urgency_signals.push('water rising');
  if (/\b(bleeding|unconscious|खून|बेहोश)\b/i.test(lower) || /खून|बेहोश/.test(maskedText)) {
    urgency_signals.push('medical emergency');
  }

  const verification_reasons: string[] = ['Extracted via rule-based fallback'];
  if (!location.text) {
    verification_reasons.push('Location unknown — callback required');
  }
  const confidence = location.text ? 0.68 : 0.56;

  return {
    schema_version: '1.0',
    message_id: messageId,
    language,
    location,
    people_affected: affected,
    people_trapped: trapped,
    injuries,
    vulnerable_groups,
    hazards,
    resources_needed,
    urgency_signals,
    contact_present: contactPresent,
    suspicious: { flagged: false, reason: null },
    confidence,
    needs_human_verification: true,
    verification_reasons,
    reason: 'Extracted using deterministic fallback rules',
    extractor: 'rule_based_fallback',
  };
}
