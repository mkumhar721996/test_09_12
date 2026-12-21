type Searchable = { id: string; title: string; description: string };

export function parseSearchTerm(q?: string): string[] {
  return (q ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
}

/** The lower-cased text a search runs over. Comments are deliberately not part of it. */
export function haystackOf(defect: Searchable): string {
  return `${defect.id} ${defect.title} ${defect.description}`.toLowerCase();
}

export function matchesHaystack(haystack: string, words: string[]): boolean {
  return words.every((word) => haystack.includes(word));
}

export function matchesSearch(defect: Searchable, words: string[]): boolean {
  return matchesHaystack(haystackOf(defect), words);
}
