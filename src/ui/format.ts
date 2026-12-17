// A value as plain text for a table cell or a detail list.
export function label(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value).replaceAll("_", " ");
}

// A conference or dashboard role id as people write it. The rest reads
// right once underscores become spaces and CSS capitalises the words.
const roleNames: Record<string, string> = {
  vip: "VIP",
  superadmin: "Super Admin",
};
export function roleName(value: unknown): string {
  return roleNames[String(value ?? "").toLowerCase()] || label(value);
}

// "registrationStatus" → "Registration status".
export function humanize(key: string): string {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const ist = "Asia/Kolkata";

// "17 Dec, 10:30 IST", or "Time unavailable" for a missing or bad date.
export function formatDateTime(value: unknown): string {
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "Time unavailable";
  return `${date.toLocaleString("en-IN", {
    timeZone: ist,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })} IST`;
}

// "just now", "5 min ago", "3 h ago", "2 days ago", then the date.
export function formatRelative(value: unknown, now = Date.now()): string {
  const date = new Date(String(value));
  const time = date.getTime();
  if (Number.isNaN(time)) return "Time unavailable";
  const seconds = Math.round((now - time) / 1000);
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString("en-IN", {
    timeZone: ist,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function greeting(now = new Date()): string {
  const hour = Number(
    now.toLocaleString("en-IN", {
      timeZone: ist,
      hour: "numeric",
      hour12: false,
    }),
  );
  return hour < 12
    ? "Good morning"
    : hour < 17
      ? "Good afternoon"
      : "Good evening";
}
