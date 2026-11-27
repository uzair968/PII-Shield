/**
 * 100% Client-Side Deterministic PII Detection, Luhn Validation & Redaction Engine.
 * Zero raw text or detected entities ever leave the browser.
 */

export const PII_CATEGORIES = {
  email: {
    key: 'email',
    label: 'Email Address',
    shortLabel: 'EMAIL',
    redactedTag: '[EMAIL_REDACTED]',
    pseudoPrefix: 'EMAIL',
    badgeClass: 'bg-blue-100 text-blue-900 border-blue-300',
    highlightClass: 'bg-blue-100/90 text-blue-950 border-b-2 border-blue-600',
    hcHighlightClass: 'bg-sky-300 text-black border-b-2 border-black font-bold',
  },
  phone: {
    key: 'phone',
    label: 'Phone Number',
    shortLabel: 'PHONE',
    redactedTag: '[PHONE_REDACTED]',
    pseudoPrefix: 'PHONE',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    highlightClass: 'bg-emerald-100/90 text-emerald-950 border-b-2 border-emerald-600',
    hcHighlightClass: 'bg-lime-300 text-black border-b-2 border-black font-bold',
  },
  ipv4: {
    key: 'ipv4',
    label: 'IPv4 Address',
    shortLabel: 'IPV4',
    redactedTag: '[IPV4_REDACTED]',
    pseudoPrefix: 'IP',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-300',
    highlightClass: 'bg-purple-100/90 text-purple-950 border-b-2 border-purple-600',
    hcHighlightClass: 'bg-fuchsia-300 text-black border-b-2 border-black font-bold',
  },
  pan: {
    key: 'pan',
    label: 'Indian PAN',
    shortLabel: 'PAN',
    redactedTag: '[PAN_REDACTED]',
    pseudoPrefix: 'PAN',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    highlightClass: 'bg-amber-100/90 text-amber-950 border-b-2 border-amber-600',
    hcHighlightClass: 'bg-yellow-300 text-black border-b-2 border-black font-bold',
  },
  aadhaar: {
    key: 'aadhaar',
    label: 'Aadhaar Format',
    shortLabel: 'AADHAAR',
    redactedTag: '[AADHAAR_REDACTED]',
    pseudoPrefix: 'UID',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-300',
    highlightClass: 'bg-orange-100/90 text-orange-950 border-b-2 border-orange-600',
    hcHighlightClass: 'bg-orange-300 text-black border-b-2 border-black font-bold',
  },
  creditCard: {
    key: 'creditCard',
    label: 'Credit Card (Luhn)',
    shortLabel: 'CARD',
    redactedTag: '[CARD_REDACTED]',
    pseudoPrefix: 'CARD',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
    highlightClass: 'bg-rose-100/90 text-rose-950 border-b-2 border-rose-600',
    hcHighlightClass: 'bg-rose-300 text-black border-b-2 border-black font-bold',
  },
};

export const DEFAULT_ENABLED_DETECTORS = {
  email: true,
  phone: true,
  ipv4: true,
  pan: true,
  aadhaar: true,
  creditCard: true,
};

/**
 * Standard Luhn Mod-10 checksum validator for 13-19 digit card numbers.
 * Rejects all-zero sequences as invalid.
 */
export function isValidLuhn(rawValue) {
  const digits = rawValue.replace(/[ -]/g, '');
  if (!/^\d{13,19}$/.test(digits)) return false;
  if (/^0+$/.test(digits)) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = digits.charCodeAt(i) - 48;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Validates that a candidate IPv4 address has 4 octets strictly within 0-255
 * and no leading zeros on multi-digit octets.
 */
export function isValidIPv4(value) {
  const parts = value.split('.');
  if (parts.length !== 4) return false;
  return parts.every((octet) => {
    if (!/^(?:0|[1-9]\d{0,2})$/.test(octet)) return false;
    const num = Number(octet);
    return num >= 0 && num <= 255;
  });
}

/**
 * Validates a phone candidate to prevent false positives on dates, IPv4s,
 * Aadhaar 12-digit strings, or 13+ digit card/order identifiers.
 */
function isValidPhoneCandidate(raw) {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  if (isValidIPv4(trimmed)) return false;

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return false;

  const hasIntlPrefix = trimmed.startsWith('+');
  if (!hasIntlPrefix) {
    // Standalone 10-digit Indian mobile (6-9) or 0-prefixed 11-digit Indian number
    if (digits.length === 10) {
      return /^[6-9]\d{9}$/.test(digits) || /^\(\d{3}\)\s?\d{3}[-\s.]?\d{4}$/.test(trimmed);
    }
    if (digits.length === 11) {
      return /^0[1-9]\d{9}$/.test(digits) || /^1[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/.test(trimmed);
    }
    return false;
  }

  // International with '+' prefix: require 10-15 digits
  // If +91, ensure 12 digits total (91 + 10 digits)
  if (digits.startsWith('91') && digits.length !== 12) {
    return false;
  }
  return true;
}

const REGEX_SPECS = [
  {
    type: 'email',
    regex: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,24}(?![A-Za-z0-9._%+-])/g,
  },
  {
    type: 'ipv4',
    regex: /(?<![\d.])(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}(?![\d.])/g,
    validate: isValidIPv4,
  },
  {
    type: 'pan',
    regex: /(?<![A-Z0-9])[A-Z]{5}[0-9]{4}[A-Z](?![A-Z0-9])/g,
  },
  {
    type: 'aadhaar',
    regex: /(?<![\dA-Za-z])(?<!\d[ -])[2-9]\d{3}([ -]?)\d{4}\1\d{4}(?![\dA-Za-z])(?![ -]\d)/g,
  },
  {
    type: 'creditCard',
    regex: /(?<![\dA-Za-z+.-])\d(?:[ -]?\d){12,18}(?![\dA-Za-z.-])/g,
  },
  {
    type: 'phone',
    regex: /(?<![\dA-Za-z.+])(?:\+\d{1,3}[ -]?|\b0)?(?:\(\d{2,4}\)[ -]?|\d{2,5}[ -]?)\d{3,5}[ -]?\d{3,5}(?![\dA-Za-z.-])/g,
    validate: isValidPhoneCandidate,
  },
];

/**
 * Generates partial mask retaining minimal verification context.
 */
export function applyPartialMask(type, value) {
  switch (type) {
    case 'email': {
      const atIdx = value.indexOf('@');
      if (atIdx <= 0) return '[EMAIL_REDACTED]';
      const local = value.slice(0, atIdx);
      const domain = value.slice(atIdx + 1);
      const visible = local.slice(0, 1);
      return `${visible}***@${domain}`;
    }
    case 'phone': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      if (value.trim().startsWith('+')) {
        const ccMatch = value.trim().match(/^(\+\d{1,3})/);
        const cc = ccMatch ? ccMatch[1] : '+XX';
        return `${cc}-XXXXXX${last4}`;
      }
      return `XXXXXX${last4}`;
    }
    case 'ipv4': {
      const parts = value.split('.');
      if (parts.length !== 4) return '***.***.***.***';
      return `${parts[0]}.${parts[1]}.***.***`;
    }
    case 'pan': {
      if (value.length !== 10) return '**********';
      return `${value.slice(0, 2)}***${value.slice(5, 9)}*`;
    }
    case 'aadhaar': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `XXXX-XXXX-${last4}`;
    }
    case 'creditCard': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `XXXX-XXXX-XXXX-${last4}`;
    }
    default:
      return '[REDACTED]';
  }
}

/**
 * Resolves overlapping candidates deterministically:
 * 1. Earliest start index wins.
 * 2. Longest match wins on tie.
 * 3. Category priority breaks identical-span ties.
 */
export function resolveOverlaps(candidates) {
  const priority = {
    email: 1,
    creditCard: 2,
    aadhaar: 3,
    pan: 4,
    ipv4: 5,
    phone: 6,
  };

  const sorted = [...candidates].sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    const lenDiff = (b.end - b.start) - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return (priority[a.type] ?? 99) - (priority[b.type] ?? 99);
  });

  const resolved = [];
  let cursorEnd = -1;

  for (const item of sorted) {
    if (item.start >= cursorEnd) {
      resolved.push(item);
      cursorEnd = item.end;
    }
  }

  return resolved;
}

/**
 * Normalizes a matched value for consistent pseudonymization lookup
 * (e.g., formatted credit card / Aadhaar with hyphens vs spaces or identical strings).
 */
function normalizeKey(type, value) {
  if (type === 'email') return value.toLowerCase();
  if (type === 'creditCard' || type === 'aadhaar') return value.replace(/[ -]/g, '');
  if (type === 'phone') return value.replace(/[^\d+]/g, '');
  return value;
}

/**
 * Scans text strictly in the browser and applies the selected redaction policy.
 * Returns segments for safe diff rendering, sanitized text, anonymized counts,
 * Luhn false positives blocked, and pseudonym register.
 */
export function analyzeAndRedact(
  text,
  {
    enabledDetectors = DEFAULT_ENABLED_DETECTORS,
    redactionMode = 'full',
    typedLabels = false,
  } = {}
) {
  const safeText = typeof text === 'string' ? text : '';
  const candidates = [];
  let luhnBlockedCount = 0;

  for (const spec of REGEX_SPECS) {
    if (!enabledDetectors[spec.type]) continue;

    spec.regex.lastIndex = 0;
    let match;
    while ((match = spec.regex.exec(safeText)) !== null) {
      const value = match[0];
      const start = match.index;
      const end = start + value.length;

      if (spec.type === 'creditCard') {
        if (isValidLuhn(value)) {
          candidates.push({ type: 'creditCard', value, start, end });
        } else {
          luhnBlockedCount += 1;
        }
        continue;
      }

      if (spec.validate && !spec.validate(value)) {
        continue;
      }

      candidates.push({ type: spec.type, value, start, end });
    }
  }

  const matches = resolveOverlaps(candidates);

  const entityCounts = {
    email: 0,
    phone: 0,
    ipv4: 0,
    pan: 0,
    aadhaar: 0,
    creditCard: 0,
  };

  // Pseudonym state
  const categorySeq = {
    email: 0,
    phone: 0,
    ipv4: 0,
    pan: 0,
    aadhaar: 0,
    creditCard: 0,
  };
  const pseudoMap = new Map(); // `${type}:${normalized}` -> { token, type, sampleMasked, count }

  const segments = [];
  const sanitizedParts = [];
  let cursor = 0;

  for (const m of matches) {
    if (m.start > cursor) {
      const plain = safeText.slice(cursor, m.start);
      segments.push({ kind: 'text', text: plain });
      sanitizedParts.push(plain);
    }

    entityCounts[m.type] += 1;

    let replacement = '[REDACTED]';
    if (redactionMode === 'full') {
      replacement = typedLabels ? PII_CATEGORIES[m.type].redactedTag : '[REDACTED]';
    } else if (redactionMode === 'partial') {
      replacement = applyPartialMask(m.type, m.value);
    } else if (redactionMode === 'pseudonym') {
      const norm = normalizeKey(m.type, m.value);
      const mapKey = `${m.type}:${norm}`;
      let entry = pseudoMap.get(mapKey);
      if (!entry) {
        categorySeq[m.type] += 1;
        const seqStr = String(categorySeq[m.type]).padStart(2, '0');
        const prefix = PII_CATEGORIES[m.type].pseudoPrefix;
        entry = {
          token: `${prefix}_${seqStr}`,
          type: m.type,
          categoryLabel: PII_CATEGORIES[m.type].label,
          maskedPreview: applyPartialMask(m.type, m.value),
          count: 0,
        };
        pseudoMap.set(mapKey, entry);
      }
      entry.count += 1;
      replacement = entry.token;
    }

    segments.push({
      kind: 'match',
      type: m.type,
      original: m.value,
      replacement,
      start: m.start,
      end: m.end,
    });
    sanitizedParts.push(replacement);
    cursor = m.end;
  }

  if (cursor < safeText.length) {
    const tail = safeText.slice(cursor);
    segments.push({ kind: 'text', text: tail });
    sanitizedParts.push(tail);
  }

  const totalEntities = Object.values(entityCounts).reduce((acc, n) => acc + n, 0);

  return {
    sanitizedText: sanitizedParts.join(''),
    segments,
    matches,
    entityCounts,
    totalEntities,
    totalCharacters: safeText.length,
    luhnBlockedCount,
    pseudonymRegister: Array.from(pseudoMap.values()),
  };
}
