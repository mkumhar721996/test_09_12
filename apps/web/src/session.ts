export interface Session {
  name: string
  signOut: () => void
}

/**
 * The signed-in user. STORY-046 owns the real implementation (Okta, ADR-0005/0010);
 * until it lands this returns a placeholder so the shell can render.
 */
export function useSession(): Session {
  return { name: 'Signed-in user', signOut: () => {} }
}
