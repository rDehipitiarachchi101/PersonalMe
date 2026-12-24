// A simulated rider and Capsule sensor for the Wireless Lean Sensor page.
// The motion and sensor errors are made up. The filter is the one in the firmware:
// Capsule_lean/src/main.cpp in the Beats-M5stack-tracking repo. Keep them in step.

const RAD = Math.PI / 180;

export const RATE = 100; // filter runs at 100 Hz
export const GAIN = 0.04; // BETA in the firmware: lower = trust the gyroscope more
export const GATE = 0.15; // ACCEL_GATE_G: ignore the accelerometer this far from 1 g
export const MAX_LEAN = 35; // degrees either way

/** Gains to try. 0 is gyroscope only. */
export const gains = [0, 0.01, GAIN, 0.2, 1];

// Left over after calibration. Far more than the real sensor, so the drift shows in seconds.
const DRIFT = 0.9; // degrees per second
const BUMP_SECONDS = 0.7;
export const STRIDES = 1.7; // the horse's steps per second
const STRIDE = 2 * Math.PI * STRIDES;

export interface Reading {
  /** The rider's real lean. All angles are in degrees, positive to the rider's right. */
  lean: number;
  gyro: number;
  accel: number;
  filter: number;
  /** True when the jolt is big enough for the filter to skip the accelerometer */
  ignored: boolean;
  /** How far the horse has moved up, from -1 to 1 */
  bounce: number;
}

export class LeanSensor {
  target = 0;
  gain = GAIN;
  gate = true;

  #time = 0;
  #lean = 0;
  #speed = 0;
  #gyro = 0;
  #bumpAt = -Infinity;
  #q = [1, 0, 0, 0];
  #seed = 7;

  bump() {
    this.#bumpAt = this.#time;
  }

  /** Moves everything on by one sample, a hundredth of a second */
  step(): Reading {
    const dt = 1 / RATE;
    const t = (this.#time += dt);

    // The rider eases toward the target instead of snapping to it
    this.#speed += (30 * (this.target - this.#lean) - 11 * this.#speed) * dt;
    this.#lean += this.#speed * dt;

    // Acceleration from the horse, in g: a gentle walk, plus a jolt that dies away
    const since = t - this.#bumpAt;
    const jolt = since < BUMP_SECONDS ? Math.exp(-4 * since) : 0;
    const side = 0.05 * Math.sin((STRIDE / 2) * t) + jolt * 0.75 * Math.sin(34 * since);
    const up = 0.06 * Math.sin(STRIDE * t) + jolt * 0.9 * Math.cos(27 * since);

    // What the sensor on the rider's back would measure
    const angle = this.#lean * RAD;
    const ay = Math.sin(angle) * (1 + up) + Math.cos(angle) * side + this.#noise(0.012);
    const az = Math.cos(angle) * (1 + up) - Math.sin(angle) * side + this.#noise(0.012);
    const gx = this.#speed + DRIFT + this.#noise(0.6);

    this.#gyro += gx * dt;
    const ignored = Math.abs(Math.hypot(ay, az) - 1) >= GATE;
    this.#madgwick(gx * RAD, 0, ay, az, dt, ignored && this.gate ? 0 : this.gain);

    const [q0, q1, q2, q3] = this.#q;
    return {
      lean: this.#lean,
      gyro: this.#gyro,
      accel: Math.atan2(ay, az) / RAD,
      filter: Math.atan2(2 * (q0 * q1 + q2 * q3), 1 - 2 * (q1 * q1 + q2 * q2)) / RAD,
      ignored,
      bounce: Math.sin(STRIDE * t) * 0.25 + jolt * Math.cos(27 * since),
    };
  }

  // The firmware's Madgwick step. Only sideways lean is simulated, so gy and gz are left out.
  #madgwick(gx: number, ax: number, ay: number, az: number, dt: number, beta: number) {
    let [q0, q1, q2, q3] = this.#q;
    let d0 = 0.5 * (-q1 * gx);
    let d1 = 0.5 * (q0 * gx);
    let d2 = 0.5 * (q3 * gx);
    let d3 = 0.5 * (-q2 * gx);

    const an = Math.hypot(ax, ay, az);
    if (beta > 0 && an > 0) {
      ax /= an;
      ay /= an;
      az /= an;
      const s0 = 4 * q0 * q2 * q2 + 2 * q2 * ax + 4 * q0 * q1 * q1 - 2 * q1 * ay;
      const s1 =
        4 * q1 * q3 * q3 -
        2 * q3 * ax +
        4 * q0 * q0 * q1 -
        2 * q0 * ay -
        4 * q1 +
        8 * q1 * (q1 * q1 + q2 * q2) +
        4 * q1 * az;
      const s2 =
        4 * q0 * q0 * q2 +
        2 * q0 * ax +
        4 * q2 * q3 * q3 -
        2 * q3 * ay -
        4 * q2 +
        8 * q2 * (q1 * q1 + q2 * q2) +
        4 * q2 * az;
      const s3 = 4 * q1 * q1 * q3 - 2 * q1 * ax + 4 * q2 * q2 * q3 - 2 * q2 * ay;
      const sn = Math.hypot(s0, s1, s2, s3);
      if (sn > 0) {
        d0 -= (beta * s0) / sn;
        d1 -= (beta * s1) / sn;
        d2 -= (beta * s2) / sn;
        d3 -= (beta * s3) / sn;
      }
    }
    q0 += d0 * dt;
    q1 += d1 * dt;
    q2 += d2 * dt;
    q3 += d3 * dt;
    const n = Math.hypot(q0, q1, q2, q3);
    this.#q = [q0 / n, q1 / n, q2 / n, q3 / n];
  }

  // Sensor noise, the same on every visit
  #noise(size: number) {
    this.#seed = (this.#seed * 16807) % 2147483647;
    return size * (2 * (this.#seed / 2147483647) - 1);
  }
}
