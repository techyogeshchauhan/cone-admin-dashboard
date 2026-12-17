import { useRef, useState } from "react";
import { CheckCircle2, QrCode, Ticket, XCircle } from "lucide-react";
import { request } from "../lib/firebase";
import { Message, Notice } from "../ui/Feedback";
import LogTable from "./LogTable";

// The meal desk: one large field for the coupon ID (typed or scanned from
// the participant's QR code), and a clear served / not served result.
export default function MealDesk() {
  const [result, setResult] = useState<
    | { ok: true; coupon: string }
    | { ok: false; coupon: string; error: string }
    | null
  >(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <section className="panel desk-panel">
        <div className="desk-heading">
          <span className="feature-icon" aria-hidden="true">
            <QrCode size={22} />
          </span>
          <div>
            <h2>Meal desk</h2>
            <p className="subtitle">
              Enter the coupon ID from the participant's QR code.
            </p>
          </div>
        </div>
        <form
          className="desk-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const couponId = String(new FormData(form).get("couponId") || "");
            setBusy(true);
            setResult(null);
            try {
              await request("/coupons/redeem", {
                method: "POST",
                body: JSON.stringify({ couponId }),
              });
              setResult({ ok: true, coupon: couponId });
              form.reset();
            } catch (e) {
              setResult({
                ok: false,
                coupon: couponId,
                error: (e as Error).message,
              });
            } finally {
              setBusy(false);
              input.current?.focus();
            }
          }}
        >
          <label>
            Coupon ID
            <input
              ref={input}
              name="couponId"
              className="desk-input"
              autoComplete="off"
              autoFocus
              required
            />
          </label>
          <button className="primary large" disabled={busy}>
            <Ticket size={18} />
            {busy ? "Checking…" : "Mark as served"}
          </button>
        </form>
        {result && (
          <div
            className={`desk-result ${result.ok ? "is-ok" : "is-error"}`}
            role={result.ok ? "status" : "alert"}
          >
            {result.ok ? <CheckCircle2 size={28} /> : <XCircle size={28} />}
            <div>
              <strong>{result.ok ? "Meal served" : "Not served"}</strong>
              <span>
                {result.ok
                  ? "Meal served. This coupon is now used."
                  : result.error}
              </span>
              <small className="code">{result.coupon}</small>
            </div>
          </div>
        )}
      </section>
      <LogTable endpoint="redemptions" />
    </>
  );
}

export function CouponTools() {
  const [error, setError] = useState(""),
    [note, setNote] = useState("");
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Issue meal coupons</h2>
          <p>
            Issue configured meal slots to a confirmed participant.
            Already-issued slots are preserved.
          </p>
        </div>
      </div>
      <Message error={error} />
      <Notice>{note}</Notice>
      <form
        className="inline-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setNote("");
          try {
            const result = await request<{ issued: number }>("/coupons/issue", {
              method: "POST",
              body: JSON.stringify({
                email: new FormData(e.currentTarget).get("email"),
              }),
            });
            setNote(`${result.issued} new coupons issued.`);
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <input
          type="email"
          name="email"
          placeholder="Participant email"
          aria-label="Participant email"
          required
        />
        <button className="primary">Issue coupons</button>
      </form>
    </section>
  );
}
