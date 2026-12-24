import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEnvelope, FaGithub, FaWhatsapp } from "react-icons/fa";
import { AuthContext } from "../context/AuthContext";
import { CourseDemo, ResumeDemo, SearchDemo, VoiceDemo } from "../components/HomeDemos";
import PathField from "../components/PathField";
import Headline from "../suite/Headline";

const TOPICS = ["Dynamic programming", "Operating systems", "DBMS", "Computer networks", "System design", "OOP"];

const STOPS = [
  { id: "acadence", name: "Acadence", verb: "Learn the topic", text: "Name any CS topic, or upload your own notes, and get short lessons with a quiz. Flashcards bring it back before you forget it.", to: "/dashboard", link: "Open Acadence", Demo: CourseDemo },
  { id: "codevanta", name: "Codevanta", verb: "Solve the problems", text: "75 interview problems in 12 topics, in JavaScript, Python, Java, C++ or C. Get a hint when you're stuck, or solve it live with a friend.", to: "/open/codevanta", link: "Open Codevanta", Demo: SearchDemo },
  { id: "voca", name: "Voca AI", verb: "Practise the interview", text: "Answer out loud. The interviewer asks follow-ups about what you said and tells you what was missing.", to: "/open/voca", link: "Open Voca AI", Demo: VoiceDemo },
  { id: "resume", name: "Resume Lab", verb: "Fix the resume", text: "Match it to a real job description, then rewrite the lines that undersell you. It never makes up facts.", to: "/open/resume", link: "Open Resume Lab", Demo: ResumeDemo },
];

const EXTRAS = [
  ["A plan up to your interview date", "Say when it is and how long you can study. You get tasks for each day across all four apps, and they tick themselves off.", "/dashboard/plan"],
  ["Courses from your own notes", "Paste them, or add a PDF or a photo of your notebook.", "/dashboard/allcourses?notes=1"],
  ["A weekly race with friends", "Compare the points you earned this week and finish the same challenge.", "/dashboard/friends"],
  ["Certificates you can check", "Finish a course and score 70% in its quiz. Anyone can check it with the link.", "/dashboard/progress"],
];

const FAQ = [
  ["Who is this for?", "Students and early-career developers preparing for SDE and other tech roles. It works for semester exams in CS subjects too."],
  ["How do the AI courses work?", "Tell Acadence a topic, a level and how many lessons you want. It writes the lessons and a quiz, and you can start straight away."],
  ["Can I learn from my own notes?", "Yes. Paste them, or add a PDF or a photo, and Acadence turns them into lessons and a quiz. You can make flashcards from any course too."],
  ["How do points and streaks work?", "A lesson earns 5 points and a finished quiz earns 20. Interviews in Voca AI and solved problems in Codevanta count too. Study something every day to keep your streak."],
  ["Do I need a separate account for each app?", "No. Sign in to Acadence once, confirm your email, and the other three open already signed in."],
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [topic, setTopic] = useState("");

  const makeCourse = (name) => navigate(`/dashboard/allcourses?${new URLSearchParams({ topic: name })}`);

  return (
    <div className="home">
      <PathField>
        <h1 className="s-display"><Headline>The shortest path to your SDE offer</Headline></h1>
        <p>Learn the topic, solve the problems, practise the interview, fix the resume. One account for all four.</p>
        <form
          className="home-ask"
          onSubmit={(e) => {
            e.preventDefault();
            if (topic.trim()) makeCourse(topic.trim());
          }}
        >
          <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={100} aria-label="A topic you want to learn" placeholder="What do you need to learn?" />
          <button className="s-btn" disabled={!topic.trim()}>Make a course</button>
        </form>
        <div className="home-topics">{TOPICS.map((name) => <button key={name} type="button" onClick={() => makeCourse(name)}>{name}</button>)}</div>
      </PathField>

      <section id="about" className="s-wrap route">
        {STOPS.map(({ id, name, verb, text, to, link, Demo }) => (
          <article key={id} style={{ "--c": `var(--app-${id})` }}>
            <span className="route-line" aria-hidden="true" />
            <div>
              <h2 className="s-display">{verb}</h2>
              <p>{text}</p>
              <Link to={to}>{link}<span className="s-sr"> ({name})</span></Link>
            </div>
            <Demo onMake={makeCourse} />
          </article>
        ))}
        <div className="route-end"><span aria-hidden="true" /><h2 className="s-display">Then go and get the offer</h2></div>
      </section>

      <section className="s-wrap home-extras">
        <h2 className="s-display">What keeps you going</h2>
        <ul>
          {EXTRAS.map(([title, text, to]) => (
            <li key={title}><Link to={to}><h3>{title}</h3><p>{text}</p></Link></li>
          ))}
        </ul>
      </section>

      <section id="faq" className="s-wrap home-faq">
        <h2 className="s-display">Questions</h2>
        <div>
          {FAQ.map(([question, answer]) => (
            <details key={question} name="faq">
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="home-end">
        <div className="s-wrap">
          <h2 className="s-display"><Headline>Your first step takes ten minutes</Headline></h2>
          <button className="s-btn" onClick={() => navigate(user ? "/dashboard" : "/signup")}>{user ? "Go to my dashboard" : "Create a free account"}</button>
        </div>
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
