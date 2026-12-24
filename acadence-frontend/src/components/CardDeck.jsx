import { useState } from "react";
import { FaPen, FaTrash } from "react-icons/fa";
import toast from "react-hot-toast";
import { useApi } from "../hooks/useApi";
import { api, messageOf } from "../lib/api";
import { format } from "../lib/days";

const MAX = { front: 300, back: 1000 };

function CardForm({ card, submitLabel, onSubmit, onCancel }) {
  const [front, setFront] = useState(card?.front || "");
  const [back, setBack] = useState(card?.back || "");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit({ front, back });
      if (!card) {
        setFront("");
        setBack("");
      }
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card-form" onSubmit={submit}>
      <label>Question<input className="field" value={front} maxLength={MAX.front} required onChange={(e) => setFront(e.target.value)} /></label>
      <label>Answer<textarea className="field" rows={2} value={back} maxLength={MAX.back} required onChange={(e) => setBack(e.target.value)} /></label>
      <div className="study-actions">
        <button className="s-btn small" disabled={busy || !front.trim() || !back.trim()}>{submitLabel}</button>
        {onCancel && <button type="button" className="s-btn quiet small" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

/** The cards of one course, to add, change or delete. */
export default function CardDeck({ courseId, today, onChange }) {
  const { data: cards, error, reload } = useApi(`/flashcards/deck/${courseId || "own"}`);
  const [editing, setEditing] = useState(null);

  const refresh = async () => {
    await reload();
    onChange();
  };
  const remove = async (card) => {
    try {
      await api("delete", `/flashcards/${card._id}`);
      await refresh();
    } catch (err) {
      toast.error(messageOf(err));
    }
  };

  if (error) return <p className="study-error" role="alert">{error}</p>;
  if (!cards) return <p className="s-muted">Loading cards...</p>;
  return (
    <div className="deck-cards">
      <CardForm submitLabel="Add card" onSubmit={async (fields) => {
        await api("post", "/flashcards", { ...fields, courseId });
        await refresh();
      }} />
      <ul>
        {cards.map((card) => (
          <li key={card._id}>
            {editing === card._id ? (
              <CardForm card={card} submitLabel="Save" onCancel={() => setEditing(null)} onSubmit={async (fields) => {
                await api("put", `/flashcards/${card._id}`, fields);
                setEditing(null);
                await refresh();
              }} />
            ) : (
              <>
                <span><strong>{card.front}</strong>{card.back}</span>
                <small className="s-muted">{card.due <= today ? "due now" : `back on ${format(card.due, { day: "numeric", month: "short" })}`}</small>
                <button type="button" className="icon-btn" aria-label={`Edit: ${card.front}`} onClick={() => setEditing(card._id)}><FaPen /></button>
                <button type="button" className="icon-btn" aria-label={`Delete: ${card.front}`} onClick={() => remove(card)}><FaTrash /></button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
