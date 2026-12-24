import { useContext, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { AuthContext } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { SIZE, drawCertificate } from "../lib/certificateImage";

const linkedInLink = ({ title, code, issuedAt }, url) => {
  const date = new Date(issuedAt);
  return `https://www.linkedin.com/profile/add?${new URLSearchParams({
    startTask: "CERTIFICATION_NAME", name: title, organizationName: "Acadence",
    issueYear: date.getFullYear(), issueMonth: date.getMonth() + 1, certUrl: url, certId: code,
  })}`;
};

/** A certificate, for its owner and for anyone they send the link to. */
export default function Certificate() {
  const { code } = useParams();
  const { token } = useContext(AuthContext);
  const { data, error } = useApi(`/certificates/check/${encodeURIComponent(code)}`);
  const [mine, setMine] = useState(false);
  const canvas = useRef(null);
  const url = data && `${window.location.origin}/certificate/${data.code}`;

  useEffect(() => {
    if (data) drawCertificate(canvas.current, data, url.replace(/^https?:\/\//, ""));
  }, [data, url]);

  useEffect(() => {
    if (!token || !data) return;
    let active = true;
    api("get", "/certificates").then((all) => active && setMine(all.some((c) => c.code === data.code))).catch(() => {});
    return () => {
      active = false;
    };
  }, [token, data]);

  const download = () =>
    canvas.current.toBlob((blob) => {
      const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `acadence-certificate-${data.code}.png` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
  const copy = () =>
    navigator.clipboard.writeText(url).then(() => toast.success("Link copied"), () => toast.error("Couldn't copy. The link is in the address bar."));

  if (error) {
    return (
      <main className="open-app">
        <suite-signal mood="sad" style={{ "--size": "112px" }} aria-hidden="true" />
        <h1 className="s-display">{error}</h1>
        <p className="s-muted">Check the code for typing mistakes, or ask for the link again.</p>
      </main>
    );
  }
  if (!data) return <main className="open-app"><p className="s-muted">Loading the certificate...</p></main>;

  return (
    <main className="certificate s-page">
      <canvas ref={canvas} width={SIZE.width} height={SIZE.height} role="img" aria-label={`Certificate for ${data.name}: ${data.title}`} />
      {mine ? (
        <div className="study-actions">
          <button className="s-btn" onClick={download}>Download</button>
          <button className="s-btn quiet" onClick={copy}>Copy link</button>
          <a className="s-btn quiet" href={linkedInLink(data, url)} target="_blank" rel="noopener noreferrer">Add to LinkedIn</a>
        </div>
      ) : (
        <div className="certificate-check">
          <p>
            <strong>This certificate is real.</strong> {data.name} finished {data.lessons} lessons{data.fromNotes ? " made from their own notes" : ""} and
            scored {data.score}% in the quiz. Acadence is a study app, not a school or an exam board.
          </p>
          <Link className="s-btn" to="/">Learn something yourself</Link>
        </div>
      )}
    </main>
  );
}
