import { useEffect, useState } from "react";
import { ArrowUpRight, FlaskConical } from "lucide-react";
import { dashboardTestRoles } from "../../shared/dashboard-test-roles";
import type { AccessRole } from "../../shared/schema";
// Shown only while the Super Admin's Control Center switch is on (and the
// server allows development logins). Until the answer arrives, or if it
// cannot be read, nothing is rendered.
function useShownBySuperAdmin() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let active = true;
    fetch(`${import.meta.env.VITE_API_BASE_URL || "/api"}/public/dev-role-login`, {
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((value) => active && setVisible(value?.visible === true))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return visible;
}
export default function DevRoleLogins({
  busy,
  onLogin,
}: {
  busy: boolean;
  onLogin: (role: AccessRole) => Promise<void>;
}) {
  if (!useShownBySuperAdmin()) return null;
  return (
    <section className="dev-role-logins" aria-labelledby="dev-role-title">
      <div className="dev-role-heading">
        <FlaskConical size={17} />
        <span>DEVELOPMENT / TESTING ONLY</span>
      </div>
      <h2 id="dev-role-title">Choose a dashboard to test</h2>
      <p>Use an existing test account with one click.</p>
      <div className="dev-role-list">
        {/* Super Admin signs in through the normal email/password form. */}
        {dashboardTestRoles
          .filter(({ role }) => role !== "superadmin")
          .map(({ role, label, description }) => (
            <div className="dev-role-row" key={role}>
              <div>
                <strong>{label}</strong>
                <small>{description}</small>
              </div>
              <button
                type="button"
                className="secondary"
                aria-label={`Login as ${label}`}
                disabled={busy}
                onClick={() => void onLogin(role)}
              >
                Login
                <ArrowUpRight size={14} />
              </button>
            </div>
          ))}
      </div>
      <p className="dev-role-footnote">
        Temporary local shortcuts. Normal login is available above.
      </p>
    </section>
  );
}
