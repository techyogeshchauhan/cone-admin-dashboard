import {
  Activity,
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileSpreadsheet,
  FlaskConical,
  GraduationCap,
  Image,
  LayoutDashboard,
  Layers,
  Mail,
  ScrollText,
  Settings,
  ShieldCheck,
  Ticket,
  UserRound,
  Users,
  Utensils,
  WalletCards,
  Building2,
  Contact,
  QrCode,
  type LucideIcon,
} from "lucide-react";
import { type Actor } from "../../shared/schema";
import { canOpenWorkspace } from "../../shared/role-fields";

// Every dashboard page, in one place: its address, its name in the
// navigation, the permission that opens it and the group it is listed under.
export type PageDefinition = {
  key: string;
  path: string;
  label: string;
  icon: LucideIcon;
  permission: string;
  group: string;
  description: string;
};

export const pageGroups = [
  "Workspace",
  "People & access",
  "Conference planning",
  "Event operations",
  "System & settings",
] as const;

export const pages: PageDefinition[] = [
  {
    key: "overview",
    path: "/",
    label: "Overview",
    icon: LayoutDashboard,
    permission: "reports",
    group: "Workspace",
    description: "Your conference activity and the next steps that matter.",
  },
  {
    key: "profile",
    path: "/account",
    label: "My account",
    icon: UserRound,
    permission: "self",
    group: "Workspace",
    description: "Your personal conference information and programme.",
  },
  {
    key: "control",
    path: "/control",
    label: "Control Center",
    icon: ShieldCheck,
    permission: "control",
    group: "Workspace",
    description: "Manage access, configuration, and operations from one place.",
  },
  {
    key: "participants",
    path: "/participants",
    label: "Participants",
    icon: Users,
    permission: "participants",
    group: "People & access",
    description: "Find participants and keep registration details up to date.",
  },
  {
    key: "departmentRecords",
    path: "/department-records",
    label: "Department records",
    icon: Building2,
    permission: "participants",
    group: "People & access",
    description:
      "Browse Excel author records by department and download department-wise records.",
  },
  {
    key: "users",
    path: "/users",
    label: "Users & access",
    icon: Contact,
    permission: "users",
    group: "People & access",
    description: "Manage workspace accounts, roles, and access.",
  },
  // No role grants this, so only Super Admin sees it.
  {
    key: "testAccounts",
    path: "/test-accounts",
    label: "Test accounts",
    icon: FlaskConical,
    permission: "testAccounts",
    group: "People & access",
    description:
      "Accounts that sign in to the mobile app without an email code.",
  },
  {
    key: "sessions",
    path: "/programme",
    label: "Programme",
    icon: CalendarDays,
    permission: "sessions",
    group: "Conference planning",
    description: "Organize your sessions, timings, and presentation venues.",
  },
  {
    key: "submissions",
    path: "/papers",
    label: "Papers & authors",
    icon: BookOpen,
    permission: "submissions",
    group: "Conference planning",
    description: "Manage submissions, abstracts, and author information.",
  },
  {
    key: "disciplines",
    path: "/disciplines",
    label: "Disciplines",
    icon: Layers,
    permission: "disciplines",
    group: "Conference planning",
    description: "Keep conference disciplines and categories organized.",
  },
  {
    key: "venues",
    path: "/venues",
    label: "Venues",
    icon: Building2,
    permission: "venues",
    group: "Conference planning",
    description: "Plan the spaces that bring your programme together.",
  },
  {
    key: "staff",
    path: "/staff",
    label: "Staff & VIP hosts",
    icon: ClipboardList,
    permission: "staff",
    group: "Conference planning",
    description: "Coordinate responsibilities and VIP liaison assignments.",
  },
  {
    key: "conference",
    path: "/conference",
    label: "Conference",
    icon: GraduationCap,
    permission: "conference",
    group: "Conference planning",
    description: "Keep your official conference information accurate.",
  },
  {
    key: "meals",
    path: "/meals",
    label: "Meals & coupons",
    icon: Utensils,
    permission: "meals",
    group: "Event operations",
    description: "Configure meal windows and issue participant coupons.",
  },
  {
    key: "redemptions",
    path: "/meal-desk",
    label: "Meal desk",
    icon: QrCode,
    permission: "redemptions",
    group: "Event operations",
    description: "Validate a coupon and mark a meal as served.",
  },
  {
    key: "passes",
    path: "/passes",
    label: "Passes & entry",
    icon: Ticket,
    permission: "passes",
    group: "Event operations",
    description: "Issue signed passes and check participant entry.",
  },
  {
    key: "fees",
    path: "/fees",
    label: "Fee records",
    icon: WalletCards,
    permission: "fees",
    group: "Event operations",
    description: "Track registration fees and administrative payment records.",
  },
  {
    key: "imports",
    path: "/imports",
    label: "Excel imports",
    icon: FileSpreadsheet,
    permission: "imports",
    group: "Event operations",
    description: "Bring your workbook data in with a clear review process.",
  },
  {
    key: "media",
    path: "/media",
    label: "Media library",
    icon: Image,
    permission: "media",
    group: "Event operations",
    description: "A private, organized home for conference images.",
  },
  {
    key: "email",
    path: "/email",
    label: "Email / SMTP",
    icon: Mail,
    permission: "email",
    group: "Event operations",
    description: "Manage templates, delivery, and conference communications.",
  },
  {
    key: "analysis",
    path: "/health",
    label: "Code & system health",
    icon: Activity,
    permission: "analysis",
    group: "System & settings",
    description: "Understand application health and the latest code checks.",
  },
  {
    key: "audit",
    path: "/audit",
    label: "Audit log",
    icon: ScrollText,
    permission: "audit",
    group: "System & settings",
    description: "Trace important actions and administrative changes.",
  },
  {
    key: "settings",
    path: "/settings",
    label: "Application settings",
    icon: Settings,
    permission: "settings",
    group: "System & settings",
    description: "Manage application-wide controls and maintenance.",
  },
];

export function pageByKey(key: string) {
  return pages.find((page) => page.key === key);
}

export function pageForPath(pathname: string) {
  const path =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;
  return pages.find((page) => page.path === path);
}

// The page's address, with an optional query string such as "?role=speaker".
export function pathFor(key: string, search = "") {
  const path = pageByKey(key)?.path || "/";
  if (!search) return path;
  return `${path}${search.startsWith("?") ? search : `?${search}`}`;
}

export function allowedPages(actor: Actor) {
  return pages.filter((page) => canOpenWorkspace(actor, page.permission));
}

// The first page a role may open, which is where it lands after sign-in.
export function homePage(actor: Actor) {
  return allowedPages(actor)[0]?.key || "profile";
}

type RoleDesign = {
  label: string;
  description: string;
  accent: string;
  priorities: string[];
};

// Each dashboard role's name, its marker colour and the pages it reaches
// for first. The colour marks the role; the interface itself stays neutral.
const designs: Record<string, RoleDesign> = {
  superadmin: {
    label: "Super Admin",
    description:
      "Keep your people, access policies, and conference operations working together.",
    accent: "#0f766e",
    priorities: ["control", "users", "analysis"],
  },
  conference_admin: {
    label: "Conference Admin",
    description:
      "A clear view of registrations, programme planning, and the teams bringing it all together.",
    accent: "#2563eb",
    priorities: ["participants", "sessions", "staff"],
  },
  organizer: {
    label: "Organizer",
    description:
      "Coordinate your participants, programme, and day-to-day conference operations.",
    accent: "#059669",
    priorities: ["participants", "sessions", "meals"],
  },
  registration_manager: {
    label: "Registration Manager",
    description:
      "Bring participant records, workbook imports, and fee information into one organized workflow.",
    accent: "#0284c7",
    priorities: ["participants", "imports", "fees"],
  },
  programme_manager: {
    label: "Programme Manager",
    description:
      "Plan sessions, organize papers, and keep the right presentation in the right venue.",
    accent: "#7c3aed",
    priorities: ["sessions", "submissions", "venues"],
  },
  meal_desk: {
    label: "Meal Desk",
    description:
      "Check a participant’s coupon, confirm eligibility, and record each meal once.",
    accent: "#c2410c",
    priorities: ["redemptions"],
  },
  participant: {
    label: "Participant",
    description:
      "Find your registration details and stay connected with your conference programme.",
    accent: "#4f46e5",
    priorities: ["profile"],
  },
};

export function roleDesign(role: string): RoleDesign {
  return (
    designs[role] || {
      label: role.replaceAll("_", " "),
      description:
        "The tools and information available for your conference responsibilities.",
      accent: "#475467",
      priorities: [],
    }
  );
}

export type WorkspaceLink = { key: string; label: string; permission: string };

// Up to three pages a role is most likely to want next, its own priorities
// first, then the rest of what it may open. The overview itself is left out.
export function permittedShortcuts(actor: Actor, links: WorkspaceLink[]) {
  const design = roleDesign(actor.role);
  const allowed = links.filter((link) =>
    canOpenWorkspace(actor, link.permission),
  );
  const ranked = [...design.priorities, ...allowed.map((link) => link.key)];
  return [...new Set(ranked)]
    .map((key) => allowed.find((link) => link.key === key))
    .filter((link): link is WorkspaceLink => !!link && link.key !== "overview")
    .slice(0, 3);
}
