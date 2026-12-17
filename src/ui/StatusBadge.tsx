import { roleName } from "./format";

type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const tones: Record<string, Tone> = {
  confirmed: "success",
  active: "success",
  completed: "success",
  received: "success",
  sent: "success",
  delivered: "success",
  published: "success",
  issued: "success",
  valid: "success",
  pass: "success",
  passed: "success",
  ok: "success",
  pending: "warning",
  queued: "warning",
  draft: "warning",
  partial: "warning",
  retrying: "warning",
  processing: "info",
  running: "info",
  waived: "info",
  cancelled: "danger",
  canceled: "danger",
  suspended: "danger",
  disabled: "danger",
  failed: "danger",
  error: "danger",
  revoked: "danger",
  rejected: "danger",
  refunded: "neutral",
};

export function statusTone(value: unknown): Tone {
  return tones[String(value ?? "").toLowerCase()] || "neutral";
}

export default function StatusBadge({ value }: { value: unknown }) {
  return (
    <span className={`badge badge-${statusTone(value)}`}>
      {roleName(value)}
    </span>
  );
}
