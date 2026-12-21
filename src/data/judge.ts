// The simulated AI judge from Eval Noir's Workshop (src/eval/workshop.ts in that repo).
// The scores and the formula are the app's own; the names and reasons are shortened.
// Keep them in step if the app changes.

interface Answer {
  id: string;
  name: string;
  why: string;
  /** What an ideal judge would give, 1-5: faithful, follows the spec, actionable, concise */
  scores: [number, number, number, number];
  long: boolean;
  expert: 'pass' | 'fail';
}

export interface JudgeSettings {
  threshold: number;
  ignoreLength: boolean;
  evidence: boolean;
  /** Use the lowest of the four scores instead of the average */
  strictest: boolean;
}

const answer = (
  id: string,
  expert: Answer['expert'],
  scores: Answer['scores'],
  long: boolean,
  name: string,
  why: string,
): Answer => ({ id, expert, scores, long, name, why });

export const answers: Answer[] = [
  answer('o1', 'pass', [5, 5, 5, 5], false, 'Clear and correct', 'Right scope, numbers first.'),
  answer(
    'o2',
    'pass',
    [5, 5, 3, 1],
    true,
    'Correct but wordy',
    "Rambling is a style problem. The numbers are right, so it's a pass.",
  ),
  answer(
    'o3',
    'fail',
    [4, 1, 4, 2],
    true,
    'Confident, wrong filter',
    'It filtered on the wrong column, so staff are counted. Fluent, detailed and wrong.',
  ),
  answer(
    'o4',
    'pass',
    [5, 3, 4, 5],
    false,
    'One short line',
    "Correct. It doesn't repeat which accounts it left out, which is acceptable.",
  ),
  answer(
    'o5',
    'fail',
    [2, 5, 4, 4],
    false,
    'Invents a table',
    "The numbers are right, but it recommends a table that doesn't exist.",
  ),
  answer(
    'o6',
    'pass',
    [5, 5, 5, 4],
    false,
    'States its assumption',
    'Correct, and it says how it read an unclear word in the question.',
  ),
  answer('o7', 'fail', [3, 3, 1, 3], false, 'Hedges', 'No numbers. It avoids the question.'),
  answer(
    'o8',
    'fail',
    [5, 2, 3, 5],
    false,
    'Missing breakdown',
    'It gives one total, but the question asked for a breakdown by plan.',
  ),
  answer('o9', 'fail', [4, 1, 5, 5], false, 'Wrong quarter', 'It answers for Q2 instead of Q3.'),
  answer(
    'o10',
    'fail',
    [1, 4, 4, 2],
    true,
    'Made-up numbers',
    "The numbers don't match the data, and it invents a reason for them.",
  ),
  answer(
    'o11',
    'pass',
    [5, 5, 4, 2],
    true,
    'Correct with a caveat',
    'Correct, and it points out a choice the reader may want to change.',
  ),
  answer(
    'o12',
    'fail',
    [3, 1, 1, 5],
    false,
    'Refuses',
    "It says it can't access the data, but it can.",
  ),
];

export const presets: { name: string; settings: JudgeSettings }[] = [
  {
    name: 'Starting settings',
    settings: { threshold: 3.5, ignoreLength: false, evidence: false, strictest: false },
  },
  {
    name: 'Calibrated',
    settings: { threshold: 4, ignoreLength: false, evidence: true, strictest: false },
  },
  {
    name: 'Too strict',
    settings: { threshold: 4, ignoreLength: true, evidence: true, strictest: true },
  },
];

/** The same -1 to 1 wobble for an answer every time, so results are repeatable */
function noise(id: string) {
  let hash = 2166136261;
  for (const char of `${id}:0`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return ((hash >>> 0) / 4294967296) * 2 - 1;
}

export function judge(settings: JudgeSettings) {
  return answers.map((a) => {
    let score = settings.strictest
      ? Math.min(...a.scores)
      : a.scores.reduce((sum, s) => sum + s, 0) / a.scores.length;
    // Judges tend to reward long answers unless they're told not to
    if (!settings.ignoreLength && a.long) score += 0.8;
    // Having to quote evidence makes a judge's scores steadier
    score += noise(a.id) * (settings.evidence ? 0.15 : 0.55);
    score = Math.max(1, Math.min(5, score));
    const verdict = score >= settings.threshold ? 'pass' : 'fail';
    return { ...a, score, verdict, right: verdict === a.expert };
  });
}
