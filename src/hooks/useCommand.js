import { useEffect, useRef } from "react";
import { consumePendingCommand, subscribeCommand } from "@/lib/command-bus";

/**
 * Subscribes a page to a palette command. With consumePending, a command
 * queued before this page mounted runs once as soon as it is ready.
 */
export function useCommand(name, handler, { consumePending = false } = {}) {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    const unsubscribe = subscribeCommand(name, (detail) => ref.current?.(detail));
    if (consumePending && consumePendingCommand(name)) ref.current?.();
    return unsubscribe;
  }, [name, consumePending]);
}

export default useCommand;