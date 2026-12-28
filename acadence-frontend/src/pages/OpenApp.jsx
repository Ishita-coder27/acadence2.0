import { useContext, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import axios from "axios";
import API_BASE_URL from "../config";
import { AuthContext } from "../context/AuthContext";
import VerifyEmailDialog from "../components/VerifyEmailDialog";
import { getTheme } from "../suite/suite";
import { whenAwake } from "../suite/whenAwake";

const NAMES = { codevanta: "Codevanta", voca: "Voca AI", resume: "Resume Lab" };

/** Signs the learner in to a linked app and sends them there. Every link between apps comes through here. */
export default function OpenApp() {
  const { app } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { token } = useContext(AuthContext);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(NAMES[app] ? "" : "We don't know that app.");
  const started = useRef(false);

  const open = async () => {
    setError("");
    try {
      const { data } = await whenAwake(() => axios.post(`${API_BASE_URL}/api/sso/launch`, { app }, { headers: { Authorization: `Bearer ${token}` } }));
      const joiner = /[?#]/.test(data.url) ? "&" : "?";
      const to = params.get("to"); // the page to land on; the app checks that it knows it
      window.location.replace(`${data.url}${joiner}${new URLSearchParams({ theme: getTheme(), ...(to && { to }) })}`);
    } catch (err) {
      if (err.response?.data?.code === "EMAIL_NOT_VERIFIED") setVerifying(true);
      else if (err.response?.status !== 401) setError(err.response?.data?.message || "We couldn't reach the server. Please try again.");
    }
  };

  useEffect(() => {
    if (started.current || !NAMES[app]) return;
    started.current = true; // each visit makes one sign-in code
    open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="open-app">
      <suite-signal mood={error ? "sad" : verifying ? "idle" : "think"} style={{ "--size": "112px" }} aria-hidden="true" />
      <h1 className="s-display" role="status">{error || (verifying ? "One quick check first" : `Opening ${NAMES[app]}...`)}</h1>
      {!error && !verifying && <p className="s-muted">It can take up to a minute if the app was asleep.</p>}
      {error && (
        <div className="open-app-actions">
          {NAMES[app] && <button className="s-btn" onClick={open}>Try again</button>}
          <button className="s-btn quiet" onClick={() => navigate("/dashboard")}>Back to Acadence</button>
        </div>
      )}
      {verifying && (
        <VerifyEmailDialog
          onClose={() => navigate("/dashboard")}
          onVerified={() => {
            setVerifying(false);
            open();
          }}
        />
      )}
    </main>
  );
}
