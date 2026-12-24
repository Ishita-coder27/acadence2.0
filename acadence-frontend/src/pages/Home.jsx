import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEnvelope, FaGithub, FaWhatsapp } from "react-icons/fa";
import { AuthContext } from "../context/AuthContext";
import TopicPlayground from "../components/TopicPlayground";

const APPS = [
  { id: "acadence", name: "Acadence", line: "Learn it", text: "Name a topic and get a full course with lessons and a quiz.", to: "/dashboard" },
  { id: "codevanta", name: "Codevanta", line: "Build it", text: "Solve 75 interview problems, alone or live with a friend.", to: "/open/codevanta" },
  { id: "voca", name: "Voca AI", line: "Say it", text: "Practise interviews out loud with an interviewer who asks back.", to: "/open/voca" },
  { id: "resume", name: "Resume Lab", line: "Send it", text: "Match your resume to a job and see exactly what to fix.", to: "/open/resume" },
];

const FAQ = [
  ["How do the AI courses work?", "Tell Acadence a topic, a level and how many lessons you want. It writes the lessons and a quiz, and you can start straight away."],
  ["Can I learn at my own pace?", "Yes. There are no deadlines. Your lessons, points and place in each course are saved."],
  ["How do points and streaks work?", "A lesson earns 5 points and a finished quiz earns 20. Interviews in Voca AI and solved problems in Codevanta count too. Learn something every day to keep your streak."],
  ["Do I need a separate account for each app?", "No. Sign in to Acadence once, confirm your email, and the other three open already signed in."],
  ["Is it good for beginners?", "Yes. Pick Beginner when you make a course or start an interview, and move up when it feels easy."],
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [topic, setTopic] = useState("");

  const makeCourse = (name) => navigate(`/dashboard/allcourses?${new URLSearchParams({ topic: name })}`);

  return (
    <div className="home">
      <section className="s-wrap home-hero">
        <h1 className="s-display">What do you want to get&nbsp;good&nbsp;at?</h1>
        <form
          className="home-ask"
          onSubmit={(e) => {
            e.preventDefault();
            if (topic.trim()) makeCourse(topic.trim());
          }}
        >
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={100}
            aria-label="A topic you want to learn"
            placeholder="Type a topic, or grab one below"
          />
          <button className="s-btn" disabled={!topic.trim()}>Make my course</button>
        </form>
        <TopicPlayground onPick={makeCourse} />
      </section>

      <section id="about" className="s-wrap home-apps">
        <h2 className="s-display">Four apps, one account</h2>
        <p className="s-muted">Go from learning a skill to getting hired for it.</p>
        <div className="home-grid s-stagger">
          {APPS.map((app) => (
            <a key={app.id} href={app.to} className="home-app" data-tilt="" style={{ "--c": `var(--app-${app.id})` }}
              onClick={(e) => {
                e.preventDefault();
                navigate(app.to);
              }}
            >
              <span className="s-display">{app.line}</span>
              <strong>{app.name}</strong>
              <p>{app.text}</p>
            </a>
          ))}
        </div>
      </section>

      <section id="faq" className="s-wrap home-faq">
        <h2 className="s-display">Good questions</h2>
        <div>
          {FAQ.map(([question, answer]) => (
            <details key={question} name="faq">
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="s-wrap home-end">
        <ace-buddy mood="happy" style={{ "--size": "130px" }} aria-hidden="true" />
        <h2 className="s-display">Start with ten minutes today</h2>
        <button className="s-btn" onClick={() => navigate(user ? "/dashboard" : "/signup")}>
          {user ? "Go to my dashboard" : "Create a free account"}
        </button>
      </section>

      <footer id="contact" className="s-wrap home-footer">
        <span>© {new Date().getFullYear()} Acadence</span>
        <nav aria-label="Contact">
          <a href="mailto:aanyasinghal32@gmail.com?subject=Question%20about%20Acadence"><FaEnvelope aria-hidden="true" /> Email</a>
          <a href="https://wa.me/9837985368" target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" /> WhatsApp</a>
          <a href="https://github.com/Ishita-coder27/acadence2.0" target="_blank" rel="noreferrer"><FaGithub aria-hidden="true" /> GitHub</a>
        </nav>
      </footer>
    </div>
  );
}
