import {
  BOOT_AUTO_RELOAD_LIMIT,
  BOOT_AUTO_RELOAD_WINDOW_MS,
  BOOT_CHECK_AFTER_MS,
  createBootWatchdog,
} from '../../../electron/app/bootWatchdog';

describe('createBootWatchdog', () => {
  function setup(probeResult: string | null = '') {
    let nowMs = 10_000;
    let nextTimerId = 1;
    const timers = new Map<number, () => void>();
    const logs: string[] = [];
    const warns: string[] = [];
    let reloadCount = 0;

    const watchdog = createBootWatchdog({
      now: () => nowMs,
      log: (m) => logs.push(m),
      warn: (m) => warns.push(m),
      setTimer: (fn) => {
        const id = nextTimerId++;
        timers.set(id, fn);
        return id;
      },
      clearTimer: (handle) => {
        timers.delete(handle as number);
      },
      alive: () => true,
      probe: async () => probeResult,
      reload: () => {
        reloadCount++;
      },
    });

    return {
      watchdog,
      advance: (ms: number) => {
        nowMs += ms;
      },
      fireAllTimers: async () => {
        for (const [id, fn] of [...timers.entries()]) {
          timers.delete(id);
          await fn();
        }
      },
      getReloadCount: () => reloadCount,
      logs,
      warns,
    };
  }

  it('reloads stalled pages up to BOOT_AUTO_RELOAD_LIMIT within window', async () => {
    const ctx = setup('');
    for (let i = 0; i < BOOT_AUTO_RELOAD_LIMIT + 1; i++) {
      ctx.watchdog.pageLoaded();
      ctx.advance(BOOT_CHECK_AFTER_MS);
      await ctx.fireAllTimers();
    }
    expect(ctx.getReloadCount()).toBe(BOOT_AUTO_RELOAD_LIMIT);

    // After the window expires, auto-reload budget resets
    ctx.advance(BOOT_AUTO_RELOAD_WINDOW_MS + 1);
    ctx.watchdog.pageLoaded();
    ctx.advance(BOOT_CHECK_AFTER_MS);
    await ctx.fireAllTimers();
    expect(ctx.getReloadCount()).toBe(BOOT_AUTO_RELOAD_LIMIT + 1);
  });

  it('does not reload when app is already running or becomes ready', async () => {
    const running = setup('started');
    running.watchdog.pageLoaded();
    running.advance(BOOT_CHECK_AFTER_MS);
    await running.fireAllTimers();
    expect(running.getReloadCount()).toBe(0);

    const ready = setup('');
    ready.watchdog.pageLoaded();
    ready.advance(15_000);
    ready.watchdog.ready();
    await ready.fireAllTimers();
    expect(ready.getReloadCount()).toBe(0);
    expect(ready.logs.length).toBe(1);
  });
});
