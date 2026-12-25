// A small stand-in for Sage, the coach in Meal Quest: it finds a time to eat in a day's calendar
// and writes one text about it. The real app had Claude write the texts. Here fixed rules do it,
// with made-up places, so nothing is sent anywhere. Times are minutes after midnight.

const HOUR = 60;
export const DAY = { start: 7 * HOUR, end: 22 * HOUR };
export const STEP = 15;

type Place = keyof typeof food;
export type MealId = 'lunch' | 'dinner';

export interface CalendarEvent {
  id: string;
  /** Follows "your" in a text */
  name: string;
  start: number;
  length: number;
  place?: Place;
  /** Already at the place this long before the start */
  there?: number;
  /** Can't eat for this long before the start, e.g. while boarding */
  boarding?: number;
  /** Where you are for the rest of the day afterwards */
  leadsTo?: Place;
}

export interface Lifestyle {
  id: string;
  name: string;
  about: string;
  base: Place;
  events: CalendarEvent[];
}

// What to eat in each place: sitting down, or taken along when there's no gap later
const food = {
  home: {
    lunch: 'Eggs with spinach on toast, from your own kitchen',
    dinner: 'Bean chili from your own kitchen, with extra for tomorrow',
    toGo: 'pack a chicken and hummus wrap from your kitchen',
  },
  hotel: {
    lunch: 'The chicken salad at the hotel cafe',
    dinner: 'Grilled fish with vegetables at the hotel restaurant',
    toGo: 'pick up a turkey sandwich and fruit at the hotel cafe',
  },
  office: {
    lunch: 'Lentil soup and a side salad at the cafe downstairs',
    dinner: 'A chicken rice bowl at the cafe downstairs',
    toGo: 'pick up a chicken wrap and an apple at the cafe downstairs',
  },
  airport: {
    lunch: 'A grain bowl with chicken and greens at the market by your gate',
    dinner: 'A salmon salad and a big water at the market by your gate',
    toGo: 'pick up a grain bowl and a big water at the market by your gate',
  },
  station: {
    lunch: 'A bean burrito bowl at the station food hall',
    dinner: 'Noodle soup with vegetables at the station food hall',
    toGo: 'pick up a veggie wrap and nuts at the station shop',
  },
  campus: {
    lunch: 'The stir-fry station at the dining hall, with double vegetables',
    dinner: 'Roast chicken and the salad bar at the dining hall',
    toGo: 'fill a to-go box at the dining hall salad bar',
  },
  town: {
    lunch: 'A burrito bowl with extra beans at the place around the corner',
    dinner: 'Chicken shawarma with salad at the place around the corner',
    toGo: 'pick up a falafel wrap at the place around the corner',
  },
  family: {
    lunch: "Whatever your family's having, starting with the vegetables",
    dinner: "Whatever your family's having, starting with the vegetables",
    toGo: "pack a box of your family's leftovers",
  },
};

export const lifestyles: Lifestyle[] = [
  {
    id: 'traveler',
    name: 'The Traveler',
    about: 'Eats between gates',
    base: 'hotel',
    events: [
      {
        id: 'a',
        name: 'client meeting',
        start: 11 * HOUR,
        length: 120,
        place: 'office',
        there: 30,
        leadsTo: 'office',
      },
      {
        id: 'b',
        name: 'flight',
        start: 16 * HOUR,
        length: 300,
        place: 'airport',
        there: 120,
        boarding: 30,
        leadsTo: 'hotel',
      },
    ],
  },
  {
    id: 'homebound',
    name: 'The Homebound',
    about: 'Works and cooks at home',
    base: 'home',
    events: [
      { id: 'a', name: 'team call', start: 12 * HOUR, length: 90 },
      { id: 'b', name: 'school pickup', start: 15 * HOUR, length: 45, place: 'town' },
      { id: 'c', name: 'soccer practice', start: 17.5 * HOUR, length: 120, place: 'town' },
    ],
  },
  {
    id: 'regular',
    name: 'The Regular',
    about: 'Lives on the dining hall',
    base: 'campus',
    events: [
      { id: 'a', name: 'lecture', start: 11 * HOUR, length: 75 },
      { id: 'b', name: 'lab', start: 14 * HOUR, length: 180 },
      { id: 'c', name: 'study group', start: 18 * HOUR, length: 120 },
    ],
  },
  {
    id: 'wanderer',
    name: 'The Wanderer',
    about: 'Some home, some travel',
    base: 'home',
    events: [
      {
        id: 'a',
        name: 'dentist visit',
        start: 11.5 * HOUR,
        length: 60,
        place: 'town',
        leadsTo: 'town',
      },
      {
        id: 'b',
        name: 'train',
        start: 17 * HOUR,
        length: 180,
        place: 'station',
        there: 45,
        boarding: 15,
        leadsTo: 'family',
      },
    ],
  },
];

const meals: Record<MealId, { from: number; ideal: number; to: number }> = {
  lunch: { from: 11.5 * HOUR, ideal: 12.5 * HOUR, to: 14 * HOUR },
  dinner: { from: 17.5 * HOUR, ideal: 18.5 * HOUR, to: 20.5 * HOUR },
};
export const EATING = 30;
const NOTICE = 30; // texts this long before the meal

export const clock = (time: number) => {
  const hour = Math.floor(time / HOUR) % 24;
  const minutes = String(Math.floor(time) % HOUR).padStart(2, '0');
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'AM' : 'PM'}`;
};
export const endOf = (event: CalendarEvent) => event.start + event.length;
export const blockedFrom = (event: CalendarEvent) => event.start - (event.boarding ?? 0);

export interface MealPlan {
  meal: MealId;
  /** When to eat, or to pick the food up */
  at: number;
  textAt: number;
  toGo: boolean;
  text: string;
}

const eventAt = (events: CalendarEvent[], time: number) =>
  events.find((event) => blockedFrom(event) <= time && time < endOf(event));

const isFree = (events: CalendarEvent[], from: number, length: number) =>
  !events.some((event) => blockedFrom(event) < from + length && from < endOf(event));

export function placeAt({ base, events }: Lifestyle, time: number): Place {
  const byStart = [...events].sort((a, b) => a.start - b.start);
  const here = byStart.find((e) => e.place && e.start - (e.there ?? 0) <= time && time < endOf(e));
  const moved = byStart.findLast((e) => e.leadsTo && endOf(e) <= time);
  return here?.place ?? moved?.leadsTo ?? base;
}

/** The best time left for a meal, or nothing when the day has no room for it */
export function planMeal(life: Lifestyle, meal: MealId, now: number): MealPlan | undefined {
  const { from, ideal, to } = meals[meal];
  const { events } = life;
  const earliest = Math.ceil(now / STEP) * STEP;
  const plan = (at: number, toGo: boolean, text: string): MealPlan => ({
    meal,
    at,
    textAt: Math.max(now, at - NOTICE),
    toGo,
    text,
  });

  let best: number | undefined;
  for (let at = Math.max(from, earliest); at <= to; at += STEP)
    if (isFree(events, at, EATING) && Math.abs(at - ideal) < Math.abs((best ?? Infinity) - ideal))
      best = at;
  if (best !== undefined) {
    const at = best;
    const dish = food[placeAt(life, at)][meal];
    return plan(at, false, `${reason(events, meal, at)} ${dish}.`);
  }

  // No gap at mealtime: take something along before the busy stretch starts
  let busy = from;
  while (busy <= to && !eventAt(events, busy)) busy += STEP;
  const cause = eventAt(events, busy);
  if (!cause) return;
  while (eventAt(events, busy - STEP)) busy -= STEP;
  const at = busy - EATING;
  if (at < earliest || !isFree(events, at, EATING)) return;
  // The food has to come from where you are, not where the event is
  const grab = food[placeAt(life, at)].toGo;
  return plan(
    at,
    true,
    `Your ${cause.name} at ${clock(cause.start)} leaves no gap for ${meal}. ` +
      `Around ${clock(at)}, ${grab}, and take it with you.`,
  );
}

function reason(events: CalendarEvent[], meal: MealId, at: number) {
  const name = meal === 'lunch' ? 'Lunch' : 'Dinner';
  const byStart = [...events].sort((a, b) => a.start - b.start);
  const next = byStart.find((event) => event.start >= at);
  const last = byStart.findLast((event) => endOf(event) <= at);
  if (next && next.start - at <= 2 * HOUR)
    return `Your ${next.name} is at ${clock(next.start)}, so have ${meal} at ${clock(at)}.`;
  if (last && at - endOf(last) <= HOUR)
    return `Your ${last.name} ends at ${clock(endOf(last))}, so have ${meal} at ${clock(at)}.`;
  return `Your calendar is clear around ${clock(at)}. ${name} time.`;
}
