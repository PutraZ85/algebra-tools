export const FAKE_PENALTY = 2;

export function stars(par: number, strokes: number): 1 | 2 | 3 {
  if (strokes <= par) {
    return 3;
  }
  if (strokes <= par + 2) {
    return 2;
  }
  return 1;
}
