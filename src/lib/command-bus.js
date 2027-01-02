/**
 * Tiny command bus so the command palette can trigger quick actions on the
 * page that owns them (toggle view, toggle My Exams, create a draft).
 */
const listeners = new Map();
const pending = new Set();

export function subscribeCommand(name, handler) {
  if (!listeners.has(name)) listeners.set(name, new Set());
  const set = listeners.get(name);
  set.add(handler);
  return () => {
    set.delete(handler);
    if (!set.size) listeners.delete(name);
  };
}

/** Runs the handlers currently listening for the command. */
export function emitCommand(name, detail) {
  const set = listeners.get(name);
  if (!set || set.size === 0) return false;
  set.forEach((handler) => handler(detail));
  return true;
}

/** Runs the command now, or queues it for the next page that mounts. */
export function requestCommand(name, detail) {
  if (emitCommand(name, detail)) return true;
  pending.add(name);
  return false;
}

export function consumePendingCommand(name) {
  if (!pending.has(name)) return false;
  pending.delete(name);
  return true;
}

export function clearPendingCommands() {
  pending.clear();
}