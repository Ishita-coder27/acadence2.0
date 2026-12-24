import { useCallback, useEffect, useState } from "react";
import { api, messageOf } from "../lib/api";

/** Loads something for a page. `data` is undefined until it arrives. */
export function useApi(path) {
  const [data, setData] = useState();
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setData(await api("get", path));
      setError("");
    } catch (err) {
      setError(messageOf(err));
    }
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, error, reload };
}
