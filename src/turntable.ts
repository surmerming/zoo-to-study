import { MathUtils } from "three";

// Angles and angular velocity stay continuous across the 0/360 boundary.
export function turntable(
  render: (yaw: number, pitch: number) => void,
  onPlay: (enabled: boolean) => void,
) {
  let yaw = 0,
    pitch = 0,
    vx = 0,
    vy = 0,
    previous = 0,
    frame = 0,
    playing = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function halt() {
    cancelAnimationFrame(frame);
    frame = 0;
    vx = vy = 0;
    if (playing) {
      playing = false;
      onPlay(false);
    }
  }
  function move(dx: number, dy: number) {
    yaw = (yaw + dx) % (2 * Math.PI);
    pitch = MathUtils.clamp(pitch + dy, -1.15, 1.15);
    render(yaw, pitch);
  }
  function tick(now: number) {
    const dt = MathUtils.clamp((now - previous) / 1000, 0, 0.05);
    previous = now;
    if (playing) move(dt * 0.48, 0);
    else {
      const decay = Math.exp(-dt * 10);
      move((vx * (1 - decay)) / 10, (vy * (1 - decay)) / 10);
      vx *= decay;
      vy *= decay;
    }
    frame =
      playing || Math.hypot(vx, vy) > 0.015 ? requestAnimationFrame(tick) : 0;
  }
  function toggle() {
    if (playing) {
      halt();
      return;
    }
    halt();
    playing = true;
    onPlay(true);
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function begin() {
    halt();
    previous = performance.now();
  }
  function drag(dx: number, dy: number) {
    const speed = Math.PI / MathUtils.clamp(innerWidth * 0.34, 180, 440);
    const now = performance.now(),
      dt = Math.max(8, now - previous) / 1000;
    previous = now;
    const x = dx * speed,
      y = dy * speed * 0.7;
    move(x, y);
    vx = MathUtils.lerp(vx, MathUtils.clamp(x / dt, -5, 5), 0.45);
    vy = MathUtils.lerp(vy, MathUtils.clamp(y / dt, -3, 3), 0.45);
  }
  function release() {
    if (reduced.matches || performance.now() - previous > 85 || frame) return;
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function reset() {
    halt();
    yaw = pitch = 0;
  }
  return {
    begin,
    drag,
    release,
    toggle,
    reset,
    halt,
    dispose: halt,
    get moving() {
      return !!frame;
    },
  };
}
