import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  X,
} from "lucide-react";
import { BrandLogo, useBranding } from "../components/Branding";
import { usePublicConference } from "../components/ConferenceShowcase";
import { Link } from "../lib/router";
import { type Actor } from "../../shared/schema";
import { PageHeader } from "../ui/PageHeader";
import {
  allowedPages,
  homePage,
  pageByKey,
  pageGroups,
  roleDesign,
} from "./routes";

const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);

export default function AppShell({
  actor,
  page,
  navigate,
  history,
  announcement,
  onSignOut,
  children,
}: {
  actor: Actor;
  page: string;
  navigate: (page: string) => void;
  history: { index: number; last: number };
  announcement: string;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const { branding } = useBranding();
  const conference = usePublicConference();
  const [mobile, setMobile] = useState(false);
  const [navSearch, setNavSearch] = useState("");
  const [compact, setCompact] = useState(
    () => window.matchMedia("(max-width:980px)").matches,
  );
  const sidebarRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const design = roleDesign(actor.role);
  const allowed = allowedPages(actor);
  const current = pageByKey(page);
  const home = homePage(actor);
  const query = navSearch.trim().toLowerCase();
  const groups = pageGroups
    .map((title) => ({
      title,
      items: allowed.filter(
        (n) => n.group === title && n.label.toLowerCase().includes(query),
      ),
    }))
    .filter((group) => group.items.length);
  const matches = groups.flatMap((group) => group.items);

  useEffect(() => {
    const media = window.matchMedia("(max-width:980px)");
    const update = () => {
      setCompact(media.matches);
      if (!media.matches) setMobile(false);
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  // Ctrl/⌘K finds a page from anywhere: it opens the navigation on small
  // screens and puts the cursor in "Find a feature".
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (compact) setMobile(true);
        requestAnimationFrame(() => searchRef.current?.focus());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compact]);

  // The open navigation drawer keeps focus inside it until it closes.
  useEffect(() => {
    if (!mobile) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const toggle = document.querySelector<HTMLButtonElement>(
      '[aria-label="Toggle navigation"]',
    );
    const focusable = () =>
      Array.from(
        sidebarRef.current?.querySelectorAll<HTMLElement>(
          "a[href],button:not([disabled]),input",
        ) || [],
      ).filter((el) => el.offsetParent !== null);
    if (!sidebarRef.current?.contains(document.activeElement))
      focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobile(false);
      if (event.key === "Tab") {
        const elements = focusable();
        const first = elements[0],
          last = elements.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      toggle?.focus();
    };
  }, [mobile]);

  function closeNavigation() {
    setMobile(false);
    setNavSearch("");
  }
  const conferenceName = conference
    ? [conference.edition, conference.shortName || conference.name]
        .filter(Boolean)
        .join(" ")
    : "";
  const initial = actor.fullName.trim().slice(0, 1).toUpperCase() || "?";

  return (
    <div
      className="shell"
      data-role={actor.role}
      style={{ "--role-accent": design.accent } as CSSProperties}
    >
      <a className="skip-link" href="#dashboard-content">
        Skip to content
      </a>
      {mobile && (
        <button
          className="navigation-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside
        id="dashboard-navigation"
        ref={sidebarRef}
        inert={compact && !mobile}
        className={mobile ? "sidebar open" : "sidebar"}
      >
        <Link to={home} className="brand" onNavigate={closeNavigation}>
          <BrandLogo />
          <span>
            {branding.applicationName}
            <small>Conference operations</small>
          </span>
        </Link>
        {conferenceName && (
          <div className="workspace-card" title={conference?.name}>
            <span className="workspace-mark" aria-hidden="true">
              {(conference?.shortName || conference?.name || "C").slice(0, 1)}
            </span>
            <span>
              <strong>{conferenceName}</strong>
              <small>Conference workspace</small>
            </span>
          </div>
        )}
        <div className="nav-search">
          <Search size={15} aria-hidden="true" />
          <input
            ref={searchRef}
            aria-label="Find a feature"
            placeholder="Find a feature…"
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query && matches[0]) {
                e.preventDefault();
                navigate(matches[0].key);
                closeNavigation();
                searchRef.current?.blur();
              }
              if (e.key === "Escape" && navSearch) {
                e.stopPropagation();
                setNavSearch("");
              }
            }}
          />
          {navSearch ? (
            <button
              className="icon-button"
              aria-label="Clear navigation search"
              onClick={() => setNavSearch("")}
            >
              <X size={14} />
            </button>
          ) : (
            <kbd aria-hidden="true">{isMac ? "⌘K" : "Ctrl K"}</kbd>
          )}
        </div>
        <nav aria-label="Main navigation">
          {groups.map((group) => (
            <div className="nav-group" key={group.title}>
              <p className="nav-caption">{group.title}</p>
              {group.items.map((n) => (
                <Link
                  key={n.key}
                  to={n.key}
                  className={page === n.key ? "nav-item active" : "nav-item"}
                  aria-current={page === n.key ? "page" : undefined}
                  onNavigate={closeNavigation}
                >
                  <n.icon size={17} aria-hidden="true" />
                  <span>{n.label}</span>
                </Link>
              ))}
            </div>
          ))}
          {!groups.length && (
            <p className="nav-empty">
              No matching features. Try a different name.
            </p>
          )}
        </nav>
        <div className="sidebar-footer">
          <div className="account">
            <span className="avatar" aria-hidden="true">
              {initial}
            </span>
            <span className="account-text">
              <strong>{actor.fullName}</strong>
              <small>{design.label}</small>
            </span>
            <button
              className="icon-button"
              onClick={onSignOut}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button
            className="icon-button mobile-toggle"
            onClick={() => setMobile(!mobile)}
            aria-label="Toggle navigation"
            aria-expanded={mobile}
            aria-controls="dashboard-navigation"
          >
            <Menu size={20} />
          </button>
          <div className="history-nav">
            <button
              className="icon-button"
              aria-label="Go back"
              title="Back"
              disabled={history.index <= 0}
              onClick={() => window.history.back()}
            >
              <ArrowLeft size={16} />
            </button>
            <button
              className="icon-button"
              aria-label="Go forward"
              title="Forward"
              disabled={history.index >= history.last}
              onClick={() => window.history.forward()}
            >
              <ArrowRight size={16} />
            </button>
          </div>
          <span className="breadcrumb">
            <BrandLogo className="header-brand-logo" />
            <span className="header-app-name">{branding.applicationName}</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong>{current?.label || "My account"}</strong>
          </span>
          <div className="topbar-right">
            <button
              type="button"
              className="search-trigger"
              onClick={() => {
                if (compact) setMobile(true);
                requestAnimationFrame(() => searchRef.current?.focus());
              }}
            >
              <Search size={15} aria-hidden="true" />
              <span>Search pages</span>
              <kbd aria-hidden="true">{isMac ? "⌘K" : "Ctrl K"}</kbd>
            </button>
            <span className="role-pill">
              <span className="role-dot" aria-hidden="true" />
              {design.label}
            </span>
            <span className="top-avatar" aria-hidden="true">
              {initial}
            </span>
          </div>
        </header>
        <main id="dashboard-content" className="content" tabIndex={-1}>
          <PageHeader
            title={current?.label || "My account"}
            description={
              current?.description ||
              "Your conference workspace, organized around your responsibilities."
            }
          >
            {announcement && (
              <div className="workspace-announcement" role="status">
                {announcement}
              </div>
            )}
            <div className="module-area">{children}</div>
          </PageHeader>
        </main>
      </div>
    </div>
  );
}
