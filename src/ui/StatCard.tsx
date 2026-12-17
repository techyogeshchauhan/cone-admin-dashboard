import { type LucideIcon } from "lucide-react";
import { label } from "./format";

export type StatTone = "accent" | "success" | "info" | "warning" | "violet";

export default function StatCard({
  title,
  value,
  note,
  icon: Icon,
  tone = "accent",
  onOpen,
}: {
  title: string;
  value: unknown;
  note?: string;
  icon: LucideIcon;
  tone?: StatTone;
  onOpen?: () => void;
}) {
  const number =
    typeof value === "number" ? value.toLocaleString("en-IN") : label(value);
  const body = (
    <>
      <span className="stat-top">
        <span className={`stat-icon tone-${tone}`} aria-hidden="true">
          <Icon size={16} />
        </span>
        <span className="stat-title">{title}</span>
      </span>
      <strong className="stat-value">{number}</strong>
      {note && <small className="stat-note">{note}</small>}
    </>
  );
  return onOpen ? (
    <button
      type="button"
      className="stat-card"
      onClick={onOpen}
      aria-label={`View ${title.toLowerCase()}`}
    >
      {body}
    </button>
  ) : (
    <div className="stat-card">{body}</div>
  );
}
