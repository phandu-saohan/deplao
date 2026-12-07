import { emitAppEvent, onAppEvent } from '../../ui/lib/events/appEvents';

describe('appEvents typed event bus', () => {
  const originalWindow = (globalThis as any).window;
  const originalCustomEvent = (globalThis as any).CustomEvent;

  beforeEach(() => {
    const target = new EventTarget();
    (globalThis as any).window = target;
    if (typeof CustomEvent === 'undefined') {
      (globalThis as any).CustomEvent = class MockCustomEvent<T = unknown> extends Event {
        detail: T;
        constructor(type: string, init?: { detail?: T }) {
          super(type);
          this.detail = init?.detail as T;
        }
      };
    }
  });

  afterEach(() => {
    (globalThis as any).window = originalWindow;
    (globalThis as any).CustomEvent = originalCustomEvent;
  });

  it('dispatches and unsubscribes typed events cleanly', () => {
    const received: Array<{ view: string }> = [];
    const unsubscribe = onAppEvent('nav:view', (detail) => {
      received.push(detail);
    });

    emitAppEvent('nav:view', { view: 'crm' });
    expect(received).toEqual([{ view: 'crm' }]);

    unsubscribe();
    emitAppEvent('nav:view', { view: 'erp' });
    expect(received).toEqual([{ view: 'crm' }]);
  });

  it('supports events without payload', () => {
    let locked = 0;
    const unsubscribe = onAppEvent('lockScreen:lock', () => {
      locked++;
    });

    emitAppEvent('lockScreen:lock');
    expect(locked).toBe(1);
    unsubscribe();
  });
});
