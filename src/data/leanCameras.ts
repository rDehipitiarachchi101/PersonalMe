// A simulated rider seen by one camera, then by two, for the Lean Tracker page.
// The angle math and smoothing are the ones in the app: index.html in the Beats-MediaPipe repo.
// Only the one-camera setup exists. The second camera is simulated.

const DEGREES = 180 / Math.PI;

export const RATE = 27; // frames a second in the test recording
export const MAX_LEAN = 25; // degrees each way
const TRUNK = 0.494; // hips to shoulders in metres, the middle value in the test recording
const SMOOTHING = 0.3; // ALPHA in the app

// How much each reading wobbles from frame to frame in the test recording (27 seconds, one phone).
// Sideways lean is seen directly. Forward lean uses the guessed depth.
export const WOBBLE = { seen: 0.14, guessed: 0.41 };

/** Average 3D error for the Lite model in the BlazePose GHUM Holistic paper, in centimetres */
export const PAPER_MISS = 4.5;

export interface Leans {
  /** Degrees toward the right of the front camera's picture */
  side: number;
  /** Degrees toward the front camera */
  forward: number;
}

export interface Frame {
  real: Leans;
  one: Leans;
  two: Leans;
}

/** Where the shoulders are from the hips, for a trunk of length 1. y is up, z is forward. */
export function shoulders({ side, forward }: Leans) {
  const [x, z] = [Math.tan(side / DEGREES), Math.tan(forward / DEGREES)];
  const length = Math.hypot(x, 1, z);
  return { x: x / length, y: 1 / length, z: z / length };
}

// A slow wander that averages 1 away from zero
const wander = (t: number) => 2.28 * (0.6 * Math.sin(1.9 * t) + 0.45 * Math.sin(1.13 * t + 2));

export class LeanCameras {
  target: Leans = { side: 0, forward: 0 };
  /** How far off the depth guess is on average, in centimetres */
  miss = PAPER_MISS;

  #time = 0;
  #lean: Leans = { side: 0, forward: 0 };
  #seed = 11;
  #smooth?: Omit<Frame, 'real'>;

  /** Moves on by one camera frame */
  step(): Frame {
    this.#time += 1 / RATE;
    // The rider eases toward the target
    this.#lean.side += 0.12 * (this.target.side - this.#lean.side);
    this.#lean.forward += 0.12 * (this.target.forward - this.#lean.forward);

    const { x, y, z } = shoulders(this.#lean);
    const depth = z + (this.miss / 100 / TRUNK) * wander(this.#time);
    const angle = (across: number) => Math.atan2(across, y) * DEGREES;
    // Both setups share the front camera, so they share its sideways reading
    const side = angle(x) + this.#noise(WOBBLE.seen);
    const now = {
      one: { side, forward: angle(depth) + this.#noise(WOBBLE.guessed) },
      two: { side, forward: angle(z) + this.#noise(WOBBLE.seen) },
    };

    const before = this.#smooth ?? now;
    const ease = (a: Leans, b: Leans): Leans => ({
      side: a.side + SMOOTHING * (b.side - a.side),
      forward: a.forward + SMOOTHING * (b.forward - a.forward),
    });
    this.#smooth = { one: ease(before.one, now.one), two: ease(before.two, now.two) };
    return { real: { ...this.#lean }, ...this.#smooth };
  }

  // Random wobble, the same on every visit
  #noise(size: number) {
    const next = () => (this.#seed = (this.#seed * 16807) % 2147483647) / 2147483647;
    return size * Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
  }
}
