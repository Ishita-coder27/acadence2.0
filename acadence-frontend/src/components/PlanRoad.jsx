import { useEffect, useRef } from "react";
import { FaCheck, FaFlagCheckered } from "react-icons/fa";
import { longDay, shortDay } from "../lib/days";

const STEP = 84;
const HEIGHT = 172;
const LEVELS = [112, 112, 62, 62, 62, 112, 112, 62]; // where each stop sits, repeating
const levelAt = (i) => LEVELS[i % LEVELS.length];

/** The way to the big day as a metro map: one stop per study day, coloured in as far as today. */
export default function PlanRoad({ plan, selected, onSelect }) {
  const road = useRef(null);
  const { days, today, date } = plan;
  const current = days.findIndex((d) => d.day >= today);
  const here = current === -1 ? days.length : current;
  const width = (days.length + 1) * STEP;
  const at = (i) => ({ x: i * STEP + STEP / 2, y: levelAt(i) });

  // Lines run flat and change level at 45 degrees
  const lineTo = (last) =>
    Array.from({ length: last + 1 }, (_, i) => at(i))
      .map(({ x, y }, i, all) => {
        if (!i) return `M ${x} ${y}`;
        const from = all[i - 1];
        const run = (STEP - Math.abs(y - from.y)) / 2;
        return y === from.y ? `H ${x}` : `H ${from.x + run} L ${x - run} ${y} H ${x}`;
      })
      .join(" ");

  // How far along the line a stop is: slanted parts are longer than they are wide
  const distanceTo = (last) =>
    Array.from({ length: last }, (_, i) => Math.abs(at(i + 1).y - at(i).y)).reduce((sum, rise) => sum + (rise ? STEP - rise + Math.hypot(rise, rise) : STEP), 0);
  const chosen = Math.max(0, days.findIndex((d) => d.day === selected));

  useEffect(() => {
    road.current.scrollLeft = here * STEP + STEP / 2 - road.current.clientWidth / 2;
  }, [here]);

  return (
    <div className="plan-road" ref={road} tabIndex={0} role="group" aria-label="Your study days">
      <div style={{ width, height: HEIGHT }}>
        <svg className="plan-line" width={width} height={HEIGHT} aria-hidden="true">
          <path d={lineTo(days.length)} />
          {here > 0 && <path className="travelled" pathLength="1" d={lineTo(here)} />}
        </svg>
        <span className="plan-train" style={{ offsetPath: `path("${lineTo(days.length)}")`, offsetDistance: `${distanceTo(chosen)}px` }} aria-hidden="true" />
        {days.map(({ day, tasks }, i) => {
          const done = tasks.filter((t) => t.done).length;
          const state = `${done === tasks.length ? "done" : day < today ? "missed" : "ahead"}${day === today ? " today" : ""}`;
          return (
            <button
              key={day}
              type="button"
              className={`plan-stone ${state}`}
              style={{ left: at(i).x, top: at(i).y }}
              aria-pressed={day === selected}
              aria-label={`${longDay(day)}: ${done} of ${tasks.length} done`}
              onClick={() => onSelect(day)}
            >
              {done === tasks.length ? <FaCheck aria-hidden="true" /> : tasks.length}
              <span>{day === today ? "Today" : shortDay(day)}</span>
            </button>
          );
        })}
        <div className="plan-stone flag" style={{ left: at(days.length).x, top: at(days.length).y }} role="img" aria-label={`${longDay(date)}: your ${plan.kind}`}>
          <FaFlagCheckered aria-hidden="true" />
          <span>{shortDay(date)}</span>
        </div>
      </div>
    </div>
  );
}
