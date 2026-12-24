import Headline from "../suite/Headline";
import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import CardDeck from "../components/CardDeck";
import CardReview from "../components/CardReview";
import { AuthContext } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { api, messageOf } from "../lib/api";
import { dayFromNow, longDay } from "../lib/days";

export default function Flashcards() {
  const { refreshUser } = useContext(AuthContext);
  const { data, error, reload } = useApi("/flashcards");
  const [reviewing, setReviewing] = useState(false);
  const [open, setOpen] = useState(null);
  const [making, setMaking] = useState(null);

  const make = async (courseId) => {
    setMaking(courseId);
    try {
      const { added } = await api("post", "/flashcards/generate", { courseId });
      toast.success(`${added} new cards, ready to review`);
      await reload();
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setMaking(null);
    }
  };

  const finish = async () => {
    await Promise.all([reload(), refreshUser()]);
    setReviewing(false);
  };

  if (error && !data) return <p className="study study-error" role="alert">{error}</p>;
  if (!data) return <p className="study s-muted">Loading your cards...</p>;
  if (reviewing) return <div className="study"><CardReview cards={data.due} onFinish={finish} /></div>;

  const { dueCount, total, nextDue, decks } = data;
  const heading = dueCount ? `${dueCount} ${dueCount === 1 ? "card is" : "cards are"} ready` : total ? "Nothing to review right now" : "Remember what you learn";
  const detail = dueCount
    ? "Each one is back just before you'd forget it."
    : nextDue ? `Your next cards come back on ${longDay(nextDue)}.` : "Make cards from a course. They come back just before you'd forget them.";

  return (
    <div className="study">
      <header className="study-head">
        <suite-signal mood={total && !dueCount ? "happy" : "idle"} style={{ "--size": "76px" }} aria-hidden="true" />
        <div>
          <h1 className="s-display"><Headline>{heading}</Headline></h1>
          <p>{detail}</p>
        </div>
        {dueCount > 0 && <button className="s-btn" onClick={() => setReviewing(true)}>Start review</button>}
      </header>

      <h2>Your cards</h2>
      <ul className="decks">
        {decks.map((deck) => {
          const id = String(deck.courseId);
          return (
            <li key={id} className="s-card">
              <div className="deck-row">
                <div>
                  <strong>{deck.title}</strong>
                  <p className="s-muted">
                    {deck.total ? `${deck.total} cards, ${deck.due} due, ${deck.learned} known well` : "No cards yet"}
                  </p>
                </div>
                <div className="study-actions">
                  {deck.courseId && (
                    <button className={`s-btn small${deck.total ? " quiet" : ""}`} disabled={making !== null} onClick={() => make(deck.courseId)}>
                      {making === deck.courseId ? "Writing cards..." : deck.total ? "Add more" : "Make cards"}
                    </button>
                  )}
                  <button className="s-btn quiet small" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>
                    {open === id ? "Close" : "Edit"}
                  </button>
                </div>
              </div>
              {open === id && <CardDeck courseId={deck.courseId} today={dayFromNow(0)} onChange={reload} />}
            </li>
          );
        })}
      </ul>
      {decks.length === 1 && <p className="s-muted">Cards can be written for you from a course. <Link to="/dashboard/allcourses">Make your first course</Link></p>}
    </div>
  );
}
