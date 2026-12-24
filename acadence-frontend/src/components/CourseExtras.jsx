import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaCheck } from "react-icons/fa";
import toast from "react-hot-toast";
import { useApi } from "../hooks/useApi";
import { api, messageOf } from "../lib/api";
import { celebrate } from "../suite/suite";

/** What a course can give besides its lessons: flashcards and a certificate. */
export default function CourseExtras({ courseId }) {
  const navigate = useNavigate();
  const { data } = useApi(`/certificates/course/${courseId}`);
  const [busy, setBusy] = useState("");

  const run = async (name, action) => {
    setBusy(name);
    try {
      await action();
    } catch (err) {
      toast.error(messageOf(err));
      setBusy("");
    }
  };
  const getCertificate = () => run("certificate", async () => {
    const { code } = await api("post", "/certificates", { courseId });
    celebrate();
    navigate(`/certificate/${code}`);
  });
  const makeCards = () => run("cards", async () => {
    const { added } = await api("post", "/flashcards/generate", { courseId });
    toast.success(`${added} new cards, ready to review`);
    navigate("/dashboard/cards");
  });

  const steps = data && [
    [data.done === data.lessons, `Finish every lesson (${data.done} of ${data.lessons})`],
    [data.score >= data.passScore, `Score ${data.passScore}% or more in the quiz${data.score === null ? "" : ` (your best: ${data.score}%)`}`],
  ];

  return (
    <div className="course-extras">
      <section className="s-card">
        <h2>Flashcards</h2>
        <p className="s-muted">Get cards on this course that come back just before you'd forget them.</p>
        <button className="s-btn quiet" disabled={Boolean(busy)} onClick={makeCards}>{busy === "cards" ? "Writing cards..." : "Make flashcards"}</button>
      </section>
      {(data?.certificate || data?.possible) && (
        <section className="s-card">
          <h2>Certificate</h2>
          {data.certificate ? (
            <>
              <p className="s-muted">You earned it. Download it or share the link.</p>
              <Link className="s-btn" to={`/certificate/${data.certificate.code}`}>See my certificate</Link>
            </>
          ) : (
            <>
              <ul className="steps">
                {steps.map(([done, text]) => (
                  <li key={text} className={done ? "done" : ""}><span><FaCheck aria-hidden="true" /></span>{text}{done && <span className="sr-only"> (done)</span>}</li>
                ))}
              </ul>
              <button className="s-btn" disabled={!data.ready || Boolean(busy)} onClick={getCertificate}>Get my certificate</button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
