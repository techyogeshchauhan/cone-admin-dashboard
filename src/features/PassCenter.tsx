import { useState, type FormEvent } from "react";
import { CheckCircle2, ScanLine, Ticket, XCircle } from "lucide-react";
import { request } from "../lib/firebase";
import { Message, Notice } from "../ui/Feedback";

export default function PassCenter() {
  const [error, setError] = useState(""),
    [note, setNote] = useState(""),
    [token, setToken] = useState(""),
    [busy, setBusy] = useState(false),
    [checking, setChecking] = useState(false),
    [entry, setEntry] = useState<
      | { ok: true; fullName: string; registrationId: string }
      | { ok: false; error: string }
      | null
    >(null);
  async function issue(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNote("");
    try {
      const form = new FormData(e.currentTarget);
      const action = form.get("action") === "revoke" ? "revoke" : "issue";
      const result = await request<{ token?: string }>(`/passes/${action}`, {
        method: "POST",
        body: JSON.stringify({ email: form.get("email") }),
      });
      setToken(result.token || "");
      setNote(
        action === "revoke"
          ? "Pass revoked. Entry checks will reject this pass."
          : "A signed pass has been issued. The participant must refresh their profile in the mobile app.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function verify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setChecking(true);
    setEntry(null);
    try {
      const result = await request<{
        fullName: string;
        registrationId: string;
      }>("/passes/verify", {
        method: "POST",
        body: JSON.stringify({ token: new FormData(form).get("token") }),
      });
      setEntry({ ok: true, ...result });
      form.reset();
    } catch (e) {
      setEntry({ ok: false, error: (e as Error).message });
    } finally {
      setChecking(false);
    }
  }
  return (
    <div className="pass-grid">
      <section className="panel desk-panel">
        <div className="desk-heading">
          <span className="feature-icon" aria-hidden="true">
            <ScanLine size={20} />
          </span>
          <div>
            <h2>Entry verification</h2>
            <p className="subtitle">
              Paste the content scanned from the participant's pass QR code.
            </p>
          </div>
        </div>
        <form onSubmit={verify}>
          <label>
            QR token
            <textarea
              name="token"
              className="code"
              required
              rows={5}
              autoFocus
            />
          </label>
          <button className="primary large" disabled={checking}>
            {checking ? "Checking…" : "Verify entry pass"}
          </button>
        </form>
        {entry && (
          <div
            className={`desk-result ${entry.ok ? "is-ok" : "is-error"}`}
            role={entry.ok ? "status" : "alert"}
          >
            {entry.ok ? <CheckCircle2 size={28} /> : <XCircle size={28} />}
            <div>
              <strong>{entry.ok ? "Valid entry pass" : "Entry refused"}</strong>
              <span>
                {entry.ok
                  ? `Valid entry pass: ${entry.fullName} · ${entry.registrationId}`
                  : entry.error}
              </span>
            </div>
          </div>
        )}
      </section>
      <section className="panel">
        <div className="desk-heading">
          <span className="feature-icon" aria-hidden="true">
            <Ticket size={20} />
          </span>
          <div>
            <h2>Issue or revoke a pass</h2>
            <p className="subtitle">
              Issue a signed entry pass to a confirmed participant, or revoke
              it. Reissuing automatically revokes the previous managed pass.
            </p>
          </div>
        </div>
        <Message error={error} />
        <Notice>{note}</Notice>
        <form onSubmit={issue}>
          <label>
            Participant email
            <input type="email" name="email" required />
          </label>
          <label>
            Action
            <select name="action">
              <option value="issue">Issue / reissue a signed pass</option>
              <option value="revoke">Revoke the current pass</option>
            </select>
          </label>
          <div className="form-actions">
            <button className="primary" disabled={busy}>
              Apply pass action
            </button>
          </div>
        </form>
        {token && (
          <label className="token-output">
            New signed pass token
            <textarea className="code" readOnly value={token} rows={5} />
          </label>
        )}
        <p className="inline-note">
          Requires the server's PASS_SIGNING_SECRET. Legacy plain-ID passes do
          not pass the signed entry check.
        </p>
      </section>
    </div>
  );
}
