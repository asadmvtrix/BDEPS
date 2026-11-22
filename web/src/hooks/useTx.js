import { useCallback, useState } from "react";
import { describeError } from "../utils/errors";

/**
 * Tracks one blockchain action at a time.
 * state.status: "idle" | "pending" | "done" | "error"
 */
export function useTx() {
  const [state, setState] = useState({ status: "idle" });

  const run = useCallback(async (label, action) => {
    setState({ status: "pending", label });
    try {
      const result = await action();
      setState({ status: "done", label });
      return result;
    } catch (err) {
      setState({ status: "error", label, error: describeError(err) });
      return undefined;
    }
  }, []);

  const reset = useCallback(() => setState({ status: "idle" }), []);

  return { state, run, reset, busy: state.status === "pending" };
}
