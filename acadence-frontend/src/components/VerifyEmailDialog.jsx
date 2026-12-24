import { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import API_BASE_URL from "../config";
import { AuthContext } from "../context/AuthContext";

export default function VerifyEmailDialog({ onClose, onVerified }) {
  const { user, token, refreshUser } = useContext(AuthContext);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (sent) inputRef.current?.focus();
  }, [sent]);

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    await refreshUser();
    onVerified();
  };

  const sendCode = () =>
    run(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/users/verify-email/send`, {}, { headers });
      if (data.alreadyVerified) return finish();
      setCode("");
      setSent(true);
    });

  const verify = (e) => {
    e.preventDefault();
    run(async () => {
      await axios.post(`${API_BASE_URL}/api/users/verify-email`, { code }, { headers });
      toast.success("Email verified. You can open your apps now.");
      await finish();
    });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.6)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        onSubmit={verify}
        role="dialog"
        aria-modal="true"
        aria-labelledby="verify-title"
        className="w-full max-w-md rounded-xl border p-6 shadow-custom-xl"
        style={{ backgroundColor: "var(--color-bg-elevated)", borderColor: "var(--color-border-light)" }}
      >
        <h2 id="verify-title" className="text-xl font-bold mb-2" style={{ color: "var(--color-text-primary)" }}>
          Verify your email
        </h2>
        <p className="text-sm mb-5" style={{ color: "var(--color-text-secondary)" }}>
          {sent
            ? `Enter the 6-digit code we sent to ${user?.email}. It works for 15 minutes.`
            : `You only need to do this once. After that, Codevanta, Voca AI and Resume Lab open signed in as ${user?.email}.`}
        </p>

        {sent && (
          <input
            ref={inputRef}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="6-digit code"
            placeholder="000000"
            className="w-full p-3 mb-4 rounded-lg border outline-none text-center text-2xl tracking-[0.4em]"
            style={{
              backgroundColor: "var(--color-bg-primary)",
              borderColor: "var(--color-border-medium)",
              color: "var(--color-text-primary)",
            }}
          />
        )}

        {error && (
          <p role="alert" className="text-sm mb-4" style={{ color: "var(--color-error)" }}>
            {error}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            type={sent ? "submit" : "button"}
            onClick={sent ? undefined : sendCode}
            disabled={busy || (sent && code.length !== 6)}
            className="flex-1 py-2.5 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: "var(--color-primary)", color: "var(--color-text-inverse)" }}
          >
            {busy ? "Please wait..." : sent ? "Verify" : "Email me a code"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg font-medium border"
            style={{ borderColor: "var(--color-border-light)", color: "var(--color-text-secondary)" }}
          >
            Not now
          </button>
        </div>

        {sent && (
          <button
            type="button"
            onClick={sendCode}
            disabled={busy}
            className="mt-4 text-sm"
            style={{ color: "var(--color-primary)" }}
          >
            Send a new code
          </button>
        )}
      </form>
    </div>
  );
}
