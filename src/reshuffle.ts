import type { Session } from "./draw";

export function previousDraw(
  current: Session | null,
  history: Session[],
  temporary: Session[],
) {
  const id = current?.previousId;
  if (!id || id === current?.id) return undefined;
  return history.find((s) => s.id === id) ?? temporary.find((s) => s.id === id);
}

type Sample = { x: number; y: number; z: number };

// Require a settled phone followed by two opposing impulses. Rearm only
// after a quiet period, including when the next result remounts the listener.
export function shakeDetector(start: number) {
  let quietSince = start,
    armed = false,
    first: (Sample & { at: number }) | undefined;
  return ({ x, y, z }: Sample, now: number) => {
    const force = Math.hypot(x, y, z);
    if (!armed) {
      if (Math.abs(force - 1) > 0.35) quietSince = now;
      if (now - quietSince >= 450) armed = true;
      return false;
    }
    if (force < 2.1) return false;
    if (!first || now - first.at > 550) {
      first = { x, y, z, at: now };
      return false;
    }
    if (now - first.at < 70 || x * first.x + y * first.y + z * first.z >= 0)
      return false;
    first = undefined;
    armed = false;
    quietSince = now;
    return true;
  };
}
