// Plays ByteFight in the background, so the page stays smooth while the agent thinks
import { Kind, detailOf, kindOf, playGame, setUp, type Opponent } from './bytefight';

export type Order =
  | { ask: 'game'; seed: number; opponent: Opponent }
  | { ask: 'turn'; ms: number }
  | { ask: 'games'; ms: number; opponent: Opponent };

let game: ReturnType<typeof setUp>;

/** What the page needs to draw the game */
function look() {
  const { match, mine, players } = game;
  const { board } = match;
  return {
    floor: [...board.floor],
    agent: { at: board.at[mine], points: board.points[mine], left: board.left[mine] },
    rival: {
      at: board.at[1 - mine],
      points: board.points[1 - mine],
      left: board.left[1 - mine],
    },
    agentNext: !board.over && board.turn === mine,
    over: board.over,
    rat: match.rat,
    belief: [...players[mine].belief.chance],
    guess: players[mine].belief.best(),
  };
}

function playTurn(ms: number) {
  const { match, mine, turn } = game;
  const before = match.board.copy();
  const { rat } = match; // where it was when this turn's noise was heard
  const byAgent = before.turn === mine;
  const start = performance.now();
  const thought = turn({ ms });
  const took = performance.now() - start;

  // Where the mover expects to go next. Every second move in the line is its own.
  const plan: number[] = [];
  for (const [i, move] of thought.line.entries()) {
    if (i % 2 === 0) plan.push(before.end(move));
    before.play(move);
  }
  const kind = kindOf(thought.move);
  return {
    ...look(),
    rat,
    last: {
      byAgent,
      kind,
      why: thought.why,
      detail: detailOf(thought.move),
      caught: kind === Kind.Guess && match.guesses[1]!.caught,
      depth: thought.depth,
      positions: thought.positions,
      took,
      plan,
    },
  };
}

export type View = ReturnType<typeof look> & Partial<ReturnType<typeof playTurn>>;
export type Answer = { view: View } | { lead: number };
const answer = (data: Answer) => postMessage(data);

addEventListener('message', ({ data }: MessageEvent<Order>) => {
  if (data.ask === 'game') {
    game = setUp(data.seed, data.opponent);
    answer({ view: look() });
  } else if (data.ask === 'turn') answer({ view: playTurn(data.ms) });
  else {
    // Keeps going until the page stops this worker
    for (let seed = Math.floor(Math.random() * 1e9); ; seed++)
      answer({ lead: playGame(seed, data.opponent, { ms: data.ms }) });
  }
});
