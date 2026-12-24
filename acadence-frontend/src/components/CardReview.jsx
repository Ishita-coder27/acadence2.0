import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import toast from "react-hot-toast";
import { api, messageOf } from "../lib/api";
import { waitText } from "../lib/days";
import { award, celebrate } from "../suite/suite";

const GRADES = [
  { id: "forgot", label: "Forgot", mood: "sad", side: -1 },
  { id: "hard", label: "Hard", mood: "idle", side: -1 },
  { id: "good", label: "Good", mood: "happy", side: 1 },
  { id: "easy", label: "Easy", mood: "happy", side: 1 },
];
const THROW_DISTANCE = 110;

// A thrown card leaves on the side it was thrown to
const card = {
  enter: { opacity: 0, y: 40, scale: 0.94 },
  rest: { opacity: 1, y: 0, x: 0, scale: 1, rotate: 0 },
  leave: (side) => ({ opacity: 0, x: side * 420, rotate: side * 16, transition: { duration: 0.28 } }),
};

/** Goes through the cards that are due. Forgotten cards return at the end of the pile. */
export default function CardReview({ cards, onFinish }) {
  const [pile, setPile] = useState(cards);
  const [flipped, setFlipped] = useState(false);
  const [mood, setMood] = useState("think");
  const [side, setSide] = useState(1);
  const [tally, setTally] = useState({ known: 0, points: 0 });
  const saving = useRef(Promise.resolve());
  const dragged = useRef(false);
  const current = pile[0];

  const answer = useCallback((grade) => {
    if (!current || !flipped) return;
    const { id, mood: reaction, side: exit } = GRADES.find((g) => g.id === grade);
    setSide(exit);
    setMood(reaction);
    setFlipped(false);
    setPile(([first, ...rest]) => (id === "forgot" ? [...rest, { ...first, again: (first.again || 0) + 1 }] : rest));
    if (id !== "forgot") setTally((t) => ({ ...t, known: t.known + 1 }));

    // One at a time, so quick answers can't overtake each other
    saving.current = saving.current.then(async () => {
      try {
        const { card: saved, pointsAwarded } = await api("post", `/flashcards/${current._id}/review`, { grade: id });
        setTally((t) => ({ ...t, points: t.points + pointsAwarded }));
        setPile((all) => all.map((c) => (c._id === saved._id ? { ...c, ...saved } : c)));
      } catch (err) {
        toast.error(messageOf(err), { id: "card-save" });
      }
    });
  }, [current, flipped]);

  const turn = useCallback(() => {
    setFlipped((f) => !f);
    setMood("think");
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest("input, textarea, a")) return;
      if (e.key === " " || e.key === "Enter") {
        if (e.target.closest("button")) return; // the button handles it
        e.preventDefault();
        turn();
      } else if (GRADES[e.key - 1]) answer(GRADES[e.key - 1].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, turn]);

  const finished = !current;
  const done = useRef(null);
  useEffect(() => {
    if (finished) celebrate();
  }, [finished]);
  const finish = async () => {
    await saving.current;
    await award(tally.points, done.current);
    onFinish();
  };

  if (finished) {
    return (
      <div className="study-wait">
        <suite-signal mood="happy" style={{ "--size": "112px" }} aria-hidden="true" />
        <h2 className="s-display" role="status">All done</h2>
        <p className="s-muted">
          {tally.known} {tally.known === 1 ? "card" : "cards"} remembered{tally.points > 0 && `, ${tally.points} points earned`}.
        </p>
        <button className="s-btn" ref={done} onClick={finish}>Finish</button>
      </div>
    );
  }

  const known = tally.known;
  return (
    <MotionConfig reducedMotion="user">
      <div className="review">
        <div className="review-top">
          <suite-signal mood={mood} style={{ "--size": "44px" }} aria-hidden="true" />
          <div className="s-meter" role="img" aria-label={`${known} done, ${pile.length} left`}>
            <span style={{ width: `${(known / (known + pile.length)) * 100}%` }} />
          </div>
          <span className="s-muted">{pile.length} left</span>
          <button className="s-btn quiet small" onClick={() => saving.current.then(onFinish)}>Stop</button>
        </div>

        <div className="review-table">
          <AnimatePresence custom={side} mode="popLayout" initial={false}>
            <motion.button
              type="button"
              key={`${current._id}-${current.again || 0}`}
              className={`flip${flipped ? " flipped" : ""}`}
              custom={side}
              variants={card}
              initial="enter"
              animate="rest"
              exit="leave"
              drag={flipped ? "x" : false}
              dragSnapToOrigin
              dragElastic={0.7}
              whileDrag={{ cursor: "grabbing" }}
              onDragStart={() => { dragged.current = true; }}
              onDragEnd={(_, { offset }) => {
                setTimeout(() => { dragged.current = false; }, 0);
                if (Math.abs(offset.x) > THROW_DISTANCE) answer(offset.x > 0 ? "good" : "forgot");
              }}
              onClick={() => !dragged.current && turn()}
              aria-label={flipped ? `Answer: ${current.back}` : `Question: ${current.front}. Press to see the answer`}
            >
              <span className="flip-inner" aria-hidden="true">
                <span className="flip-face">{current.front}<small>Tap to turn</small></span>
                <span className="flip-face back">{current.back}</span>
              </span>
            </motion.button>
          </AnimatePresence>
        </div>

        <div className="review-grades" data-ready={flipped || undefined}>
          {GRADES.map(({ id, label }) => (
            <button key={id} type="button" className={id} disabled={!flipped} onClick={() => answer(id)}>
              {label}
              <small>{waitText(current.next[id])}</small>
            </button>
          ))}
        </div>
        <p className="s-muted review-help">Think of the answer, turn the card, then say how well you knew it. You can also throw it: right if you knew it, left if you forgot.</p>
      </div>
    </MotionConfig>
  );
}
