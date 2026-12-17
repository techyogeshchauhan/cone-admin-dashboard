import { useEffect, useState } from "react";
import { BrandingEditor } from "../components/Branding";
import { request } from "../lib/firebase";
import { Loading, Message, Notice } from "../ui/Feedback";

export default function SettingsPage() {
  return (
    <div className="stack">
      <BrandingEditor />
      <ApplicationControls />
    </div>
  );
}

function ApplicationControls() {
  const [data, setData] = useState<Record<string, unknown> | null>(null),
    [error, setError] = useState(""),
    [note, setNote] = useState("");
  useEffect(() => {
    request("/settings")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Application controls</h2>
          <p>Global settings available to the Super Admin.</p>
        </div>
      </div>
      <Message error={error} />
      <Notice>{note}</Notice>
      {data ? (
        <>
          <form
            className="settings-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              setNote("");
              const form = new FormData(e.currentTarget);
              try {
                await request("/settings", {
                  method: "PUT",
                  body: JSON.stringify({
                    maintenanceMode: form.has("maintenanceMode"),
                    registrationOpen: form.has("registrationOpen"),
                  }),
                });
                setNote("Settings saved.");
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <label className="switch-row">
              <input
                type="checkbox"
                name="maintenanceMode"
                defaultChecked={Boolean(data.maintenanceMode)}
              />
              <span>
                <strong>Maintenance mode</strong>
                <small>Applies to this dashboard.</small>
              </span>
            </label>
            <label className="switch-row">
              <input
                type="checkbox"
                name="registrationOpen"
                defaultChecked={Boolean(data.registrationOpen)}
              />
              <span>
                <strong>Registration open</strong>
                <small>
                  Metadata for future public and mobile integration.
                </small>
              </span>
            </label>
            <div className="form-actions">
              <button className="primary">Save settings</button>
            </div>
          </form>
          <p className="inline-note">
            URLs, storage directories, and Firebase configuration are managed
            through the deployment environment. Configure mail in Email / SMTP.
          </p>
          <dl className="definition-grid">
            <div>
              <dt>SMTP</dt>
              <dd>{describe(data.smtp)}</dd>
            </div>
            <div>
              <dt>MFA required</dt>
              <dd>{data.mfaRequired ? "Yes" : "No"}</dd>
            </div>
          </dl>
        </>
      ) : (
        !error && <Loading />
      )}
    </section>
  );
}

function describe(value: unknown) {
  if (value == null) return "Not configured";
  if (typeof value === "object")
    return Object.entries(value as Record<string, unknown>)
      .map(([key, entry]) => `${key}: ${String(entry)}`)
      .join(" · ");
  return String(value);
}
