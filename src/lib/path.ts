// Finds a walk from one point to another on a flat area with things in the way, using A*:
// it explores a grid, always trying the spot that looks closest to the goal first.

export interface Point {
  x: number;
  y: number;
}

const CELL = 10; // px

/**
 * Corner points of the walk, ending at the goal, or as near to it as you can get.
 * `blocked` says whether standing at a point is not allowed.
 */
export function findPath(
  start: Point,
  goal: Point,
  size: { width: number; height: number },
  blocked: (p: Point) => boolean,
): Point[] {
  const columns = Math.ceil(size.width / CELL);
  const rows = Math.ceil(size.height / CELL);
  const point = (cell: number): Point => ({
    x: ((cell % columns) + 0.5) * CELL,
    y: (Math.floor(cell / columns) + 0.5) * CELL,
  });
  const cellAt = (p: Point) => {
    const column = Math.max(0, Math.min(columns - 1, Math.floor(p.x / CELL)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(p.y / CELL)));
    return row * columns + column;
  };
  const toGoal = (p: Point) => Math.hypot(goal.x - p.x, goal.y - p.y);

  const first = cellAt(start);
  const from = new Map<number, number>();
  const walked = new Map([[first, 0]]);
  const open = new Set([first]);
  let nearest = first;

  while (open.size) {
    let current = -1;
    let best = Infinity;
    for (const cell of open) {
      const score = walked.get(cell)! + toGoal(point(cell));
      if (score < best) [current, best] = [cell, score];
    }
    open.delete(current);
    if (toGoal(point(current)) < toGoal(point(nearest))) nearest = current;
    if (current === cellAt(goal)) break;

    const column = current % columns;
    const row = Math.floor(current / columns);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const [c, r] = [column + dx, row + dy];
        if ((!dx && !dy) || c < 0 || r < 0 || c >= columns || r >= rows) continue;
        const next = r * columns + c;
        // No squeezing diagonally past a corner
        const beside = [next, row * columns + c, r * columns + column];
        if (beside.some((cell) => blocked(point(cell)))) continue;
        const distance = walked.get(current)! + Math.hypot(dx, dy) * CELL;
        if (distance < (walked.get(next) ?? Infinity)) {
          walked.set(next, distance);
          from.set(next, current);
          open.add(next);
        }
      }
    }
  }

  const cells = [nearest];
  while (from.has(cells[0])) cells.unshift(from.get(cells[0])!);
  const steps = cells.slice(1).map(point);
  if (!blocked(goal) && nearest === cellAt(goal)) steps.push(goal);

  // The grid makes zigzags, so skip every step that a straight line can replace
  const clear = (a: Point, b: Point) => {
    const checks = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2);
    for (let i = 1; i <= checks; i++) {
      const t = i / checks;
      if (blocked({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) return false;
    }
    return true;
  };
  const path: Point[] = [];
  let at = start;
  for (let i = 0; i < steps.length;) {
    let far = i;
    for (let j = steps.length - 1; j > i; j--) {
      if (clear(at, steps[j])) {
        far = j;
        break;
      }
    }
    at = steps[far];
    path.push(at);
    i = far + 1;
  }
  return path;
}
