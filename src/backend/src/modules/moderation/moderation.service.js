const blockedTerms = new Set(["fuck", "shit"]);

export function containsBlockedLanguage(value) {
  if (typeof value !== "string") return false;

  const words = value.normalize("NFKC").toLowerCase().match(/\p{L}+/gu) ?? [];
  return words.some((word) => blockedTerms.has(word));
}