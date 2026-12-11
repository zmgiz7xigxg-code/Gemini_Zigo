export interface PhoneValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

const ARABIC_TO_WESTERN_DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

export function normalizeEgyptianPhone(input: string): string {
  const converted = input
    .trim()
    .replace(/[٠-٩]/g, (ch) => ARABIC_TO_WESTERN_DIGITS[ch] ?? ch)
    .replace(/[\s\-()]/g, '');

  if (converted.startsWith('+20')) {
    return '0' + converted.slice(3);
  }
  if (converted.startsWith('0020')) {
    return '0' + converted.slice(4);
  }
  return converted;
}

export function validateVodafoneCashNumber(input: string): PhoneValidationResult {
  const normalized = normalizeEgyptianPhone(input);
  if (!normalized) {
    return {
      valid: false,
      normalized,
      error: 'يرجى إدخال رقم محفظة فودافون كاش.',
    };
  }
  if (!/^[0-9]+$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'رقم المحفظة يجب أن يحتوي على أرقام فقط.',
    };
  }
  if (!normalized.startsWith('010')) {
    return {
      valid: false,
      normalized,
      error: 'رقم فودافون كاش يجب أن يبدأ بـ 010.',
    };
  }
  if (normalized.length !== 11) {
    return {
      valid: false,
      normalized,
      error: 'رقم فودافون كاش يجب أن يتكون من 11 رقماً.',
    };
  }
  return { valid: true, normalized };
}

export function calculateEstimatedCreditEgp(
  estimatedTokens: number,
  ratePerSessionEgp: number,
): number {
  if (!Number.isFinite(estimatedTokens) || estimatedTokens <= 0) return 0;
  if (!Number.isFinite(ratePerSessionEgp) || ratePerSessionEgp <= 0) return 0;
  const multiplier = Math.max(0.25, Math.min(4, estimatedTokens / 400));
  return Math.round(ratePerSessionEgp * multiplier * 100) / 100;
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function deriveConversationTitle(firstPrompt: string): string {
  const cleaned = firstPrompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'محادثة جديدة';
  return cleaned.length > 42 ? `${cleaned.slice(0, 42)}…` : cleaned;
}

export function formatEgp(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(2)} ج.م`;
}

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
]);

export function normalizeAudioMimeType(rawMime: string): string {
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (ALLOWED_AUDIO_MIME_TYPES.has(base)) {
    return base;
  }
  return 'audio/webm';
}

export function formatRecordingDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isPreviewableHtmlBlock(language: string, code: string): boolean {
  const lang = language.trim().toLowerCase();
  const trimmed = code.trim();
  if (!trimmed) return false;
  if (lang === 'html' || lang === 'htm' || lang === 'svg') {
    return trimmed.includes('<') && trimmed.includes('>');
  }
  const lower = trimmed.toLowerCase();
  return (
    lower.includes('<!doctype html') ||
    (lower.includes('<html') && lower.includes('</html>')) ||
    (lower.includes('<svg') && lower.includes('</svg>'))
  );
}

export interface StreamEventPayload {
  type: 'chunk' | 'done' | 'error';
  text?: string;
  sources?: Array<{ title: string; url: string }>;
  estimatedTokens?: number;
  error?: string;
}

export function parseSseDataLine(line: string): StreamEventPayload | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data:')) return null;
  const rawJson = trimmed.slice(5).trim();
  if (!rawJson || rawJson === '[DONE]') return null;
  try {
    const parsed = JSON.parse(rawJson) as Partial<StreamEventPayload>;
    if (parsed.type === 'chunk' || parsed.type === 'done' || parsed.type === 'error') {
      return parsed as StreamEventPayload;
    }
    return null;
  } catch {
    return null;
  }
}
