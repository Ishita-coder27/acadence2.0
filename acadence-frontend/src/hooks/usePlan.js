import { useEffect } from "react";
import toast from "react-hot-toast";
import { useApi } from "./useApi";
import { api, messageOf } from "../lib/api";
import { celebrate } from "../suite/suite";

/** The learner's study plan, with ticking. `plan` is null when they have none. */
export function usePlan() {
  const { data: plan, setData: setPlan, error, reload } = useApi("/plan");

  // Tasks tick themselves while the learner works in another app, so look again on return
  useEffect(() => {
    const onReturn = () => !document.hidden && reload();
    document.addEventListener("visibilitychange", onReturn);
    return () => document.removeEventListener("visibilitychange", onReturn);
  }, [reload]);

  const tick = async (task) => {
    const done = !task.done;
    const setDone = (value) =>
      setPlan((p) => ({ ...p, days: p.days.map((d) => ({ ...d, tasks: d.tasks.map((t) => (t._id === task._id ? { ...t, done: value } : t)) })) }));
    setDone(done);

    const day = plan.days.find((d) => d.tasks.some((t) => t._id === task._id));
    if (done && day.tasks.every((t) => t.done || t._id === task._id)) celebrate();
    try {
      await api("patch", `/plan/tasks/${task._id}`, { done });
    } catch (err) {
      setDone(!done);
      toast.error(messageOf(err));
    }
  };

  return { plan, setPlan, error, reload, tick };
}
