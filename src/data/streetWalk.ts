// A walk down a simulated street with AccessAble's warning rules, for the project page's demo.
// The rules, numbers and wording follow the app's Swift code (github.com/gtiosclub/accessable):
// crowds, approaches and steps, plus the team's path warnings and speech limit. What the camera
// would detect is simply known here. Distances are in metres; x is across the sidewalk (left is
// negative) and z is along it.

export type Kind = 'person' | 'bicycle' | 'obstacle';

export interface Thing {
  id: number;
  kind: Kind;
  x: number;
  z: number;
  /** Metres a second along the street; negative comes toward the walker. */
  speed: number;
  /** Starts moving once the walker has come this far. */
  after?: number;
}

export interface Said {
  text: string;
  urgent: boolean;
}

type Side = 'left' | 'right';

/** Something the app could say this frame. `commit` runs only if it's allowed through. */
interface Warning extends Said {
  priority: number; // 3 critical, 2 high, 1 normal
  hazard: boolean;
  commit: () => void;
}

interface Seen {
  thing: Thing;
  /** Position relative to the walker. */
  dx: number;
  dz: number;
  distance: number;
  degrees: number;
}

export const STEP = 1 / 60; // seconds
export const END = 50;
export const HALF_WIDTH = 2.4; // of the sidewalk
export const ROAD = { start: 27, end: 33 };
export const RADIUS: Record<Kind, number> = { person: 0.25, bicycle: 0.25, obstacle: 0.32 };
export const STEP_LENGTH = 0.5;

const FRAME = 6; // the app looks at the scene every 6th step, ten times a second
const WALKER = 0.22;
const CORRIDOR = 1; // the metre-wide strip ahead that counts as the path
const BANDS = [2.5, 1.2]; // warn, then "Stop"
const HYSTERESIS = 0.35;
const VIEW = 35; // degrees either side that the camera sees

const feet = (metres: number) => {
  const n = Math.max(1, Math.round(metres * 3.28084));
  return n === 1 ? '1 foot' : `${n} feet`;
};
const sideOf = (degrees: number) => (degrees < -15 ? 'left' : degrees > 15 ? 'right' : 'ahead');
const names: Record<Kind, string> = {
  person: 'Person',
  bicycle: 'Bicycle',
  obstacle: 'Obstacle',
};
const describe = (name: string, distance: number, degrees: number) => {
  const side = sideOf(degrees);
  return side === 'ahead'
    ? `${name} ${feet(distance)} ahead.`
    : `${name} slightly ${side}, ${feet(distance)}.`;
};

/** People standing together, as ids: three or more, each within 2 m of another. */
export interface Crowd {
  ids: number[];
  nearest: number;
  farthest: number;
  degrees: number;
  spread: number;
}

export function findCrowds(people: Seen[]): Crowd[] {
  const left = new Set(people.filter((p) => p.distance <= 12));
  const crowds: Crowd[] = [];
  const keep = (group: Seen[]) => {
    if (group.length < 3) return;
    const angles = group.map((p) => p.degrees);
    crowds.push({
      ids: group.map((p) => p.thing.id),
      nearest: group[0].distance,
      farthest: group.at(-1)!.distance,
      degrees: group[0].degrees,
      spread: Math.max(...angles) - Math.min(...angles),
    });
  };
  for (const first of left) {
    const group = [first];
    left.delete(first);
    for (const member of group) {
      for (const other of left) {
        if (Math.hypot(member.dx - other.dx, member.dz - other.dz) > 2) continue;
        left.delete(other);
        group.push(other);
      }
    }
    // A long queue isn't one crowd: split it wherever it runs more than 4 m deep
    group.sort((a, b) => a.distance - b.distance);
    let band: Seen[] = [];
    for (const person of group) {
      if (band.length && person.distance - band[0].distance > 4) {
        keep(band);
        band = [];
      }
      band.push(person);
    }
    keep(band);
  }
  return crowds.sort((a, b) => a.nearest - b.nearest);
}

/** Tracks which distance band something is in, ignoring flickers at the edges. */
class Band {
  now: number | null = null;
  said: number | null = null;
  saidAt = -Infinity;
  saidLast = -1;
  #next: number | null = null;
  #frames = 0;
  #seen = -Infinity;

  constructor(private confirm: number) {}

  observe(distance: number | null, time: number, clearAfter = 1) {
    if (distance === null) {
      this.#next = null;
      if (time - this.#seen > clearAfter) this.now = null;
      return;
    }
    this.#seen = time;
    let band = distance <= BANDS[1] ? 1 : distance <= BANDS[0] ? 0 : null;
    if (this.now !== null && (band ?? -1) < this.now && distance <= BANDS[this.now] + HYSTERESIS) {
      band = this.now;
    }
    if (band === this.now) {
      this.#next = null;
      return;
    }
    this.#frames = band === this.#next ? this.#frames + 1 : 1;
    this.#next = band;
    // Moving from a warning to "Stop" doesn't wait to be confirmed
    if (this.#frames >= this.confirm || (this.now !== null && band === 1 && this.confirm === 2)) {
      this.now = band;
      this.#next = null;
    }
  }

  spoke(time: number) {
    this.said = this.saidLast = this.now!;
    this.saidAt = time;
  }
}

export class StreetWalk {
  things: Thing[] = [];
  x = 0;
  z = 0;
  time = 0;
  done = false;
  bumps = 0;
  /** True while the walker follows the warnings; false when the visitor steers. */
  follows = true;
  /** What the app has said, and what it would have said by naming everything. */
  said: Said[] = [];
  named: Said[] = [];
  waiting: Said[] = [];
  crowds: Crowd[] = [];
  /** The thing the latest path or approach warning is about. */
  about: number | null = null;

  #ids = 0;
  #steps = 0;
  #aim = 0;
  #velocity = { x: 0, z: 0 };
  #holdUntil = 0;
  #slowUntil = 0;
  #stuck = 0;
  #tries = 0;
  #backUntil = 0;
  #clearSince = 0;
  #touching = new Set<number>();
  #plan: { side: Side | null; offset: number } = { side: null, offset: 0 };

  #path = new Band(2);
  #pathThing: number | null = null;
  #pathSide: Side | null = null;
  #sideSince = 0;
  #steppedDown = new Band(3);
  #steppedUp = new Band(3);
  #approaches = new Map<number, { level: number; frames: number; said: number; seen: number }>();
  #approachAt = -Infinity;
  #approachRecent = new Map<string, { level: number; at: number }>();
  #approachPriority = 0;
  #crowdText = '';
  #crowdAt = -Infinity;
  #crowdSeen = -Infinity;
  #spokenAt = -Infinity;
  #spokenPriority = 0;
  #spokenHazard = false;
  #namedAt = new Map<number, number>();
  #namingUntil = 0;

  constructor() {
    const place = (kind: Kind, x: number, z: number, speed = 0, after?: number) =>
      this.things.push({ id: this.#ids++, kind, x, z, speed, after });
    place('person', -1.7, 5);
    place('obstacle', 0.15, 8);
    place('person', 1.8, 12.5);
    place('person', -1.7, 26, -1, 8);
    for (const [x, z] of [
      [0.1, 20],
      [0.9, 19.6],
      [1.6, 20.3],
      [0.7, 21],
      [1.5, 21.4],
    ])
      place('person', x, z);
    place('bicycle', 0, 52, -3, 33.5);
    place('obstacle', -0.35, 45.5);
  }

  get aim() {
    return this.#aim;
  }

  /** Put something in the walker's way. */
  add(kind: Kind | 'crowd') {
    const across = [0, -0.25, 0.3][this.#ids % 3] + this.x;
    const put = (what: Kind, x: number, ahead: number, speed = 0) => {
      const edge = HALF_WIDTH - RADIUS[what];
      const spot = { x: Math.max(-edge, Math.min(edge, x)), z: this.z + ahead };
      // Never on top of something: move it along until there's room
      const taken = () =>
        this.things.some(
          (t) => Math.hypot(t.x - spot.x, t.z - spot.z) < RADIUS[t.kind] + RADIUS[what] + 0.1,
        );
      while (taken()) spot.z += 0.2;
      this.things.push({ id: this.#ids++, kind: what, ...spot, speed });
    };
    if (kind === 'crowd') {
      for (const [x, z] of [
        [0, 6.2],
        [0.75, 6.6],
        [-0.2, 7],
        [0.6, 7.4],
      ])
        put('person', across + x, z);
    } else if (kind === 'bicycle') put(kind, across, 13, -3);
    else put(kind, across, 6);
  }

  /** One step to the side, when the visitor is steering. */
  sidestep(side: Side) {
    this.#aim = this.#onSidewalk(this.#aim + (side === 'left' ? -STEP_LENGTH : STEP_LENGTH));
    this.#holdUntil = Math.min(this.#holdUntil, this.time);
  }

  step() {
    if (this.done) return;
    this.time += STEP;
    this.#move();
    if (this.#steps++ % FRAME === 0) this.#look();
    if (this.z >= END) this.done = true;
  }

  #onSidewalk(x: number) {
    const edge = HALF_WIDTH - 0.35;
    return Math.max(-edge, Math.min(edge, x));
  }

  #relative() {
    return this.things.map((thing): Seen => {
      const dx = thing.x - this.x;
      const dz = thing.z - this.z;
      const distance = Math.max(0, Math.hypot(dx, dz) - RADIUS[thing.kind]);
      return { thing, dx, dz, distance, degrees: (Math.atan2(dx, dz) * 180) / Math.PI };
    });
  }

  #move() {
    const walkerFree = (x: number, z: number) =>
      this.things.every(
        (t) => Math.hypot(t.x - x, t.z - z) >= RADIUS[t.kind] + WALKER || Math.abs(t.z - z) > 1,
      );
    for (const thing of this.things) {
      if (!thing.speed || (thing.after ?? 0) > this.z) continue;
      const way = Math.sign(thing.speed);
      const inTheWay = (x: number, z: number, radius: number) =>
        Math.abs(x - thing.x) < radius + RADIUS[thing.kind] &&
        (z - thing.z) * way > 0 &&
        (z - thing.z) * way < 0.9;
      if (inTheWay(this.x, this.z, WALKER)) continue;
      if (this.things.some((t) => t !== thing && inTheWay(t.x, t.z, RADIUS[t.kind]))) continue;
      thing.z += thing.speed * STEP;
    }

    const before = { x: this.x, z: this.z };
    const aside = Math.max(-0.9 * STEP, Math.min(0.9 * STEP, this.#aim - this.x));
    if (walkerFree(this.x + aside, this.z)) this.x += aside;

    let pace = this.time < this.#slowUntil ? 0.7 : 1.2;
    if (this.time < this.#holdUntil) pace = 0;
    // Someone following the warnings stops short; someone steering walks until they touch it
    const room = this.follows ? 0.7 : 0;
    const blocking = this.things.filter(
      (t) =>
        t.z > this.z &&
        Math.abs(t.x - this.x) < RADIUS[t.kind] + WALKER + (this.follows ? 0.05 : 0) &&
        t.z - this.z - RADIUS[t.kind] - WALKER < room + pace * STEP,
    );
    if (blocking.length) {
      if (!this.follows) {
        for (const t of blocking) if (!this.#touching.has(t.id) && pace) this.bumps++;
      }
      pace = 0;
      this.#stuck += STEP;
      if (this.#stuck > 1) this.#letPast(blocking);
    } else this.#stuck = 0;
    if (this.follows && this.time < this.#backUntil) {
      pace = walkerFree(this.x, this.z - 0.3) ? -0.6 : 0;
    }
    if (blocking.length || !this.follows) {
      const ids = new Set(blocking.map((t) => t.id));
      if (pace || blocking.length) this.#touching = ids;
    }
    this.z += pace * STEP;
    this.#velocity = { x: (this.x - before.x) / STEP, z: (this.z - before.z) / STEP };

    if (!this.follows) return;
    // Still blocked after taking the advice: step back, then feel for a gap, trying the next
    // nearest one each time
    if (this.#stuck > 2.5) {
      this.#stuck = 0;
      this.#backUntil = this.time + 1.2;
      const ahead = this.#relative();
      const gaps = [];
      for (let x = -HALF_WIDTH; x <= HALF_WIDTH; x += 0.1) {
        if (x === this.#onSidewalk(x) && this.#run(ahead, x - this.x) >= 1.5) gaps.push(x);
      }
      gaps.sort((a, b) => Math.abs(a - this.x) - Math.abs(b - this.x));
      if (gaps.length) this.#aim = gaps[Math.floor(gaps.length * ((this.#tries++ % 4) / 4))];
    }
    // Drift back to the middle once it's been clear for a while
    if (this.time - this.#clearSince > 2.5 && Math.abs(this.x) > 0.3 && this.#aim !== 0) {
      const ahead = this.#relative();
      const lanes = [0.25, 0.5, 0.75, 1].map((part) => -this.x * part);
      if (lanes.every((lane) => this.#run(ahead, lane, 5) >= 5)) this.#aim = 0;
    }
  }

  /** People and cyclists who have been in the way for a while step aside. */
  #letPast(blocking: Thing[]) {
    for (const thing of blocking) {
      if (thing.kind === 'obstacle') continue;
      const way = thing.x === this.x ? 1 : Math.sign(thing.x - this.x);
      const x = thing.x + way * 0.9 * STEP;
      const room = this.things.every(
        (t) =>
          t === thing || Math.hypot(t.x - x, t.z - thing.z) >= RADIUS[t.kind] + RADIUS[thing.kind],
      );
      if (room && Math.abs(x) < HALF_WIDTH + 0.6) thing.x = x;
    }
  }

  /** How far a metre-wide lane stays free, for a lane this far to the side. */
  #run(seen: Seen[], offset: number, look = 3) {
    let run = look;
    for (const { thing, dx, dz } of seen) {
      const radius = RADIUS[thing.kind];
      if (dz < -radius || Math.abs(dx - offset) >= CORRIDOR / 2 + radius) continue;
      run = Math.min(run, Math.max(0, dz - radius));
    }
    return run;
  }

  /** The way round what's ahead: the smallest sidestep into a lane that's clear for longer. */
  #findWayRound(seen: Seen[], avoid: Set<Side>) {
    const straight = this.#run(seen, 0);
    const best: Partial<Record<Side, { offset: number; run: number }>> = {};
    for (let i = 1; i <= 15; i++) {
      for (const side of ['left', 'right'] as const) {
        const offset = (side === 'left' ? -i : i) / 10;
        if (this.#onSidewalk(this.x + offset) !== this.x + offset) continue;
        const run = this.#run(seen, offset);
        if (run < straight + 0.6 || run < 1.5) continue;
        if (run > (best[side]?.run ?? 0)) best[side] = { offset, run };
      }
    }
    const open = (['left', 'right'] as const).filter((side) => best[side]);
    const safe = open.filter((side) => !avoid.has(side));
    const [side] = (safe.length ? safe : open).sort((a, b) => {
      const [one, two] = [best[a]!, best[b]!];
      return two.run - one.run || Math.abs(one.offset) - Math.abs(two.offset);
    });
    return side ? { side, offset: best[side]!.offset } : { side: null, offset: 0 };
  }

  #look() {
    const seen = this.#relative().filter(
      (s) =>
        s.dz > 0 &&
        Math.abs(s.degrees) <= VIEW &&
        s.distance <= (s.thing.kind === 'bicycle' ? 25 : 12),
    );
    this.crowds = findCrowds(seen.filter((s) => s.thing.kind === 'person'));

    const avoid = new Set<Side>();
    const approaching = this.#approaching(seen, avoid);
    const warnings = [
      ...this.#pathWarning(seen, avoid),
      ...this.#stepWarning(this.#steppedDown, 'Step down', ROAD.start, 'find the edge'),
      ...this.#stepWarning(this.#steppedUp, 'Step up', ROAD.end, 'step up'),
      ...approaching,
      ...this.#crowdWarning(),
    ];
    this.#speak(warnings);
    this.#nameEverything(seen);
  }

  /** The speech limit: one thing at a time, the most urgent, and 3 seconds between them. */
  #speak(warnings: Warning[]) {
    const rank = (w: Warning) => w.priority * 2 + Number(w.hazard);
    const first = warnings.reduce<Warning | null>(
      (best, w) => (best && rank(best) >= rank(w) ? best : w),
      null,
    );
    if (!first) return;
    const allowed =
      first.priority === 3 ||
      this.time - this.#spokenAt >= 3 ||
      (first.hazard && !this.#spokenHazard) ||
      first.priority > this.#spokenPriority;
    if (!allowed) return;
    this.#spokenAt = this.time;
    this.#spokenPriority = first.priority;
    this.#spokenHazard = first.hazard;
    first.commit();
    this.said.push({ text: first.text, urgent: first.urgent });
    if (!this.follows && first.priority === 3) this.#holdUntil = this.time + 1.5;
  }

  #pathWarning(seen: Seen[], avoid: Set<Side>): Warning[] {
    const path = this.#path;
    const nearest = seen
      .filter((s) => Math.abs(s.dx) < CORRIDOR / 2 + RADIUS[s.thing.kind])
      .sort((a, b) => a.distance - b.distance)[0];
    path.observe(nearest?.distance ?? null, this.time, this.#pathSide ? 0.4 : 1);
    if (path.now === null) {
      path.said = null;
      this.#pathSide = null;
      this.about = null;
      return [];
    }
    this.#clearSince = this.time;
    if (!nearest) return [];

    const way = this.#findWayRound(this.#relative(), avoid);
    if (way.side !== this.#plan.side) this.#sideSince = this.time;
    this.#plan = way;
    const { thing } = nearest;
    const waited = this.time - path.saidAt >= 3;
    const another = thing.id !== this.#pathThing && waited;
    const otherWay =
      way.side !== null &&
      this.#pathSide !== null &&
      way.side !== this.#pathSide &&
      this.time - this.#sideSince >= 1 &&
      waited;
    const wayFound = way.side !== null && this.#pathSide === null;
    const news =
      path.said === null
        ? path.now > path.saidLast || this.time - path.saidAt >= 4 || thing.id !== this.#pathThing
        : path.now > path.said || wayFound || another || otherWay;
    if (path.said !== null && path.now < path.said) path.said = path.now;
    if (!news) return [];

    const stop = path.now === 1;
    const name = names[thing.kind];
    const side = sideOf(nearest.degrees);
    const place = side === 'ahead' ? 'ahead' : `ahead on your ${side}`;
    const person = thing.kind === 'person';
    let advice = '';
    if (way.side) {
      const steps = Math.max(1, Math.round(Math.abs(way.offset) / STEP_LENGTH));
      advice = `${['One step', 'Two steps', 'Three steps'][steps - 1]} ${way.side}.`;
    }
    const text = stop
      ? `Stop. ${advice || `${name} ${place}. ${person ? 'Wait for them to move.' : 'Turn slowly to find a clear way.'}`}`
      : `${name} ${place}. ${advice || (person ? 'Slow down and let them pass.' : 'Slow down and step round it.')}`;
    const commit = () => {
      path.spoke(this.time);
      this.#pathThing = this.about = thing.id;
      this.#pathSide = way.side;
      if (this.follows && way.side) this.#aim = this.#onSidewalk(this.x + way.offset);
      else if (this.follows) this.#slowUntil = this.time + 2;
    };
    return [{ text, urgent: stop, priority: stop ? 3 : 2, hazard: true, commit }];
  }

  #stepWarning(band: Band, name: string, at: number, what: string): Warning[] {
    const distance = at - this.z;
    band.observe(distance > 0 && distance <= 4 ? distance : null, this.time);
    if (band.now === null) {
      band.said = null;
      return [];
    }
    if (distance <= 0 || band.now <= (band.said ?? -1)) return [];
    if (band.now <= band.saidLast && this.time - band.saidAt < 8) return [];
    const text = `${name} ahead, ${feet(distance)}. Slow down and ${what}.`;
    const commit = () => {
      band.spoke(this.time);
      this.#slowUntil = this.time + 1.5;
    };
    return [{ text, urgent: false, priority: 2, hazard: true, commit }];
  }

  /** Who will reach the walker, and how soon, if both keep going in a straight line. */
  #approaching(seen: Seen[], avoid: Set<Side>): Warning[] {
    const warnings: Warning[] = [];
    for (const { thing, dx, dz, degrees } of seen) {
      if (Math.abs(thing.speed) < 0.7 || (thing.after ?? 0) > this.z) continue;
      const [vx, vz] = [-this.#velocity.x, thing.speed - this.#velocity.z];
      const speedSquared = vx * vx + vz * vz;
      const closing = -(dx * vx + dz * vz);
      const time = closing / speedSquared;
      const miss = Math.hypot(dx + vx * time, dz + vz * time);
      const person = thing.kind === 'person';
      if (time < 0 || time > 6 || closing / Math.hypot(dx, dz) < 0.5) continue;
      if (miss > CORRIDOR / 2 + (person ? 0.1 : 0.6)) continue;

      const side = sideOf(degrees);
      if (side !== 'ahead') avoid.add(side);
      const level = time <= 1.5 ? 2 : time <= 3 ? 1 : 0;
      // People walk toward you all the time, so they count only when they're about to arrive
      if (person && level < 2) continue;
      const state = this.#approaches.get(thing.id) ?? { level, frames: 0, said: -1, seen: 0 };
      state.frames = level === state.level ? state.frames + 1 : 1;
      state.level = level;
      state.seen = this.time;
      this.#approaches.set(thing.id, state);
      // The same kind of thing from the same side was just warned about: it's that thing again
      const key = `${thing.kind} ${side}`;
      const recent = this.#approachRecent.get(key);
      if (state.said < 0 && recent && this.time - recent.at <= 6) state.said = recent.level;
      if ((state.frames < 2 && level < 2) || level <= state.said) continue;
      const priority = level + 1;
      if (this.time - this.#approachAt < 2 && priority <= this.#approachPriority) continue;

      const name = names[thing.kind];
      const from = side === 'ahead' ? 'ahead' : `from your ${side}`;
      const headOn = side === 'ahead';
      const text =
        level === 2
          ? `Stop. ${name} ${from}. ${headOn ? 'Step to one side.' : 'Stay still until it passes.'}`
          : `${name} approaching ${from}. ${headOn ? 'Keep to one side.' : 'Wait for it to pass.'}`;
      const commit = () => {
        state.said = level;
        this.#approachRecent.set(key, { level, at: this.time });
        this.#approachAt = this.time;
        this.#approachPriority = priority;
        this.about = thing.id;
        if (!this.follows) return;
        if (!headOn) this.#holdUntil = this.time + 1.5;
        else {
          const away = thing.x > this.x || thing.x > 1 ? -1 : 1;
          this.#aim = this.#onSidewalk(thing.x + away * 1.2);
          this.#clearSince = this.time + 2;
        }
      };
      warnings.push({ text, urgent: level === 2, priority, hazard: true, commit });
    }
    for (const [id, state] of this.#approaches) {
      if (this.time - state.seen > 1) this.#approaches.delete(id);
    }
    return warnings;
  }

  /** One sentence for a group ahead, and not again for 15 seconds. */
  #crowdWarning(): Warning[] {
    const crowd = this.crowds.find((c) => Math.abs(c.degrees) <= 45 && c.nearest <= 8);
    if (!crowd) {
      if (this.time - this.#crowdSeen > 3) this.#crowdText = '';
      return [];
    }
    this.#crowdSeen = this.time;
    const size =
      crowd.ids.length < 5
        ? 'A few people'
        : crowd.ids.length < 10
          ? `About ${crowd.ids.length} people`
          : 'A large group';
    const side = sideOf(crowd.degrees);
    const where = side === 'ahead' ? 'ahead' : `slightly ${side}`;
    const spread = crowd.spread >= 45 ? ', spread out' : '';
    const place =
      crowd.farthest - crowd.nearest >= 1
        ? `, ${feet(crowd.nearest)} to ${feet(crowd.farthest)} ${where}${spread}.`
        : side === 'ahead'
          ? ` ${feet(crowd.nearest)} ahead${spread}.`
          : ` ${where}, ${feet(crowd.nearest)}${spread}.`;
    const action = side === 'left' ? 'Keep right.' : side === 'right' ? 'Keep left.' : 'Slow down.';
    const text = `${size}${place} ${action}`;
    if (this.#crowdText && (this.time - this.#crowdAt < 15 || text === this.#crowdText)) return [];
    const commit = () => {
      this.#crowdText = text;
      this.#crowdAt = this.time;
      if (side === 'ahead') this.#slowUntil = this.time + 2;
    };
    return [{ text, urgent: false, priority: 1, hazard: false, commit }];
  }

  /** The other way: name each thing when it comes into view, and again every 2 m closer. */
  #nameEverything(seen: Seen[]) {
    const name = (id: number, what: string, distance: number, degrees: number) => {
      if (distance > 8 || distance > (this.#namedAt.get(id) ?? Infinity) - 2) return;
      this.#namedAt.set(id, distance);
      this.waiting.push({ text: describe(what, distance, degrees), urgent: false });
    };
    for (const s of seen) name(s.thing.id, names[s.thing.kind], s.distance, s.degrees);
    for (const [id, what, at] of [
      [-1, 'Step down', ROAD.start],
      [-2, 'Step up', ROAD.end],
    ] as const) {
      if (at > this.z) name(id, what, at - this.z, 0);
    }
    if (this.time < this.#namingUntil || !this.waiting.length) return;
    const next = this.waiting.shift()!;
    this.named.push(next);
    this.#namingUntil = this.time + sayingTime(next.text);
  }
}

/** Roughly how long a sentence takes to say, in seconds. */
export const sayingTime = (text: string) => 0.4 + text.length * 0.062;
