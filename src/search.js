const plain = (text) => String(text ?? "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();

/**
 * Тендер изделген сөзгө туура келеби. Ар бир сөз номерден, компаниядан, товардан, датадан же абалынан табылышы керек.
 * words — ошол тендердин экранда көрүнгөн сөздөрү.
 */
export function matches(query, words) {
  const text = plain(words.filter(Boolean).join(" "));
  const asked = plain(query);
  if (!asked) return true;
  // Номер боштук менен же бөлүнүп көчүрүлсө да табылсын: «2610 0828 6606».
  const digits = asked.replace(/[\s-]/g, "");
  if (/^\d{4,}$/.test(digits) && text.includes(digits)) return true;
  return asked.split(" ").every((word) => text.includes(word));
}
