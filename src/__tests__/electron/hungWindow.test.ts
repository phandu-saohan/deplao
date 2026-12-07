import { createHungWindowGuard, UNRESPONSIVE_RELOAD_GRACE_MS } from '../../../electron/app/hungWindow';

describe('createHungWindowGuard', () => {
  function setup(alive = true) {
    let nowMs = 1_000;
    let nextTimerId = 1;
    const timers = new Map<number, { fn: () => void; ms: number }>();
    const logs: string[] = [];
    const warns: string[] = [];
    let reloadCount = 0;

    const guard = createHungWindowGuard({
      now: () => nowMs,
      log: (m) => logs.push(m),
      warn: (m) => warns.push(m),
      setTimer: (fn, ms) => {
        const id = nextTimerId++;
        timers.set(id, { fn, ms });
        return id;
      },
      clearTimer: (handle) => {
        timers.delete(handle as number);
      },
      alive: () => alive,
      reload: () => {
        reloadCount++;
      },
    });

    return {
      guard,
      advance: (ms: number) => {
        nowMs += ms;
      },
      fireAllTimers: () => {
        for (const [id, t] of [...timers.entries()]) {
          timers.delete(id);
          t.fn();
        }
      },
      timerCount: () => timers.size,
      getReloadCount: () => reloadCount,
      logs,
      warns,
    };
  }

  it('reloads only after grace period expires while window is alive', () => {
    const ctx = setup(true);
    ctx.guard.unresponsive();
    ctx.guard.unresponsive(); // repeated event should not schedule duplicate timer
    expect(ctx.timerCount()).toBe(1);

    ctx.advance(UNRESPONSIVE_RELOAD_GRACE_MS);
    ctx.fireAllTimers();
    expect(ctx.getReloadCount()).toBe(1);
  });

  it('cancels reload when window becomes responsive before grace expires', () => {
    const ctx = setup(true);
    ctx.guard.unresponsive();
    ctx.advance(5_000);
    ctx.guard.responsive();
    expect(ctx.timerCount()).toBe(0);
    expect(ctx.getReloadCount()).toBe(0);
    expect(ctx.logs.length).toBe(1);
  });

  it('does not reload if window is no longer alive', () => {
    const ctx = setup(false);
    ctx.guard.unresponsive();
    ctx.advance(UNRESPONSIVE_RELOAD_GRACE_MS);
    ctx.fireAllTimers();
    expect(ctx.getReloadCount()).toBe(0);
  });
});
