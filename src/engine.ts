import type { View } from './model';

// shortcut: design-preview stub. The real engine (URL extraction, lookalike checks, POST /api/inspect,
// the verdict rules) is built test-first in Phase 2. Until then a real submit says so plainly instead of
// inventing a verdict.
export async function inspect(_input: string): Promise<View> {
  return { kind: 'error', code: 'preview' };
}
