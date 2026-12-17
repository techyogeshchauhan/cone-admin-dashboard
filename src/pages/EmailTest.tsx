import { useState } from "react";
import { Send } from "lucide-react";
import { request } from "../lib/firebase";
import { Message, Notice } from "../ui/Feedback";

// A connection test through the server's SMTP settings.
export default function EmailTest() {
  const [error, setError] = useState(""),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Send a test email</h2>
          <p>Send a connection test using the server's SMTP settings.</p>
        </div>
      </div>
      <Message error={error} />
      <Notice>{note}</Notice>
      <form
        className="inline-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          setNote("");
          try {
            await request("/email/test", {
              method: "POST",
              body: JSON.stringify({
                email: new FormData(e.currentTarget).get("email"),
              }),
            });
            setNote("Test email sent successfully.");
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Test recipient
          <input
            type="email"
            name="email"
            required
            placeholder="you@organization.org"
          />
        </label>
        <button className="primary" disabled={busy}>
          <Send size={16} />
          {busy ? "Sending…" : "Send test email"}
        </button>
      </form>
      <p className="inline-note">
        SMTP credentials are configured on the server. Firebase continues to
        handle the mobile app's sign-in emails.
      </p>
    </section>
  );
}
