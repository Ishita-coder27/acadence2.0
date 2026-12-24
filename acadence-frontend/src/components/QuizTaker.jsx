import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { api, messageOf } from "../lib/api";
import { award, celebrate } from "../suite/suite";

const GOOD_SCORE = 80;

/** One question at a time, then the result. Calls onComplete with the server's reply once the points have arrived. */
export default function QuizTaker({ quiz, onComplete }) {
  const { questions } = quiz;
  const [at, setAt] = useState(0);
  const [side, setSide] = useState(1); // which way the next question comes in
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState(null);
  const button = useRef(null);

  const go = (next) => {
    setSide(Math.sign(next - at) || 1);
    setAt(next);
  };

  const submit = async () => {
    const missing = questions.flatMap((_, i) => (answers[i] ? [] : [i + 1]));
    if (missing.length) {
      toast.error(`Still to answer: ${missing.join(", ")}`);
      go(missing[0] - 1);
      return;
    }
    setBusy(true);
    try {
      const reply = await api("post", `/quizzes/${quiz._id}/submit`, { answers: questions.map((_, i) => answers[i]) });
      if (reply.percentage >= GOOD_SCORE) celebrate();
      const arrived = award(reply.pointsAwarded, button.current);
      setResults(reply);
      window.scrollTo(0, 0);
      await arrived;
      onComplete?.(reply);
    } catch (error) {
      toast.error(messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  const again = () => {
    setResults(null);
    setAnswers({});
    setAt(0);
  };

  if (results) return <QuizResult questions={questions} results={results} onAgain={again} />;

  const question = questions[at];
  const last = at === questions.length - 1;
  return (
    <div className="quiz">
      <div className="quiz-steps" role="group" aria-label="Questions">
        {questions.map((_, i) => (
          <button key={i} type="button" className={answers[i] ? "answered" : ""} aria-current={i === at ? "step" : undefined} aria-label={`Question ${i + 1}${answers[i] ? ", answered" : ""}`} onClick={() => go(i)} />
        ))}
        <span className="s-muted">{at + 1} of {questions.length}</span>
      </div>

      <div className="quiz-question" key={at} style={{ "--side": side }}>
        <h2>{question.ques}</h2>
        <div className="s-stagger">
          {question.options.map((option, i) => (
            <button key={option} type="button" className={`quiz-option${answers[at] === option ? " picked" : ""}`} aria-pressed={answers[at] === option} onClick={() => setAnswers({ ...answers, [at]: option })}>
              <b>{String.fromCharCode(65 + i)}</b>
              <span>{option}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="study-actions quiz-nav">
        <button type="button" className="s-btn quiet" disabled={at === 0} onClick={() => go(at - 1)}>Previous</button>
        {last
          ? <button type="button" className="s-btn" ref={button} disabled={busy} onClick={submit}>{busy ? "Checking..." : "Finish quiz"}</button>
          : <button type="button" className="s-btn" onClick={() => go(at + 1)}>Next</button>}
      </div>
    </div>
  );
}

function QuizResult({ questions, results, onAgain }) {
  const { percentage, correctAnswers, totalQuestions, pointsAwarded, alreadyCompleted, results: marks } = results;
  return (
    <div className="quiz">
      <header className="quiz-score">
        <p className="s-display"><count-up value={percentage} />%</p>
        <div>
          {/* One cell per question, checked one after another */}
          <div className="quiz-marks" aria-hidden="true">{marks.map((mark, i) => <span key={i} className={mark.isCorrect ? "right" : "wrong"} style={{ "--i": i }} />)}</div>
          <p>
            {correctAnswers} of {totalQuestions} right.
            {pointsAwarded > 0 && ` You earned ${pointsAwarded} points.`}
            {alreadyCompleted && " Points are only given the first time."}
          </p>
        </div>
        <button type="button" className="s-btn quiet" onClick={onAgain}>Try again</button>
      </header>
      <ol className="quiz-review">
        {questions.map(({ ques }, i) => {
          const { isCorrect, selectedAnswer, correctAnswer, explanation } = marks[i];
          return (
            <li key={ques} className={isCorrect ? "right" : "wrong"} style={{ "--i": i }}>
              <h3>{ques}</h3>
              <p>You said <strong>{selectedAnswer}</strong>{!isCorrect && <>. The answer is <strong className="answer">{correctAnswer}</strong></>}</p>
              {explanation && <p className="s-muted">{explanation}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
