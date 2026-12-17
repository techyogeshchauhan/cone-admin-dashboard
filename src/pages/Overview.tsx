import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  IndianRupee,
  Users,
  Utensils,
} from "lucide-react";
import { request } from "../lib/firebase";
import { Link, useNavigation } from "../lib/router";
import { can, type Actor } from "../../shared/schema";
import { canOpenWorkspace } from "../../shared/role-fields";
import {
  pageByKey,
  pages,
  permittedShortcuts,
  roleDesign,
} from "../app/routes";
import DataTable from "../ui/DataTable";
import { Empty, Loading, Message } from "../ui/Feedback";
import StatCard, { type StatTone } from "../ui/StatCard";
import {
  formatDateTime,
  formatRelative,
  greeting,
  roleName,
} from "../ui/format";
import { searchFromFilter, type ParticipantFilter } from "./Records";
import { type Row } from "./record-fields";

// Where an audit entry's resource lives in the dashboard.
const destinations: Record<string, string> = {
  user: "users",
  participants: "participants",
  sessions: "sessions",
  submissions: "submissions",
  import: "imports",
  imports: "imports",
  email: "email",
  smtp: "email",
  role: "control",
  runtime: "control",
  conference: "conference",
  media: "media",
  coupons: "meals",
  fees: "fees",
  passes: "passes",
  redemptions: "redemptions",
};

export default function Overview({ actor }: { actor: Actor }) {
  const { navigate } = useNavigation();
  const [data, setData] = useState<Record<string, unknown> | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    request("/overview")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  const openParticipants = (filter: ParticipantFilter) =>
    navigate("participants", searchFromFilter(filter));
  const design = roleDesign(actor.role);
  const shortcuts = permittedShortcuts(actor, pages);
  const firstName = actor.fullName.split(" ")[0] || actor.fullName;
  const intro = (
    <section className="overview-intro">
      <div>
        <h2>
          {greeting()}, {firstName}
        </h2>
        <p>{design.description}</p>
      </div>
      {shortcuts.length > 0 && (
        <div className="overview-shortcuts">
          {shortcuts.map((link, index) => {
            const Icon = pageByKey(link.key)?.icon;
            return (
              <Link
                key={link.key}
                to={link.key}
                className={index === 0 ? "button primary" : "button secondary"}
              >
                {Icon && <Icon size={16} aria-hidden="true" />}
                {link.label}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
  if (error)
    return (
      <div className="stack">
        {intro}
        <Message error={error} />
      </div>
    );
  if (!data)
    return (
      <div className="stack">
        {intro}
        <Loading />
      </div>
    );
  const metrics: {
    label: string;
    value: unknown;
    icon: typeof Users;
    tone: StatTone;
    note: string;
    target: string;
    filter?: ParticipantFilter;
  }[] = [
    {
      label: "Total registrations",
      value: data.registrations,
      icon: Users,
      tone: "accent" as const,
      note: "Excludes demo records",
      target: "participants",
      filter: {},
    },
    {
      label: "Confirmed participants",
      value: data.confirmed,
      icon: CheckCircle2,
      tone: "success" as const,
      note: "Ready for the conference",
      target: "participants",
      filter: { status: "confirmed" },
    },
    {
      label: "Presenters",
      value: data.presenters,
      icon: GraduationCap,
      tone: "violet" as const,
      note: "Scientific contributions",
      target: "participants",
      filter: { role: "presenter" },
    },
    {
      label: "Meals served",
      value: data.mealsServed,
      icon: Utensils,
      tone: "warning" as const,
      note: "Recorded redemptions",
      target: can(actor, "redemptions", "read") ? "redemptions" : "meals",
    },
    {
      label: "Fee records",
      value: data.feeRecords,
      icon: BookOpen,
      tone: "info" as const,
      note: "Managed payment records",
      target: "fees",
    },
    {
      label: "Recorded received (INR)",
      value: data.feesReceivedAmount,
      icon: IndianRupee,
      tone: "success" as const,
      note: "Received records only",
      target: "fees",
    },
  ].filter(
    (metric) => metric.value !== undefined && can(actor, metric.target, "read"),
  );
  const roles = (data.byRole || {}) as Record<string, number>;
  const roleEntries = Object.entries(roles).sort((a, b) => b[1] - a[1]);
  const total = roleEntries.reduce((sum, [, count]) => sum + count, 0);
  const max = Math.max(1, ...Object.values(roles));
  const canAudit = can(actor, "audit", "read");
  const showActivity = canAudit || canOpenWorkspace(actor, "imports");
  const activity = (data.recentActivity as Row[]) || [];
  const imports = (data.recentImports as Row[]) || [];
  return (
    <div className="stack">
      {intro}
      {metrics.length > 0 && (
        <div className="stat-grid">
          {metrics.map((m) => (
            <StatCard
              key={m.label}
              title={m.label}
              value={m.value}
              icon={m.icon}
              tone={m.tone}
              note={m.note}
              onOpen={() =>
                m.target === "participants"
                  ? openParticipants({ ...m.filter, excludeDemo: true })
                  : navigate(m.target)
              }
            />
          ))}
        </div>
      )}
      <div className="overview-grid">
        {can(actor, "participants", "read") && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Registrations by role</h2>
                <p>
                  {total.toLocaleString("en-IN")} people across{" "}
                  {roleEntries.length} conference{" "}
                  {roleEntries.length === 1 ? "role" : "roles"}
                </p>
              </div>
            </div>
            {roleEntries.length ? (
              <div className="bars">
                {roleEntries.map(([role, count]) => {
                  const name = roleName(
                    role === "organiser" ? "organizer" : role,
                  );
                  return (
                    <button
                      type="button"
                      className="bar-row"
                      key={role}
                      onClick={() =>
                        openParticipants({ role, excludeDemo: true })
                      }
                      aria-label={`View ${role === "organiser" ? "organizer" : role} participants`}
                    >
                      <span className="bar-label">{name}</span>
                      <span className="bar-track" aria-hidden="true">
                        <span style={{ width: `${(count / max) * 100}%` }} />
                      </span>
                      <strong>{count.toLocaleString("en-IN")}</strong>
                    </button>
                  );
                })}
              </div>
            ) : (
              <Empty
                title="No registrations yet"
                description="Imported and added participants will be counted here."
              />
            )}
          </section>
        )}
        {showActivity && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Recent activity</h2>
                <p>
                  {canAudit
                    ? "Latest recorded changes, newest first"
                    : "Latest participant imports, newest first"}
                </p>
              </div>
              <Link
                to={canAudit ? "audit" : "imports"}
                className="button ghost small"
              >
                View {canAudit ? "audit log" : "imports"}
                <ArrowUpRight size={14} />
              </Link>
            </div>
            {canAudit ? (
              activity.length ? (
                <ol className="activity-list">
                  {activity.map((item) => {
                    const action = String(item.action || "System update");
                    const destination = destinations[action.split(".")[0]];
                    const permitted =
                      destination && can(actor, destination, "read");
                    return (
                      <li key={item.id}>
                        <span className="activity-mark" aria-hidden="true" />
                        <div className="activity-detail">
                          <strong>{action.replace(/[._]/g, " ")}</strong>
                          <span>
                            {String(item.actorName || "System")} →{" "}
                            {String(item.target || "Application")}
                          </span>
                          <time
                            dateTime={String(item.createdAt || "")}
                            title={formatDateTime(item.createdAt)}
                          >
                            {formatRelative(item.createdAt)}
                          </time>
                        </div>
                        {permitted && (
                          <button
                            className="ghost small"
                            onClick={() =>
                              destination === "participants"
                                ? openParticipants({ excludeDemo: true })
                                : navigate(destination)
                            }
                          >
                            Open <ChevronRight size={14} />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <Empty
                  title="No activity yet"
                  description="Recorded administrative changes will appear here."
                />
              )
            ) : imports.length ? (
              <DataTable
                rows={imports}
                columns={["fileName", "status", "total", "createdAt"]}
              />
            ) : (
              <Empty
                title="No activity yet"
                description="Your workbook imports will appear here once you upload them."
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
