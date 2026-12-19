const PERSIAN_LETTER_MAP: Record<string, string> = {
  'آ': 'a', 'ا': 'a', 'أ': 'a', 'إ': 'e', 'ء': '', 'ؤ': 'o', 'ئ': 'e',
  'ب': 'b', 'پ': 'p', 'ت': 't', 'ث': 's', 'ج': 'j', 'چ': 'ch', 'ح': 'h',
  'خ': 'kh', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'ژ': 'zh', 'س': 's',
  'ش': 'sh', 'ص': 's', 'ض': 'z', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh',
  'ف': 'f', 'ق': 'gh', 'ک': 'k', 'گ': 'g', 'ل': 'l', 'م': 'm', 'ن': 'n',
  'و': 'v', 'ه': 'h', 'ۀ': 'e', 'ة': 'h', 'ی': 'y', 'ى': 'y',
};

export function normalizeDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    const base = code >= 0x06f0 && code <= 0x06f9 ? 0x06f0 : 0x0660;
    return String(code - base);
  });
}

export function normalizeSearch(input: string): string {
  return normalizeDigits(input)
    .normalize('NFKC')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c|\u200d|\u0640/g, ' ')
    .replace(/[\u200e\u200f]/g, '')
    .toLocaleLowerCase('fa-IR')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugify(input: string): string {
  const normalized = normalizeSearch(input);
  const transliterated = [...normalized].map((character) => {
    if (character in PERSIAN_LETTER_MAP) return PERSIAN_LETTER_MAP[character];
    return character;
  }).join('');
  const slug = transliterated
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180)
    .replace(/-+$/g, '');
  return slug || 'item';
}
