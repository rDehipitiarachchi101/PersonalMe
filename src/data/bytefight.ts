// The ByteFight carpet game and three players for it, for the ByteFight page's demo.
// AlphaBeta is my agent's last version, moved from Python to TypeScript with the same weights
// and rules. Greedy and MonteCarlo are opponents for it. The rat's paths are made up.

export const SIZE = 8;
export const SQUARES = SIZE * SIZE;
export const TURNS = 40; // each
export const CARPET_POINTS = [0, -1, 2, 4, 6, 10, 15, 21]; // by length
export const RAT = { caught: 4, missed: -2 };

export const Floor = { Space: 0, Primed: 1, Carpet: 2, Blocked: 3 } as const;
export const Kind = { Walk: 0, Paint: 1, Carpet: 2, Guess: 3 } as const;
const { Space, Primed, Carpet, Blocked } = Floor;

// A move is one number: its kind, direction and carpet length, or the square for a guess
export type Move = number;
const DIRECTIONS = [0, 1, 2, 3]; // up, down, left, right
const DX = [0, 0, -1, 1];
const DY = [-1, 1, 0, 0];
export const moveOf = (kind: number, direction: number, length = 0): Move =>
  kind | (direction << 2) | (length << 4);
export const guessOf = (square: number): Move => Kind.Guess | (square << 4);
export const kindOf = (move: Move) => move & 3;
const directionOf = (move: Move) => (move >> 2) & 3;
/** The carpet's length, or the square a guess is about */
export const detailOf = (move: Move) => move >> 4;

// The square next to each one, or -1 past the edge
const NEXT = new Int8Array(4 * SQUARES);
for (const d of DIRECTIONS)
  for (let s = 0; s < SQUARES; s++) {
    const [x, y] = [(s % SIZE) + DX[d], (s >> 3) + DY[d]];
    NEXT[d * SQUARES + s] = x < 0 || x >= SIZE || y < 0 || y >= SIZE ? -1 : y * SIZE + x;
  }
const next = (square: number, direction: number) => NEXT[direction * SQUARES + square];
const apart = (a: number, b: number) =>
  Math.abs((a % SIZE) - (b % SIZE)) + Math.abs((a >> 3) - (b >> 3));

export type Random = () => number;
/** A small random number generator that can be repeated from its seed */
export function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Random numbers that identify a floor, for remembering positions already searched
const hashing = seeded(3600);
const HASH = Int32Array.from({ length: 4 * SQUARES }, () => hashing() * 4294967296);

export class Board {
  floor = new Uint8Array(SQUARES);
  at = [0, 0];
  points = [0, 0];
  left = [TURNS, TURNS];
  turn = 0;
  #high = 0;
  #low = 0;

  static random(random: Random) {
    const board = new Board();
    const shapes = [
      [2, 3],
      [3, 2],
      [2, 2],
    ];
    for (const [right, bottom] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      const [w, h] = shapes[Math.floor(random() * 3)];
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++)
          board.floor[(bottom ? 7 - j : j) * SIZE + (right ? 7 - i : i)] = Blocked;
    }
    const x = 2 + Math.floor(random() * 2);
    const y = 2 + Math.floor(random() * 4);
    board.at = [y * SIZE + x, y * SIZE + 7 - x];
    return board;
  }

  copy() {
    const board = new Board();
    board.floor.set(this.floor);
    board.at = [...this.at];
    board.points = [...this.points];
    board.left = [...this.left];
    board.turn = this.turn;
    board.#high = this.#high;
    board.#low = this.#low;
    return board;
  }

  get over() {
    return this.left[0] + this.left[1] === 0;
  }

  /** The same for two boards when their floors, workers and turns left match */
  get key() {
    const { at, left, turn } = this;
    const workers = at[turn] | (at[1 - turn] << 6) | (left[turn] << 12) | (left[1 - turn] << 18);
    const mixed = Math.imul(workers ^ 0x5bd1e995, 0x9e3779b1);
    return ((this.#high ^ (mixed >>> 7)) & 0x1fffff) * 4294967296 + ((this.#low ^ mixed) >>> 0);
  }

  #set(square: number, floor: number) {
    const before = this.floor[square];
    // Each floor type has two random numbers a square, so undoing a change restores the key
    if (before === Primed || before === Carpet) this.#mix(square, before);
    if (floor === Primed || floor === Carpet) this.#mix(square, floor);
    this.floor[square] = floor;
  }
  #mix(square: number, floor: number) {
    const i = (floor === Primed ? 0 : 2 * SQUARES) + 2 * square;
    this.#high ^= HASH[i];
    this.#low ^= HASH[i + 1];
  }

  /** Every move except guesses */
  moves(): Move[] {
    const { floor, at, turn } = this;
    const me = at[turn];
    const other = at[1 - turn];
    const canPaint = floor[me] === Space;
    const moves: Move[] = [];
    for (const d of DIRECTIONS) {
      let s = next(me, d);
      if (s >= 0 && s !== other && (floor[s] === Space || floor[s] === Carpet)) {
        moves.push(moveOf(Kind.Walk, d));
        if (canPaint) moves.push(moveOf(Kind.Paint, d));
      }
      for (let n = 1; n < SIZE && s >= 0 && s !== other && floor[s] === Primed; n++) {
        moves.push(moveOf(Kind.Carpet, d, n));
        s = next(s, d);
      }
    }
    return moves;
  }

  /** Where a move ends */
  end(move: Move, from = this.at[this.turn]) {
    if (kindOf(move) === Kind.Guess) return from;
    const steps = kindOf(move) === Kind.Carpet ? detailOf(move) : 1;
    for (let i = 0; i < steps; i++) from = next(from, directionOf(move));
    return from;
  }

  play(move: Move) {
    const { turn } = this;
    let s = this.at[turn];
    const d = directionOf(move);
    const kind = kindOf(move);
    if (kind === Kind.Paint) {
      this.#set(s, Primed);
      this.points[turn] += 1;
      s = next(s, d);
    } else if (kind === Kind.Walk) s = next(s, d);
    else if (kind === Kind.Carpet) {
      const length = detailOf(move);
      for (let i = 0; i < length; i++) {
        s = next(s, d);
        this.#set(s, Carpet);
      }
      this.points[turn] += CARPET_POINTS[length];
    }
    this.at[turn] = s;
    this.left[turn]--;
    this.turn = 1 - turn;
  }

  /** Takes back a move that started from a square */
  undo(move: Move, from: number) {
    const turn = (this.turn = 1 - this.turn);
    const kind = kindOf(move);
    this.left[turn]++;
    if (kind === Kind.Paint) {
      this.#set(from, Space);
      this.points[turn] -= 1;
    } else if (kind === Kind.Carpet) {
      const length = detailOf(move);
      let s = from;
      for (let i = 0; i < length; i++) {
        s = next(s, directionOf(move));
        this.#set(s, Primed);
      }
      this.points[turn] -= CARPET_POINTS[length];
    }
    this.at[turn] = from;
  }
}

// ---- The rat ----

export const NOISES = ['squeak', 'scratch', 'squeal'] as const;
// How likely each noise is on each type of floor
const NOISE = [
  [0.7, 0.15, 0.15], // space
  [0.1, 0.8, 0.1], // primed
  [0.1, 0.1, 0.8], // carpet
  [0.5, 0.3, 0.2], // blocked
];
// How likely the distance is to be off by -1, 0, 1 or 2
const OFF = [0.12, 0.7, 0.12, 0.06];

export interface Clue {
  noise: number;
  distance: number;
}
export interface Guess {
  square: number;
  caught: boolean;
}

const pick = (chances: ArrayLike<number>, random: Random) => {
  let r = random();
  for (let i = 0; i < chances.length; i++) if ((r -= chances[i]) < 0) return i;
  return chances.length - 1;
};

/** Where the rat goes from each square: mostly nowhere, otherwise usually along a loop */
export class RatPaths {
  /** Five a square: stay, up, down, left, right */
  chances = new Float64Array(5 * SQUARES);
  /** Where a new rat is likely to be after its 1,000-step head start */
  start = new Float64Array(SQUARES);

  constructor(random: Random) {
    const clockwise = random() < 0.5 ? 1 : -1;
    for (let s = 0; s < SQUARES; s++) {
      // Each square belongs to one of four rings around the middle
      const [x, y] = [(s % SIZE) - 3.5, (s >> 3) - 3.5];
      const ring = Math.max(Math.abs(x), Math.abs(y));
      const along =
        y === -ring && x < ring ? 3 : x === ring && y < ring ? 1 : y === ring && x > -ring ? 2 : 0;
      const back =
        y === -ring && x > -ring ? 2 : x === -ring && y < ring ? 1 : y === ring && x < ring ? 3 : 0;
      const loop = clockwise > 0 ? along : back;
      let sum = 0;
      for (let i = 0; i < 5; i++) {
        const open = i === 0 || next(s, i - 1) >= 0;
        const chance = i === 0 ? 0.6 : i - 1 === loop ? 0.22 : 0.06;
        this.chances[5 * s + i] = open ? chance * (0.9 + 0.2 * random()) : 0;
        sum += this.chances[5 * s + i];
      }
      for (let i = 0; i < 5; i++) this.chances[5 * s + i] /= sum;
    }
    this.start[0] = 1;
    for (let i = 0; i < 1000; i++) this.start = this.spread(this.start);
  }

  /** One step: the chance of the rat being on each square after it moves */
  spread(from: Float64Array) {
    const to = new Float64Array(SQUARES);
    for (let s = 0; s < SQUARES; s++) {
      if (!from[s]) continue;
      to[s] += from[s] * this.chances[5 * s];
      for (const d of DIRECTIONS) {
        const chance = this.chances[5 * s + d + 1];
        if (chance) to[next(s, d)] += from[s] * chance;
      }
    }
    return to;
  }

  step(from: number, random: Random) {
    const i = pick(this.chances.subarray(5 * from, 5 * from + 5), random);
    return i === 0 ? from : next(from, i - 1);
  }
}

const clueFrom = (board: Board, rat: number, random: Random): Clue => ({
  noise: pick(NOISE[board.floor[rat]], random),
  distance: Math.max(0, apart(board.at[board.turn], rat) + pick(OFF, random) - 1),
});

/** A hidden Markov model: how likely the rat is to be on each of the 64 squares */
export class RatBelief {
  chance: Float64Array;
  #paths: RatPaths;

  constructor(paths: RatPaths) {
    this.#paths = paths;
    this.chance = paths.start.slice();
  }

  update(board: Board, clue: Clue, guesses: (Guess | undefined)[]) {
    if (guesses.some((guess) => guess?.caught)) {
      this.chance = this.#paths.start.slice();
      return;
    }
    const now = this.#paths.spread(this.chance);
    const me = board.at[board.turn];
    let sum = 0;
    for (let s = 0; s < SQUARES; s++) {
      const off = OFF[clue.distance - apart(s, me) + 1] ?? 0;
      now[s] *= NOISE[board.floor[s]][clue.noise] * off;
      if (guesses.some((guess) => guess?.square === s)) now[s] = 0;
      sum += now[s];
    }
    if (sum > 1e-9) this.chance = now.map((chance) => chance / sum);
  }

  best() {
    let square = 0;
    for (let s = 1; s < SQUARES; s++) if (this.chance[s] > this.chance[square]) square = s;
    const chance = this.chance[square];
    return { square, chance, worth: chance * RAT.caught + (1 - chance) * RAT.missed };
  }
}

// ---- The players ----

export interface Thought {
  move: Move;
  why: 'search' | 'carpet' | 'rat' | 'stuck';
  /** Moves ahead, or random games for Monte Carlo */
  depth: number;
  positions: number;
  /** The moves it expects next, starting with its own */
  line: Move[];
}
export interface Player {
  belief: RatBelief;
  play(board: Board, clue: Clue, guesses: (Guess | undefined)[], limit: Limit): Thought;
}
export interface Limit {
  ms?: number;
  depth?: number;
}

const instant = (move: Move, why: Thought['why']): Thought => ({
  move,
  why,
  depth: 0,
  positions: 0,
  line: [move],
});
const carpetPoints = (move: Move) =>
  kindOf(move) === Kind.Carpet ? CARPET_POINTS[detailOf(move)] : 0;
const bestCarpet = (moves: Move[]) =>
  moves.reduce((best, move) => (carpetPoints(move) > carpetPoints(best) ? move : best), 0);

const EXACT = 0;
const LOWER = 1;
const UPPER = 2;
const MAX_REMEMBERED = 80_000;
const OUT_OF_TIME = NaN;

export class AlphaBeta implements Player {
  belief: RatBelief;
  #trail: number[] = []; // its last 8 squares
  #guessPause = 0;
  #newRatPause = 0;
  #seen = new Map<number, { depth: number; flag: number; score: number; move: Move }>();
  #killers: Move[][] = [];
  #history = new Float64Array(256);
  #positions = 0;
  #deadline = Infinity;

  constructor(paths: RatPaths) {
    this.belief = new RatBelief(paths);
  }

  play(board: Board, clue: Clue, guesses: (Guess | undefined)[], limit: Limit): Thought {
    const me = board.at[board.turn];
    const left = board.left[board.turn];
    this.#newRatPause = guesses.some((g) => g?.caught) ? 12 : Math.max(0, this.#newRatPause - 1);
    this.belief.update(board, clue, guesses);
    this.#guessPause = Math.max(0, this.#guessPause - 1);
    this.#seen.clear();
    this.#killers = [];
    this.#positions = 0;
    const thought = this.#decide(board, me, left, limit);
    this.#trail = [...this.#trail, me].slice(-8);
    return thought;
  }

  #decide(board: Board, me: number, left: number, limit: Limit): Thought {
    const all = board.moves();
    // A one-square carpet loses a point, so only roll one when there's nothing else
    const better = all.filter((m) => !(kindOf(m) === Kind.Carpet && detailOf(m) === 1));
    const moves = better.length ? better : all;
    const rat = this.belief.best();
    const carpet = bestCarpet(moves);
    const points = carpetPoints(carpet);

    // Guess only when it's worth more than 3 points, which takes 83% certainty
    const ready = TURNS - left >= 12 && !this.#guessPause && !this.#newRatPause;
    if (rat.worth > 3 && ready && rat.worth > (points || 2)) {
      this.#guessPause = 5;
      return instant(guessOf(rat.square), 'rat');
    }
    if (!moves.length) {
      this.#guessPause = Math.max(this.#guessPause, 5);
      return instant(guessOf(rat.square), 'stuck');
    }

    // Roll a good carpet now, unless waiting would make it much longer and nobody can steal it
    if (points >= 4) {
      const gain = this.#gainFromWaiting(board, me, carpet);
      const stealable = next(board.end(carpet), directionOf(carpet)) === board.at[1 - board.turn];
      if (stealable || left <= 14 || points >= 10 || gain <= 4) return instant(carpet, 'carpet');
    }

    let ordered = this.#order(moves, 0);
    this.#deadline = limit.ms === undefined ? Infinity : performance.now() + limit.ms;
    let best = ordered[0];
    let depth = 0;
    let line = [best];
    for (let d = 2; d < 30 && d <= (limit.depth ?? 29); d++) {
      const found = this.#root(board, ordered, d);
      if (found === undefined) break;
      best = found;
      depth = d;
      line = this.#line(board, best, d);
      ordered = [best, ...ordered.filter((move) => move !== best)];
      // Nothing deeper to see once it reaches the end of the game
      if (d >= board.left[0] + board.left[1]) break;
    }
    return { move: best, why: 'search', depth, positions: this.#positions, line };
  }

  #root(board: Board, moves: Move[], depth: number) {
    const me = board.at[board.turn];
    const trail = this.#trail;
    let best: Move | undefined;
    let alpha = -Infinity;
    for (const move of moves) {
      board.play(move);
      let score = -this.#search(board, -Infinity, -alpha, depth - 1, 1);
      board.undo(move, me);
      if (Number.isNaN(score)) return;
      // Walking back and forth wastes turns
      const end = board.end(move);
      if (end === trail.at(-2)) score -= 50;
      else if (end === trail.at(-4)) score -= 25;
      else if (end === trail.at(-6)) score -= 12;
      if (best === undefined || score > alpha) {
        best = move;
        alpha = score;
      }
    }
    return best;
  }

  /** The best score the player to move can force, looking this many moves ahead */
  #search(board: Board, alpha: number, beta: number, depth: number, ply: number): number {
    this.#positions++;
    if (this.#positions % 64 === 0 && performance.now() > this.#deadline) return OUT_OF_TIME;
    if (depth === 0 || board.over) return evaluate(board);

    const key = board.key;
    const seen = this.#seen.get(key);
    if (seen && seen.depth >= depth) {
      if (seen.flag === EXACT) return seen.score;
      if (seen.flag === LOWER) alpha = Math.max(alpha, seen.score);
      else beta = Math.min(beta, seen.score);
      if (alpha >= beta) return seen.score;
    }

    const moves = board.moves();
    if (!moves.length) return evaluate(board);
    const from = board.at[board.turn];
    const floor = alpha;
    let best = -Infinity;
    let bestMove = moves[0];
    for (const move of this.#order(moves, ply)) {
      board.play(move);
      const score = -this.#search(board, -beta, -alpha, depth - 1, ply + 1);
      board.undo(move, from);
      if (Number.isNaN(score)) return OUT_OF_TIME;
      if (score > best) {
        best = score;
        bestMove = move;
      }
      alpha = Math.max(alpha, best);
      // The other player already has something better, so the rest can't matter
      if (alpha >= beta) {
        if (kindOf(move) !== Kind.Carpet && this.#killers[ply]?.[0] !== move)
          this.#killers[ply] = [move, ...(this.#killers[ply] ?? [])].slice(0, 2);
        this.#history[move] += depth * depth;
        break;
      }
    }
    if (this.#seen.size < MAX_REMEMBERED) {
      const flag = best <= floor ? UPPER : best >= beta ? LOWER : EXACT;
      this.#seen.set(key, { depth, flag, score: best, move: bestMove });
    }
    return best;
  }

  // Likely good moves first, because that lets the search skip more
  #order(moves: Move[], ply: number) {
    const killers = this.#killers[ply] ?? [];
    const rank = (move: Move) => {
      if (kindOf(move) === Kind.Carpet) return -1e12 - carpetPoints(move);
      const tier = killers.includes(move) ? 1 : kindOf(move) === Kind.Paint ? 2 : 3;
      return tier * 1e12 - this.#history[move];
    };
    const ranks = new Map(moves.map((move) => [move, rank(move)]));
    return moves.sort((a, b) => ranks.get(a)! - ranks.get(b)!);
  }

  // Points added by painting further before rolling this carpet
  #gainFromWaiting(board: Board, from: number, carpet: Move) {
    const length = detailOf(carpet);
    let gain = 0;
    let s = next(board.end(carpet, from), directionOf(carpet));
    for (let n = length + 1; n <= 7 && s >= 0 && board.floor[s] === Space; n++) {
      gain = Math.max(gain, CARPET_POINTS[n] - CARPET_POINTS[length]);
      s = next(s, directionOf(carpet));
    }
    return gain;
  }

  #line(board: Board, first: Move, depth: number) {
    const after = board.copy();
    const line = [first];
    after.play(first);
    while (line.length < Math.min(depth, 6)) {
      const seen = this.#seen.get(after.key);
      if (!seen) break;
      line.push(seen.move);
      after.play(seen.move);
    }
    return line;
  }
}

/** How good a position looks for the player to move, without searching any further */
export function evaluate(board: Board) {
  const { floor, at, points, turn } = board;
  const [me, other] = [at[turn], at[1 - turn]];
  const left = board.left[turn];
  const time = left / TURNS + 0.5;
  const early = Math.max(0, (left - 18) / 22);
  let score = (left <= 15 ? 2.5 : 1) * (points[turn] - points[1 - turn]);
  score += 2.5 * time * (readyCarpet(floor, me) - readyCarpet(floor, other));
  score += 0.9 * time * (carpetOneStepAway(floor, me) - carpetOneStepAway(floor, other));
  score += 1.2 * time * (Number(floor[me] === Space) - Number(floor[other] === Space));
  score += 0.25 * (roomToMove(floor, me) - roomToMove(floor, other));
  if (early) score += 2.5 * early * (openRun(floor, me, other) - openRun(floor, other, other));
  return score;
}

/** The best carpet that can be rolled from a square right now */
function readyCarpet(floor: Uint8Array, from: number) {
  let best = 0;
  for (const d of DIRECTIONS) {
    let length = 0;
    for (let s = next(from, d); s >= 0 && floor[s] === Primed; s = next(s, d)) length++;
    if (length >= 2) best = Math.max(best, CARPET_POINTS[length]);
  }
  return best;
}
function carpetOneStepAway(floor: Uint8Array, from: number) {
  let best = 0;
  for (const d of DIRECTIONS) {
    const s = next(from, d);
    if (s >= 0 && floor[s] === Space) best = Math.max(best, readyCarpet(floor, s));
  }
  return best;
}
/** Empty squares within two steps */
function roomToMove(floor: Uint8Array, from: number) {
  const found = [from];
  let checked = 0;
  for (let step = 0; step < 2; step++) {
    for (const end = found.length; checked < end; checked++)
      for (const d of DIRECTIONS) {
        const s = next(found[checked], d);
        if (s >= 0 && floor[s] === Space && !found.includes(s)) found.push(s);
      }
  }
  return found.length - 1;
}
/** The best carpet that could still be painted from a square, stopping at a worker in the way */
function openRun(floor: Uint8Array, from: number, worker: number) {
  let best = 0;
  for (const d of DIRECTIONS) {
    let length = 0;
    for (let s = next(from, d); s >= 0 && s !== worker && floor[s] < Carpet; s = next(s, d))
      length++;
    if (length >= 2) best = Math.max(best, CARPET_POINTS[length]);
  }
  return best;
}

/** Looks only at the current turn: extends lines, rolls carpets, and guesses when it seems worth it */
export class Greedy implements Player {
  belief: RatBelief;
  #random: Random;
  #guessPause = 0;

  constructor(paths: RatPaths, random: Random) {
    this.belief = new RatBelief(paths);
    this.#random = random;
  }

  play(board: Board, clue: Clue, guesses: (Guess | undefined)[]): Thought {
    this.belief.update(board, clue, guesses);
    this.#guessPause = Math.max(0, this.#guessPause - 1);
    const moves = board.moves();
    const rat = this.belief.best();
    const carpet = bestCarpet(moves);
    const points = carpetPoints(carpet);
    if (!moves.length || (rat.worth > 1 && rat.worth > points && !this.#guessPause)) {
      this.#guessPause = 3;
      return instant(guessOf(rat.square), 'rat');
    }

    const me = board.at[board.turn];
    let best = moves[0];
    let most = -Infinity;
    for (const move of moves) {
      const d = directionOf(move);
      let score = this.#random() * 0.5; // breaks ties
      if (kindOf(move) === Kind.Carpet) score += points >= 4 ? 100 * carpetPoints(move) : -5;
      else {
        // The line this step would leave behind, and the space to keep it going
        let line = kindOf(move) === Kind.Paint ? 1 : 0;
        for (let s = next(me, d ^ 1); s >= 0 && board.floor[s] === Primed; s = next(s, d ^ 1))
          line++;
        let ahead = 0;
        for (let s = next(me, d); s >= 0 && board.floor[s] === Space; s = next(s, d)) ahead++;
        score += kindOf(move) === Kind.Paint ? 10 + 3 * line + ahead : Math.min(ahead, 3);
      }
      if (score > most) [most, best] = [score, move];
    }
    return instant(best, kindOf(best) === Kind.Carpet ? 'carpet' : 'search');
  }
}

interface Node {
  moves: Move[]; // not tried yet
  move: Move;
  parent?: Node;
  children: Node[];
  visits: number;
  total: number; // for the player who made the move
}
const ROLLOUT = 12; // moves in each random game

/** Monte Carlo tree search: plays many random games and picks the move that was tried most */
export class MonteCarlo implements Player {
  belief: RatBelief;
  #random: Random;
  #guessPause = 0;

  constructor(paths: RatPaths, random: Random) {
    this.belief = new RatBelief(paths);
    this.#random = random;
  }

  play(board: Board, clue: Clue, guesses: (Guess | undefined)[], limit: Limit): Thought {
    this.belief.update(board, clue, guesses);
    this.#guessPause = Math.max(0, this.#guessPause - 1);
    const moves = board.moves();
    const rat = this.belief.best();
    const carpet = bestCarpet(moves);
    const points = carpetPoints(carpet);
    const ready = board.left[board.turn] <= TURNS - 10 && !this.#guessPause;
    if (!moves.length || (rat.worth > 1 && rat.worth > points && ready)) {
      this.#guessPause = 4;
      return instant(guessOf(rat.square), moves.length ? 'rat' : 'stuck');
    }
    if (points >= 4) return instant(carpet, 'carpet');
    return this.#simulate(board, limit);
  }

  #simulate(board: Board, limit: Limit): Thought {
    const deadline = performance.now() + (limit.ms ?? 50);
    const root = this.#node(board, -1);
    let games = 0;
    let positions = 0;
    while (games % 8 !== 0 || performance.now() < deadline) {
      const now = board.copy();
      let node = root;
      // Follow the most promising moves down to one with something untried
      while (!node.moves.length && node.children.length) {
        node = this.#promising(node);
        now.play(node.move);
      }
      if (node.moves.length) {
        const i = Math.floor(this.#random() * node.moves.length);
        const [move] = node.moves.splice(i, 1);
        now.play(move);
        const child = this.#node(now, move, node);
        node.children.push(child);
        node = child;
      }
      const mover = 1 - now.turn; // who just moved
      for (let i = 0; i < ROLLOUT && !now.over; i++) {
        const options = now.moves();
        if (!options.length) break;
        now.play(this.#likely(options));
        positions++;
      }
      // Turn the final lead into a value from 0 to 1
      const lead = now.points[mover] - now.points[1 - mover];
      let value = 1 / (1 + Math.exp(-lead / 4));
      for (let n: Node | undefined = node; n; n = n.parent) {
        n.visits++;
        n.total += value;
        value = 1 - value;
      }
      games++;
    }
    const line: Move[] = [];
    for (let n = root; n.children.length && line.length < 6;) {
      n = n.children.reduce((a, b) => (b.visits > a.visits ? b : a));
      if (n.visits < 5 && line.length) break;
      line.push(n.move);
    }
    return { move: line[0], why: 'search', depth: games, positions, line };
  }

  #node(board: Board, move: Move, parent?: Node): Node {
    const moves = board.over ? [] : board.moves();
    return { moves, move, parent, children: [], visits: 0, total: 0 };
  }

  // UCB1: moves that did well, plus a bonus for ones that have hardly been tried
  #promising(node: Node) {
    let best = node.children[0];
    let most = -Infinity;
    const log = Math.log(node.visits);
    for (const child of node.children) {
      const score = child.total / child.visits + EXPLORE * Math.sqrt(log / child.visits);
      if (score > most) [most, best] = [score, child];
    }
    return best;
  }

  // Random, but leaning toward carpets and painting
  #likely(moves: Move[]) {
    const carpet = bestCarpet(moves);
    if (carpetPoints(carpet) > 0 && this.#random() < 0.5) return carpet;
    if (this.#random() < 0.6) {
      const paint = moves.filter((move) => kindOf(move) === Kind.Paint);
      if (paint.length) return paint[Math.floor(this.#random() * paint.length)];
    }
    return moves[Math.floor(this.#random() * moves.length)];
  }
}
const EXPLORE = 0.4;

// ---- A whole game ----

/** One game: the board, the hidden rat, and what each player has been told */
export class Match {
  board: Board;
  paths: RatPaths;
  rat: number;
  clue!: Clue;
  guesses: (Guess | undefined)[] = []; // the last two turns, newest last
  #random: Random;

  constructor(random: Random) {
    this.#random = random;
    this.board = Board.random(random);
    this.paths = new RatPaths(random);
    this.rat = pick(this.paths.start, random);
    this.#listen();
  }

  play(move: Move) {
    const player = this.board.turn;
    let guess: Guess | undefined;
    if (kindOf(move) === Kind.Guess) {
      const square = detailOf(move);
      guess = { square, caught: square === this.rat };
      if (guess.caught) this.rat = pick(this.paths.start, this.#random);
      this.board.points[player] += guess.caught ? RAT.caught : RAT.missed;
    }
    this.board.play(move);
    this.guesses = [this.guesses.at(-1), guess];
    if (!this.board.over) this.#listen();
  }

  // The rat moves before every turn, then the player whose turn it is hears it
  #listen() {
    this.rat = this.paths.step(this.rat, this.#random);
    this.clue = clueFrom(this.board, this.rat, this.#random);
  }
}

export const opponents = { greedy: Greedy, montecarlo: MonteCarlo };
export type Opponent = keyof typeof opponents;

/** A match with both players ready. My agent goes first in every other game. */
export function setUp(seed: number, opponent: Opponent) {
  const random = seeded(seed);
  const match = new Match(random);
  const mine = seed % 2;
  const players: Player[] = [];
  players[mine] = new AlphaBeta(match.paths);
  players[1 - mine] = new opponents[opponent](match.paths, random);
  /** Plays one turn */
  const turn = (limit: Limit) => {
    const thought = players[match.board.turn].play(match.board, match.clue, match.guesses, limit);
    match.play(thought.move);
    return thought;
  };
  return { match, mine, players, turn };
}

/** Plays a whole game and returns my agent's lead at the end */
export function playGame(seed: number, opponent: Opponent, limit: Limit) {
  const { match, mine, turn } = setUp(seed, opponent);
  while (!match.board.over) turn(limit);
  return match.board.points[mine] - match.board.points[1 - mine];
}
