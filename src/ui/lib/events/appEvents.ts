/**
 * Typed UI event bus wrapping window CustomEvents so dispatchers and listeners
 * share static payload types while remaining incrementally compatible with
 * existing window.addEventListener / dispatchEvent call sites.
 */

export type AppViewName =
  | 'chat'
  | 'friends'
  | 'settings'
  | 'dashboard'
  | 'crm'
  | 'workflow'
  | 'integration'
  | 'analytics'
  | 'erp'
  | 'plugin';

export interface AppEventMap {
  'nav:view': { view: AppViewName };
  'nav:settings': { tab?: string; subtab?: string };
  'nav:erp': { subView?: string };
  'nav:friendRequests': undefined;
  'chat:jumpToMessage': { accountId?: string; threadId?: string; messageId?: string; msgId?: string; timestamp?: number };
  'chat:scrollToBottom': undefined;
  'chat:dragDropFiles': unknown;
  'lockScreen:lock': undefined;
  'lockScreen:changed': { enabled: boolean };
  'employee:resync': unknown;
  'ai:insertToChat': { text: string };
  'local-labels-changed': { zaloId: string };
  'local-pin-changed': { zaloId: string };
  'crm-contacts-changed': { zaloId: string };
  'focus:conversationSearch': undefined;
  'groupinfo:createNote': { groupId: string };
  'groupinfo:viewNote': unknown;
  'telegram:open-group-members': { accountId?: string; threadId?: string };
}

export type AppEventName = keyof AppEventMap;

export function emitAppEvent<K extends AppEventName>(
  name: K,
  ...args: AppEventMap[K] extends undefined ? [] : [detail: AppEventMap[K]]
): void {
  if (typeof window === 'undefined') return;
  const detail = args[0];
  window.dispatchEvent(
    detail === undefined ? new CustomEvent(name) : new CustomEvent(name, { detail })
  );
}

export function onAppEvent<K extends AppEventName>(
  name: K,
  handler: (detail: AppEventMap[K], event: CustomEvent<AppEventMap[K]>) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (ev: Event) => {
    const customEv = ev as CustomEvent<AppEventMap[K]>;
    handler(customEv.detail, customEv);
  };
  window.addEventListener(name, listener);
  return () => window.removeEventListener(name, listener);
}
