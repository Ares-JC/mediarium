/** Characters that separate a franchise from its subtitle: "Saga: Part" or "Saga – Part". */
const SEPARATOR = /^[:\-–—·|]+$/;
const ENDS_WITH_COLON = /[:：]$/;
/** "Harry Potter y …", "Indiana Jones e …", "… and …": the saga is joined with a plain "and". */
const CONNECTOR = /^(y|e|and|&)$/i;

const clean = (text: string) =>
  text
    .replace(/^[\s:\-–—·|,]+/, "")
    .replace(/[\s:\-–—·|,]+$/, "")
    .trim();

/** Word compared loosely: case, accents and edge punctuation don't matter. */
const key = (word: string) =>
  word
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .toLowerCase();

export interface SplitTitle {
  /** The saga or show it belongs to: shown small, above. */
  franchise: string;
  /** What this one is called: shown big. */
  subtitle: string;
}

function result(franchise: string, subtitle: string): SplitTitle | null {
  const f = clean(franchise);
  const s = clean(subtitle);
  if (f.length < 2 || s.length < 3) return null;
  return { franchise: f, subtitle: s };
}

/**
 * Long titles like "Demon Slayer: Kimetsu no Yaiba – Castillo infinito" read better split in two:
 * the franchise small on top and "Castillo infinito" big. The franchise is the part the localized
 * title shares with the official English title; when TMDB has none ("" saved), a long title is
 * split at its first ":" or "–". Returns null to show the title as it is.
 */
export function splitTitle(title: string, englishTitle?: string | null): SplitTitle | null {
  const words = title.trim().split(/\s+/);
  if (words.length < 3) return null;

  const english = englishTitle?.trim() ? englishTitle.trim().split(/\s+/) : [];
  let shared = 0;
  while (
    shared < words.length &&
    shared < english.length &&
    key(words[shared]) !== "" &&
    key(words[shared]) === key(english[shared])
  ) {
    shared++;
  }

  if (shared > 0 && shared < words.length) {
    const rest = words.slice(shared);
    const cleanBreak =
      ENDS_WITH_COLON.test(words[shared - 1]) ||
      SEPARATOR.test(rest[0]) ||
      // "… Kimetsu no Yaiba Castillo infinito": the translated part starts a new name
      (shared >= 3 && /^\p{Lu}/u.test(rest[0]));
    if (cleanBreak) return result(words.slice(0, shared).join(" "), rest.join(" "));

    // "Harry Potter y el cáliz de fuego" → HARRY POTTER / El cáliz de fuego
    if (shared >= 2 && rest.length >= 3 && CONNECTOR.test(rest[0])) {
      const [first, ...others] = rest.slice(1);
      const capitalized = first.charAt(0).toLocaleUpperCase() + first.slice(1);
      return result(words.slice(0, shared).join(" "), [capitalized, ...others].join(" "));
    }

    // Otherwise back off to the last colon inside the shared part ("Saga: Shared words …")
    for (let i = shared - 1; i >= 1; i--) {
      if (ENDS_WITH_COLON.test(words[i - 1])) {
        return result(words.slice(0, i).join(" "), words.slice(i).join(" "));
      }
    }
  }

  // English title not fetched yet: wait for it rather than guess (it arrives on the next visit)
  if (englishTitle == null) return null;
  // No English title exists: only long titles are split, at their first separator
  if (title.length < 28) return null;
  const match = /\s[–—-]\s|:\s/.exec(title);
  if (!match) return null;
  return result(title.slice(0, match.index), title.slice(match.index + match[0].length));
}
