import { type Dispatch, type SetStateAction, useCallback, useEffect, useState } from "react";
import { ApiError, errorMessage } from "../api/client";

type State<Data> =
  | { status: "loading"; data?: undefined; error?: undefined }
  | { status: "error"; data?: undefined; error: string }
  | { status: "ready"; data: Data; error?: undefined };

/** Field-level messages are more useful than the generic summary, when present. */
const describe = (error: unknown): string => {
  if (error instanceof ApiError) {
    const fieldMessages = Object.values(error.fieldErrors);
    if (fieldMessages.length > 0) return fieldMessages.join(" ");
  }
  return errorMessage(error);
};

/**
 * Loads data with `load` whenever `load` changes, tracking loading and
 * error states. `reload` runs it again; `setData` lets a page apply the
 * result of a mutation without refetching.
 */
export function useAsyncData<Data>(load: () => Promise<Data>) {
  const [state, setState] = useState<State<Data>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    load().then(
      (data) => current && setState({ status: "ready", data }),
      (error: unknown) => current && setState({ status: "error", error: describe(error) }),
    );
    // Ignore the answer to a request that has been superseded.
    return () => {
      current = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);

  const setData: Dispatch<SetStateAction<Data>> = useCallback((update) => {
    setState((previous) => {
      if (previous.status !== "ready") return previous;
      const data =
        typeof update === "function" ? (update as (data: Data) => Data)(previous.data) : update;
      return { status: "ready", data };
    });
  }, []);

  return { ...state, reload, setData };
}
