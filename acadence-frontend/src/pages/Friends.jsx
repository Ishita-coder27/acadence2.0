import Headline from "../suite/Headline";
import { useContext, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaTimes } from "react-icons/fa";
import toast from "react-hot-toast";
import { AuthContext } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { api, messageOf } from "../lib/api";
import { longDay } from "../lib/days";
import { award, celebrate } from "../suite/suite";

const COLOURS = ["acadence", "codevanta", "voca", "resume"];
const firstName = (name) => name.split(" ")[0];

/** One line per person, as long as the points they earned this week. */
function Race({ board, challenge, onRemove }) {
  const best = Math.max(1, ...board.map((p) => p.points));
  return (
    <ol className="race">
      {board.map((person, i) => (
        <li key={person.id} className={person.me ? "me" : ""} style={{ "--c": `var(--app-${COLOURS[i % COLOURS.length]})` }}>
          <span className="race-place">{i + 1}</span>
          <span className="race-name">
            <strong>{person.me ? "You" : person.name}</strong>
            <small>{person.streak} day streak, challenge {person.challenge}/{challenge.goal}</small>
          </span>
          <span className="race-lane" aria-hidden="true"><span style={{ "--far": person.points / best }} data-first={person.name.charAt(0).toUpperCase()} /></span>
          <strong className="race-points"><count-up value={person.points} /><small> points</small></strong>
          {person.me ? <span /> : (
            <button type="button" className="icon-btn" aria-label={`Remove ${person.name}`} onClick={() => onRemove(person)}><FaTimes /></button>
          )}
        </li>
      ))}
    </ol>
  );
}

export default function Friends() {
  const { refreshUser } = useContext(AuthContext);
  const [params, setParams] = useSearchParams();
  const { data, error, reload } = useApi("/friends");
  const [code, setCode] = useState(params.get("add") || ""); // filled in by an invite link
  const [busy, setBusy] = useState(false);
  const claimButton = useRef(null);

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
      await reload();
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const add = (e) => {
    e.preventDefault();
    run(async () => {
      const { name, status } = await api("post", "/friends/requests", { code });
      toast.success(status === "friends" ? `You and ${name} are friends now` : `Request sent to ${name}`);
      setCode("");
      setParams({}, { replace: true });
    });
  };
  const accept = (person) => run(async () => {
    await api("post", `/friends/requests/${person.id}/accept`);
    celebrate();
  });
  const decline = (person) => run(() => api("delete", `/friends/${person.id}`));
  const remove = (person) => window.confirm(`Remove ${person.name} from your friends?`) && decline(person);
  const claim = () => run(async () => {
    const { pointsAwarded } = await api("post", "/friends/challenge/claim");
    celebrate();
    await award(pointsAwarded, claimButton.current);
    await refreshUser();
  });
  const share = async () => {
    const url = `${window.location.origin}/dashboard/friends?add=${data.code}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "Learn with me on Acadence", url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Invite link copied");
      }
    } catch (err) {
      if (err.name !== "AbortError") toast.error("Couldn't copy the link. Send your code instead.");
    }
  };
  const renew = () => window.confirm("Get a new code? The old code and invite link will stop working.") && run(() => api("post", "/friends/code"));

  if (error && !data) return <p className="study study-error" role="alert">{error}</p>;
  if (!data) return <p className="study s-muted">Loading your friends...</p>;

  const { board, requests, waiting, lastWinner, challenge } = data;
  const alone = board.length === 1;
  const mine = Math.min(challenge.mine, challenge.goal);
  const leader = board[0];

  return (
    <div className="study">
      <header className="study-head">
        <div>
          <h1 className="s-display">
            <Headline>{alone ? "Prepare with your batch" : leader.points === 0 ? "Who moves first this week?" : leader.me ? "You're in front" : `${firstName(leader.name)} is in front`}</Headline>
          </h1>
          <p>
            {alone
              ? "Send a friend your invite link and compare the points you earn each week."
              : `This week's points count until ${longDay(challenge.endsOn)}.${lastWinner ? ` Last week ${lastWinner.me ? "you" : firstName(lastWinner.name)} won with ${lastWinner.points}.` : ""}`}
          </p>
        </div>
      </header>

      {requests.map((person) => (
        <div key={person.id} className="study-note">
          <p><strong>{person.name}</strong> wants to be your friend.</p>
          <div className="study-actions">
            <button className="s-btn small" disabled={busy} onClick={() => accept(person)}>Accept</button>
            <button className="s-btn quiet small" disabled={busy} onClick={() => decline(person)}>No thanks</button>
          </div>
        </div>
      ))}

      <Race board={board} challenge={challenge} onRemove={remove} />

      <div className="friend-columns">
        <section className="challenge">
          <h2>This week: {challenge.title.charAt(0).toLowerCase() + challenge.title.slice(1)}</h2>
          <div className="s-meter" role="img" aria-label={`${mine} of ${challenge.goal}`}><span style={{ width: `${(mine / challenge.goal) * 100}%` }} /></div>
          <p>{mine} of {challenge.goal}. Finish it for {challenge.reward} extra points.</p>
          {challenge.claimed ? <strong>Done, points collected</strong> : (
            <button className="s-btn" ref={claimButton} disabled={busy || mine < challenge.goal} onClick={claim}>Collect {challenge.reward} points</button>
          )}
        </section>

        <section>
          <h2>Add friends</h2>
          <p>Your code is <strong className="friend-code">{data.code}</strong></p>
          <div className="study-actions">
            <button className="s-btn small" onClick={share}>Share invite link</button>
            <button className="s-btn quiet small" onClick={renew} disabled={busy}>New code</button>
          </div>
          <form className="friend-add" onSubmit={add}>
            <label>
              Got a friend's code?
              <input className="field" value={code} maxLength={20} onChange={(e) => setCode(e.target.value)} placeholder="ABCD-2345" autoCapitalize="characters" autoComplete="off" />
            </label>
            <button className="s-btn quiet" disabled={busy || !code.trim()}>Send request</button>
          </form>
          {waiting > 0 && <p className="s-muted">Waiting for {waiting} {waiting === 1 ? "friend" : "friends"} to accept.</p>}
          <p className="s-muted">Friends see your name, weekly points, streak and challenge progress. Nothing else.</p>
        </section>
      </div>
    </div>
  );
}
