import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, request } from "../lib/firebase";
import { NavigationContext, type Navigation } from "../lib/router";
import AppSplash from "../components/AppSplash";
import LeaveDialog from "../components/LeaveDialog";
import { canOpenWorkspace } from "../../shared/role-fields";
import { type Actor, type Module } from "../../shared/schema";
import { Empty, Loading } from "../ui/Feedback";
import { fields } from "../pages/record-fields";
import SignIn from "../pages/SignIn";
import Overview from "../pages/Overview";
import Records from "../pages/Records";
import AppShell from "./AppShell";
import { homePage, pageByKey, pageForPath, pathFor } from "./routes";
import PassCenter from "../features/PassCenter";
import ConferenceEditor from "../features/ConferenceEditor";

const DepartmentRecords = lazy(() => import("../features/DepartmentRecords"));
const EmailCenter = lazy(() => import("../features/EmailCenter"));
const ImportCenter = lazy(() => import("../features/ImportCenter"));
const ParticipantWorkspace = lazy(
  () => import("../features/ParticipantWorkspace"),
);
const ControlCenter = lazy(() => import("../features/ControlCenter"));
const TestAccounts = lazy(() => import("../features/TestAccounts"));
const Media = lazy(() => import("../pages/Media"));
const SettingsPage = lazy(() => import("../pages/Settings"));
const Analysis = lazy(() => import("../pages/Analysis"));
const MealDesk = lazy(() => import("../pages/MealDesk"));
const LogTable = lazy(() => import("../pages/LogTable"));
const EmailTest = lazy(() => import("../pages/EmailTest"));

type Route = { page: string; search: string };

// The page named by the address bar; "" for an address no page has.
function readLocation(): Route {
  return {
    page: pageForPath(window.location.pathname)?.key || "",
    search: window.location.search,
  };
}

// Whether this tab's history already holds the sign-out guard.
const guardKey = "cone-leave-guard";
function readGuard() {
  try {
    return sessionStorage.getItem(guardKey) === "armed";
  } catch {
    return false;
  }
}
function writeGuard(armed: boolean) {
  try {
    if (armed) sessionStorage.setItem(guardKey, "armed");
    else sessionStorage.removeItem(guardKey);
  } catch {
    /* Without storage a reload may add one more guard entry. */
  }
}

export default function App() {
  const [actor, setActor] = useState<Actor | null>(null),
    [checking, setChecking] = useState(true),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0),
    [route, setRoute] = useState<Route>(readLocation);
  const page = route.page;
  // Each page change is a browser history entry with its own address, so
  // the toolbar arrows and the browser's Back/Forward move between pages.
  const [history, setHistory] = useState({ index: 0, last: 0 });
  function go(next: string, search = "") {
    if (next === route.page && search === route.search) return;
    const index = history.index + 1;
    window.history.pushState(
      { conePage: next, index },
      "",
      pathFor(next, search),
    );
    setHistory({ index, last: index });
    setRoute({ page: next, search });
  }
  function landOn(next: string, search = "") {
    const index = Number(window.history.state?.index) || 0;
    window.history.replaceState(
      { conePage: next, index },
      "",
      pathFor(next, search),
    );
    setHistory((h) => ({ index, last: Math.max(h.last, index) }));
    setRoute({ page: next, search });
  }
  // Leaving by the browser's Back signs out. On sign-in a guard entry is
  // placed behind the first dashboard page; going back onto it asks first.
  // The tab remembers the guard, so a reload does not stack another one.
  const [leaving, setLeaving] = useState(false),
    [signingOut, setSigningOut] = useState(false);
  const signedIn = useRef(false),
    currentRoute = useRef(route);
  currentRoute.current = route;
  function enterWorkspace(next: Route) {
    if (readGuard()) return landOn(next.page, next.search);
    window.history.replaceState({ coneGuard: true }, "");
    window.history.pushState(
      { conePage: next.page, index: 0 },
      "",
      pathFor(next.page, next.search),
    );
    writeGuard(true);
    setHistory({ index: 0, last: 0 });
    setRoute(next);
  }
  async function leave() {
    setSigningOut(true);
    writeGuard(false);
    try {
      if (auth) await signOut(auth);
    } finally {
      setSigningOut(false);
      setLeaving(false);
      // Past the guard to the page before the dashboard. Opened directly,
      // there is none, and the sign-in screen stays.
      window.history.go(-2);
    }
  }
  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const state = event.state as {
        conePage?: string;
        index?: number;
        coneGuard?: boolean;
      } | null;
      if (state?.coneGuard) {
        // Signed out already: Back simply continues past the guard.
        if (!signedIn.current) return void window.history.back();
        // Stay on the dashboard while the question is asked.
        const { page, search } = currentRoute.current;
        window.history.pushState(
          { conePage: page, index: 0 },
          "",
          pathFor(page, search),
        );
        setHistory({ index: 0, last: 0 });
        setLeaving(true);
        return;
      }
      const next = readLocation();
      if (!state?.conePage && !next.page) return;
      setRoute(next);
      setHistory((h) => ({ ...h, index: state?.index ?? 0 }));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [page]);
  const [workspace, setWorkspace] = useState({
    applicationName: "CONE",
    announcement: "",
  });
  // Keeps the signed-in account and workspace settings current: once a
  // minute, and on returning to the tab at most every 30 seconds. Changing
  // pages makes no request; access is checked against the loaded account.
  useEffect(() => {
    if (!actor) return;
    let active = true;
    let last = Date.now();
    const refresh = async (includeAccount: boolean) => {
      last = Date.now();
      try {
        const [me, settings] = await Promise.all([
          includeAccount ? request<Actor>("/me") : null,
          request<typeof workspace>("/workspace-settings"),
        ]);
        if (!active) return;
        if (me) setActor(me);
        if (settings.applicationName) setWorkspace(settings);
      } catch {
        /* A protected page still reports API errors through its existing UI. */
      }
    };
    // Sign-in has just loaded the account; only the settings are new here.
    void refresh(false);
    const timer = setInterval(() => void refresh(true), 60000);
    const focus = () => {
      if (Date.now() - last >= 30000) void refresh(true);
    };
    window.addEventListener("focus", focus);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", focus);
    };
  }, [actor?.uid]);
  // A page the account may not open, or an address no page has, goes to the
  // account's home page instead.
  useEffect(() => {
    if (!actor) return;
    const entry = pageByKey(page);
    if (!entry || !canOpenWorkspace(actor, entry.permission))
      landOn(homePage(actor));
  }, [actor, page]);
  const landedUid = useRef<string | null>(null);
  useEffect(() => {
    if (!auth) {
      setChecking(false);
      return;
    }
    // Results from a superseded listener (the retry after sign-in, or a
    // development re-run) are ignored, and only a newly signed-in user is sent
    // to a page, so a page opened meanwhile is never replaced.
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!(user && user.uid === landedUid.current)) setChecking(true);
      setError("");
      try {
        if (user) {
          const me = await request<Actor>("/me");
          if (!active) return;
          setActor(me);
          signedIn.current = true;
          if (landedUid.current !== user.uid) {
            landedUid.current = user.uid;
            // The address that was opened, if this account may see it;
            // otherwise the account's home page.
            const opened = readLocation();
            const entry = pageByKey(opened.page);
            enterWorkspace(
              entry && canOpenWorkspace(me, entry.permission)
                ? opened
                : { page: homePage(me), search: "" },
            );
          }
        } else {
          landedUid.current = null;
          signedIn.current = false;
          writeGuard(false);
          setActor(null);
        }
      } catch (e) {
        if (!active) return;
        landedUid.current = null;
        setActor(null);
        setError((e as Error).message);
      } finally {
        if (active) setChecking(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [revision]);
  if (checking) return <AppSplash />;
  if (!actor)
    return <SignIn error={error} retry={() => setRevision((r) => r + 1)} />;
  const navigation: Navigation = {
    page,
    search: route.search,
    navigate: go,
    replaceSearch: (search) => landOn(page, search),
  };
  const current = pageByKey(page);
  const permitted = current && canOpenWorkspace(actor, current.permission);
  return (
    <NavigationContext.Provider value={navigation}>
      <AppShell
        actor={actor}
        page={page}
        navigate={go}
        history={history}
        announcement={workspace.announcement}
        onSignOut={() => void (auth && signOut(auth))}
      >
        <div key={page}>
          <Suspense fallback={<Loading />}>
            {!permitted ? (
              <Empty
                title="No accessible sections"
                description="Your administrator can assign access to the sections needed for your role."
              />
            ) : page === "control" ? (
              <ControlCenter navigate={go} />
            ) : page === "overview" ? (
              <Overview actor={actor} />
            ) : page === "departmentRecords" ? (
              <DepartmentRecords actor={actor} />
            ) : page in fields ? (
              <Records module={page as Module} actor={actor} />
            ) : page === "testAccounts" ? (
              <TestAccounts />
            ) : page === "imports" ? (
              <ImportCenter />
            ) : page === "media" ? (
              <Media />
            ) : page === "email" ? (
              <EmailCenter isSuperAdmin={actor.role === "superadmin"}>
                <EmailTest />
              </EmailCenter>
            ) : page === "conference" ? (
              <ConferenceEditor />
            ) : page === "passes" ? (
              <PassCenter />
            ) : page === "settings" ? (
              <SettingsPage />
            ) : page === "analysis" ? (
              <Analysis />
            ) : page === "redemptions" ? (
              <MealDesk />
            ) : page === "audit" ? (
              <LogTable endpoint="audit" />
            ) : (
              <ParticipantWorkspace actor={actor} />
            )}
          </Suspense>
        </div>
      </AppShell>
      {leaving && (
        <LeaveDialog
          busy={signingOut}
          onStay={() => setLeaving(false)}
          onLeave={() => void leave()}
        />
      )}
    </NavigationContext.Provider>
  );
}
