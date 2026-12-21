// Interactive request traces: one real request, step by step, shown on a project's page.
// Keyed by the project's file name in src/content/projects/.

export interface TraceStep {
  name: string;
  // The part of the code or the message involved, shown in a code font.
  code: string;
  detail: string;
}

export interface TraceScenario {
  name: string;
  outcome: string;
  steps: TraceStep[];
  // The status the request is refused with at the last step. Leave out when it succeeds.
  refused?: string;
}

export interface Trace {
  title: string;
  intro: string;
  // Every step name in order, so a refused request can show what it never reached.
  path: string[];
  scenarios: TraceScenario[];
}

const browser: TraceStep = {
  name: 'Browser',
  code: 'POST /api/me/current-read/sessions',
  detail:
    "Sends the pages read, today's date and two short reflections. It never sends a user id or a goal, because the server decides those.",
};
const sizeLimit: TraceStep = {
  name: 'Size limit',
  code: 'RequestBodyLimitFilter',
  detail:
    'Anything over 64 KB is refused before the rest of the app sees it, so one huge request cannot use up the memory.',
};
const login: TraceStep = {
  name: 'Login',
  code: 'SecurityConfig',
  detail:
    'Finds the login session that matches the cookie in PostgreSQL. It also checks a CSRF token, which stops other sites from sending requests as you.',
};
const api: TraceStep = {
  name: 'API',
  code: 'SessionService.logForCurrentRead',
  detail:
    'Checks the page count, reflections and date, then finds the one book this reader is currently reading.',
};

export const traces: Record<string, Trace> = {
  leaflore: {
    title: 'How a reading session becomes a leaf',
    intro: 'Follow one request from the browser to the database and back.',
    path: ['Browser', 'Size limit', 'Login', 'API', 'Database', 'Leaf'],
    scenarios: [
      {
        name: 'Normal',
        outcome: 'The session is saved and a leaf grows.',
        steps: [
          browser,
          sizeLimit,
          login,
          api,
          {
            name: 'Database',
            code: 'INSERT INTO reading_session',
            detail:
              "Saves one row with a copy of that day's goal, so changing the goal later never shrinks an old leaf.",
          },
          {
            name: 'Leaf',
            code: '201 Created',
            detail:
              "The page then loads the book's sessions again, so it draws what the database really saved. Each leaf is sized by pages read compared with that day's goal.",
          },
        ],
      },
      {
        name: 'Not logged in',
        outcome: 'The request stops at the login check.',
        refused: '401',
        steps: [
          browser,
          sizeLimit,
          {
            name: 'Login',
            code: '401 Unauthorized',
            detail:
              'No login session matches, so the request is refused here. The code that saves sessions never runs.',
          },
        ],
      },
      {
        name: 'No current book',
        outcome: 'The reader is logged in, but there is no book to add a leaf to.',
        refused: '409',
        steps: [
          browser,
          sizeLimit,
          login,
          {
            name: 'API',
            code: '409 Conflict',
            detail:
              "No book is marked as being read, so nothing is saved. The page doesn't send this request without a current book, but the API refuses it anyway.",
          },
        ],
      },
    ],
  },
};
