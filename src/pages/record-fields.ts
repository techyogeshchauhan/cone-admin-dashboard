import { accessRoles, conferenceRoles, type Module } from "../../shared/schema";
import { humanize } from "../ui/format";

export type Row = Record<string, unknown> & { id: string };

export type Field = {
  key: string;
  label: string;
  type?: string;
  options?: readonly string[];
  required?: boolean;
  // The editor groups fields under these headings.
  section?: string;
};

const identityFields: Field[] = [
  { key: "fullName", label: "Full name", required: true, section: "Identity" },
  {
    key: "email",
    label: "Email address",
    type: "email",
    required: true,
    section: "Identity",
  },
  {
    key: "mobile",
    label: "Mobile number",
    type: "tel",
    required: true,
    section: "Identity",
  },
];

// The form for each kind of record, in the order it is shown.
export const fields: Record<Module, Field[]> = {
  venues: [
    { key: "name", label: "Venue name", required: true },
    { key: "location", label: "Location", required: true },
    { key: "capacity", label: "Capacity", type: "number", required: true },
  ],
  staff: [
    {
      key: "staffEmail",
      label: "Organizer / volunteer email",
      type: "email",
      required: true,
    },
    { key: "duty", label: "Duty", required: true },
    { key: "day", label: "Date", type: "date", required: true },
    { key: "start", label: "Start", type: "time", required: true },
    { key: "end", label: "End", type: "time", required: true },
    {
      key: "vipEmail",
      label: "VIP liaison for (optional email)",
      type: "email",
    },
  ],
  fees: [
    {
      key: "participantEmail",
      label: "Participant email",
      type: "email",
      required: true,
    },
    {
      key: "amount",
      label: "Amount (whole INR)",
      type: "number",
      required: true,
    },
    { key: "currency", label: "Currency", options: ["INR"] },
    {
      key: "status",
      label: "Fee status",
      options: ["pending", "received", "waived", "refunded"],
    },
    { key: "reference", label: "Payment / administrative reference" },
  ],
  participants: [
    ...identityFields,
    {
      key: "affiliation",
      label: "Affiliation",
      required: true,
      section: "Identity",
    },
    {
      key: "role",
      label: "Conference role",
      options: conferenceRoles,
      section: "Registration",
    },
    {
      key: "registrationStatus",
      label: "Registration status",
      options: ["pending", "confirmed", "cancelled", "suspended"],
      section: "Registration",
    },
    { key: "discipline", label: "Discipline", section: "Academic" },
    {
      key: "category",
      label: "Category",
      options: ["", "I", "II", "III", "IV"],
      section: "Academic",
    },
    {
      key: "presentationType",
      label: "Presentation type",
      options: ["", "O", "P"],
      section: "Academic",
    },
    {
      key: "registrationFee",
      label: "Registration fee (INR)",
      type: "number",
      section: "Fees",
    },
    {
      key: "accommodation",
      label: "Accommodation",
      options: ["No", "Yes"],
      section: "Logistics",
    },
    {
      key: "softCopy",
      label: "Soft copy",
      options: ["No", "Yes"],
      section: "Logistics",
    },
    {
      key: "earlierAwardee",
      label: "Earlier awardee",
      options: ["No", "Yes"],
      section: "Academic",
    },
    { key: "workingAs", label: "Working as", section: "Academic" },
    { key: "gender", label: "Gender (M/F)", section: "Identity" },
    {
      key: "dob",
      label: "Date of birth (as recorded)",
      section: "Identity",
    },
    { key: "district", label: "District", section: "Logistics" },
    { key: "rollNo", label: "Roll number", section: "Registration" },
    { key: "travelAssistance", label: "TA required", section: "Logistics" },
    {
      key: "remark",
      label: "Registration remarks",
      type: "textarea",
      section: "Registration",
    },
  ],
  users: [
    ...identityFields,
    {
      key: "accessRole",
      label: "Dashboard access",
      options: accessRoles,
      section: "Access",
    },
    {
      key: "conferenceId",
      label: "Conference",
      options: ["main"],
      section: "Access",
    },
    {
      key: "status",
      label: "Account status",
      options: ["active", "disabled"],
      section: "Access",
    },
  ],
  sessions: [
    { key: "title", label: "Session title", required: true },
    { key: "day", label: "Date", type: "date", required: true },
    { key: "start", label: "Start", type: "time", required: true },
    { key: "end", label: "End", type: "time", required: true },
    { key: "venue", label: "Venue", required: true },
    {
      key: "kind",
      label: "Kind",
      options: ["general", "session", "presentation", "personal"],
    },
  ],
  disciplines: [
    { key: "name", label: "Discipline name", required: true },
    { key: "code", label: "Code", required: true },
    { key: "oral", label: "Source oral total", type: "number" },
    { key: "poster", label: "Source poster total", type: "number" },
  ],
  submissions: [
    { key: "title", label: "Paper title", required: true },
    { key: "submissionId", label: "Submission ID", required: true },
    {
      key: "presenterEmail",
      label: "Presenter email",
      type: "email",
      required: true,
    },
    { key: "abstractText", label: "Abstract", type: "textarea" },
    {
      key: "authors",
      label: "Authors (one per line)",
      type: "textarea",
      required: true,
    },
    { key: "discipline", label: "Discipline", required: true },
    { key: "category", label: "Category", options: ["I", "II", "III", "IV"] },
    { key: "presentationType", label: "Presentation", options: ["O", "P"] },
  ],
  meals: [
    { key: "day", label: "Date", type: "date", required: true },
    { key: "meal", label: "Meal", options: ["breakfast", "lunch", "dinner"] },
    {
      key: "window",
      label: "Display window (e.g. 08:00–09:30)",
      required: true,
    },
    { key: "opensAt", label: "Opens at (ISO with timezone)", required: true },
    { key: "closesAt", label: "Closes at (ISO with timezone)", required: true },
  ],
};

// Editor sections, in the order they appear.
export const sectionOrder = [
  "Identity",
  "Registration",
  "Academic",
  "Logistics",
  "Fees",
  "Access",
];

// Table headings. Short where the form label is long; everything else
// falls back to the key in words ("registrationStatus" → "Registration status").
const columnLabels: Record<string, string> = {
  fullName: "Name",
  email: "Email",
  role: "Role",
  registrationStatus: "Status",
  presentationType: "Presentation",
  workingAs: "Working as",
  softCopy: "Soft copy",
  travelAssistance: "TA required",
  earlierAwardee: "Earlier awardee",
  registrationFee: "Fee (INR)",
  feesReceived: "Workbook payment / DD reference",
  accessRole: "Dashboard access",
  status: "Status",
  participantEmail: "Participant",
  amount: "Amount (INR)",
  reference: "Reference",
  staffEmail: "Staff email",
  vipEmail: "VIP liaison",
  submissionId: "Submission ID",
  presenterEmail: "Presenter",
  opensAt: "Opens at",
  closesAt: "Closes at",
  window: "Window",
  day: "Date",
  actorName: "Person",
  createdAt: "When",
  fileName: "Workbook",
  total: "Rows",
  couponId: "Coupon",
  buildId: "Build",
  generatedAt: "Generated",
};

export function columnLabel(key: string) {
  return columnLabels[key] || humanize(key);
}

// Columns that hold numbers are right-aligned; codes and IDs are set in the
// monospace face so similar characters stay distinguishable.
export const numericColumns = new Set([
  "amount",
  "capacity",
  "oral",
  "poster",
  "total",
  "registrationFee",
]);
export const codeColumns = new Set([
  "submissionId",
  "couponId",
  "buildId",
  "reference",
  "code",
  "rollNo",
  "registrationId",
]);
