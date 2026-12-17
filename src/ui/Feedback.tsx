import { type ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";

export function Message({ error }: { error: string }) {
  return error ? (
    <div className="message" role="alert">
      <AlertCircle size={16} aria-hidden="true" />
      <span>{error}</span>
    </div>
  ) : null;
}

export function Notice({ children }: { children: ReactNode }) {
  return children ? (
    <p className="success" role="status">
      <CheckCircle2 size={16} aria-hidden="true" />
      <span>{children}</span>
    </p>
  ) : null;
}

export function Loading({ text = "Loading conference data…" }) {
  return (
    <div className="loading">
      <LoaderCircle className="spin" size={18} aria-hidden="true" /> {text}
    </div>
  );
}

export function Empty({
  title = "No records yet",
  description = "Add your first record to get started.",
  icon: Icon = Inbox,
  action,
}: {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-icon" aria-hidden="true">
        <Icon size={20} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
