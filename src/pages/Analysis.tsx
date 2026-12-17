import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import { request } from "../lib/firebase";
import { Loading, Message } from "../ui/Feedback";
import { humanize, label } from "../ui/format";
import LogTable from "./LogTable";

export default function Analysis() {
  const [health, setHealth] = useState<Record<string, unknown> | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    request("/system-health")
      .then(setHealth)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <div className="stack">
      <Message error={error} />
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>System health</h2>
            <p>Live checks from your administrative API.</p>
          </div>
        </div>
        {health ? (
          <div className="health-grid">
            {Object.entries(health).map(([key, value]) => (
              <div className="health-item" key={key}>
                <span className="health-label">
                  <Activity size={15} aria-hidden="true" />
                  {humanize(key)}
                </span>
                <span className="health-value">{label(value)}</span>
              </div>
            ))}
          </div>
        ) : (
          !error && <Loading />
        )}
      </section>
      <LogTable endpoint="analysis" />
      <p className="inline-note">
        Analysis reports are written by trusted CI or operations tooling.
        Missing reports do not imply passing checks. The dashboard does not
        execute shell commands.
      </p>
    </div>
  );
}
