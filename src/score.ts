import type { Flag } from "./compare.js";

// A flag counts as correct only if the type and the item both match
export const flagKey = (f: Flag) =>
  f.sku ? `${f.type}:${f.sku.trim().toUpperCase()}` : f.type;

export function score(expected: string[], actual: string[]) {
  const unmatched = [...actual]; // each flag can only be matched once
  const correct: string[] = [];
  const missed: string[] = [];

  for (const key of expected) {
    const at = unmatched.indexOf(key);
    if (at === -1) {
      missed.push(key);
    } else {
      correct.push(key);
      unmatched.splice(at, 1);
    }
  }
  return { correct, falseFlags: unmatched, missed };
}
