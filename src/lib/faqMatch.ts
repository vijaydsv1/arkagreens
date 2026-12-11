import { faqs, type FAQItem } from "@/data/content";

// Common words that don't help distinguish one FAQ from another -- excluding
// them keeps matching focused on the meaningful terms in a question.
const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "am", "was", "were", "do", "does", "did",
  "how", "what", "when", "where", "why", "which", "who", "can", "could",
  "should", "would", "will", "i", "you", "your", "my", "me", "it", "its",
  "to", "of", "for", "and", "or", "in", "on", "at", "with", "about", "if",
  "this", "that", "these", "those", "be", "have", "has", "had", "there",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

export interface FaqMatchResult {
  faq: FAQItem;
  score: number;
}

/** Scores every FAQ by shared keywords with the question and returns the
 * best match, or null if nothing scores above zero. Pure keyword overlap --
 * no external API, no cost, works entirely from the site's own FAQ data. */
export function findBestFaqMatch(question: string): FaqMatchResult | null {
  const queryWords = new Set(tokenize(question));
  if (queryWords.size === 0) return null;

  let best: FaqMatchResult | null = null;
  for (const faq of faqs) {
    const faqWords = tokenize(`${faq.question} ${faq.answer}`);
    let score = 0;
    for (const word of faqWords) {
      if (queryWords.has(word)) score += 1;
    }
    // Matching a word in the FAQ's own question is a stronger signal than
    // matching one only in the (much longer) answer.
    for (const word of tokenize(faq.question)) {
      if (queryWords.has(word)) score += 2;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { faq, score };
    }
  }
  return best;
}
