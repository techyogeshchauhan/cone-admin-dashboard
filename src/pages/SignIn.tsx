import {
  lazy,
  Suspense,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  getMultiFactorResolver,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  RecaptchaVerifier,
  type MultiFactorResolver,
  type MultiFactorError,
  type AuthError,
} from "firebase/auth";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { auth, configured } from "../lib/firebase";
import { useBranding } from "../components/Branding";
import {
  ConferenceShowcase,
  ConferenceStrip,
  usePublicConference,
} from "../components/ConferenceShowcase";
import MfaEnrollment from "../features/MfaEnrollment";
import { type AccessRole } from "../../shared/schema";
import { Message, Notice } from "../ui/Feedback";

const DevRoleLogins =
  (import.meta.env.DEV ||
    import.meta.env.VITE_ALLOW_REMOTE_ROLE_LOGIN === "true") &&
  import.meta.env.VITE_ENABLE_DASHBOARD_ROLE_LOGIN === "true"
    ? lazy(() => import("../features/DevRoleLogins"))
    : null;

export default function SignIn({
  error: externalError,
  retry,
}: {
  error: string;
  retry: () => void;
}) {
  const { branding } = useBranding();
  const conference = usePublicConference();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState(""),
    [resetting, setResetting] = useState(false),
    [resolver, setResolver] = useState<MultiFactorResolver | null>(null),
    [verification, setVerification] = useState("");
  // Display only: whether the password is shown as text, and whether
  // Caps Lock was on at the last key pressed in the form. The note is not
  // cleared on blur: removing it then would move the buttons under a click.
  const [passwordShown, setPasswordShown] = useState(false),
    [capsLock, setCapsLock] = useState(false);
  function readCapsLock(e: KeyboardEvent<HTMLFormElement>) {
    setCapsLock(e.getModifierState("CapsLock"));
  }
  async function loginAsRole(role: AccessRole) {
    if (!auth || busy) return;
    setBusy(true);
    setError("");
    setNote("");
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL || "/api"}/dev/role-login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ role }),
        },
      );
      const credentials = (await response.json()) as {
        email: string;
        password: string;
        error?: string;
      };
      if (!response.ok)
        throw new Error(
          credentials.error ||
            "One-click login is unavailable. Check the development flags and restart the API.",
        );
      setResolver(null);
      setVerification("");
      await signInWithEmailAndPassword(
        auth,
        credentials.email,
        credentials.password,
      );
      retry();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!auth) return;
    setBusy(true);
    setError("");
    const values = new FormData(e.currentTarget);
    try {
      if (resolver) {
        const credential = PhoneAuthProvider.credential(
          verification,
          String(values.get("code")),
        );
        await resolver.resolveSignIn(
          PhoneMultiFactorGenerator.assertion(credential),
        );
        retry();
      } else {
        await signInWithEmailAndPassword(
          auth,
          String(values.get("email")),
          String(values.get("password")),
        );
        retry();
      }
    } catch (err) {
      if ((err as AuthError).code === "auth/multi-factor-auth-required") {
        try {
          const next = getMultiFactorResolver(auth, err as MultiFactorError);
          const verifier = new RecaptchaVerifier(auth, "recaptcha", {
            size: "invisible",
          });
          const id = await new PhoneAuthProvider(auth).verifyPhoneNumber(
            { multiFactorHint: next.hints[0], session: next.session },
            verifier,
          );
          setResolver(next);
          setVerification(id);
        } catch (mfaError) {
          setError((mfaError as Error).message);
        }
      } else setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function sendReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!auth) return;
    setBusy(true);
    setError("");
    setNote("");
    try {
      await sendPasswordResetEmail(
        auth,
        String(new FormData(e.currentTarget).get("resetEmail")),
      );
      setNote("If this account exists, a reset email will be sent.");
      setResetting(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const heading = resetting
    ? "Reset your password"
    : resolver
      ? "Check your phone"
      : "Welcome back.";
  const subtitle = resetting
    ? "Enter your account email and we'll send a reset link."
    : resolver
      ? "Enter the verification code sent to your phone."
      : "Sign in to manage your conference.";
  return (
    <div className="login-screen">
      <div className={`login-art${conference ? " with-conference" : ""}`}>
        <header className="login-brand">
          <img src="/cone-mark.webp" alt="" width={32} height={32} />
          <span>
            <strong>CONE</strong> : Conference Operations & Networking
            Environment
          </span>
        </header>
        {conference ? (
          <ConferenceShowcase conference={conference} />
        ) : (
          <div className="login-hero">
            <p className="eyebrow">Conference operations & networking</p>
            <h1>
              A thoughtful space
              <br />
              for every detail.
            </h1>
            <p>
              People. Programme. Possibilities. Bring your conference together
              with {branding.applicationName}.
            </p>
          </div>
        )}
      </div>
      <main className="login-panel">
        {/* Phones hide the conference panel, so this names the event or
            the product above the form. */}
        <div className="login-panel-top">
          {conference ? (
            <ConferenceStrip conference={conference} />
          ) : (
            <div className="login-mobile-brand">
              <img src="/cone-mark.webp" alt="" width={32} height={32} />
              <span>
                <strong>CONE</strong>
                Conference Operations & Networking Environment
              </span>
            </div>
          )}
        </div>
        <div className="login-panel-body">
          <div className="login-form">
            {resetting ? (
              <button
                type="button"
                className="link-button login-back"
                onClick={() => setResetting(false)}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                Back to sign in
              </button>
            ) : (
              <span className="tag">
                <ShieldCheck size={14} aria-hidden="true" /> Administrative
                workspace
              </span>
            )}
            <h1>{heading}</h1>
            <p className="subtitle">{subtitle}</p>
            {!configured && (
              <div className="setup-note">
                <strong>Connect your Firebase project</strong>
                <p>
                  Copy <code>docs/.env.example</code> to <code>.env</code>, add
                  your Firebase web configuration and server credentials, then
                  restart. See the dashboard README for setup.
                </p>
              </div>
            )}
            <Message error={error || externalError} />
            <Notice>{note}</Notice>
            {externalError.includes("second factor") && <MfaEnrollment />}
            {resetting ? (
              <form onSubmit={sendReset}>
                <label>
                  Account email
                  <input
                    type="email"
                    name="resetEmail"
                    placeholder="you@organization.org"
                    autoComplete="username"
                    autoFocus
                    required
                  />
                </label>
                <button className="primary wide" disabled={!configured || busy}>
                  {busy && <LoaderCircle className="spin" size={16} />}
                  Send reset link
                </button>
              </form>
            ) : (
              <>
                <form
                  onKeyDown={readCapsLock}
                  onKeyUp={readCapsLock}
                  onSubmit={(e) => {
                    // A shown password goes back to dots before it is sent,
                    // so password managers still recognise the field.
                    setPasswordShown(false);
                    void submit(e);
                  }}
                >
                  {resolver ? (
                    <label>
                      Verification code
                      <input
                        className="code-input"
                        name="code"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        autoFocus
                        required
                      />
                    </label>
                  ) : (
                    <>
                      <label>
                        Email address
                        <input
                          type="email"
                          name="email"
                          placeholder="you@organization.org"
                          autoComplete="username"
                          required
                        />
                      </label>
                      <div className="field">
                        <div className="label-row">
                          <label htmlFor="sign-in-password">Password</label>
                          <button
                            type="button"
                            className="link-button"
                            onClick={() => {
                              setError("");
                              setNote("");
                              setPasswordShown(false);
                              setCapsLock(false);
                              setResetting(true);
                            }}
                          >
                            Forgot your password?
                          </button>
                        </div>
                        <div className="password-input">
                          <input
                            id="sign-in-password"
                            type={passwordShown ? "text" : "password"}
                            name="password"
                            autoComplete="current-password"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            required
                            minLength={6}
                            aria-describedby={
                              capsLock ? "caps-lock-note" : undefined
                            }
                          />
                          <button
                            type="button"
                            className="password-toggle"
                            aria-label={
                              passwordShown ? "Hide password" : "Show password"
                            }
                            aria-controls="sign-in-password"
                            title={
                              passwordShown ? "Hide password" : "Show password"
                            }
                            onClick={() => setPasswordShown((shown) => !shown)}
                          >
                            {passwordShown ? (
                              <EyeOff size={18} aria-hidden="true" />
                            ) : (
                              <Eye size={18} aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        {capsLock && (
                          <p
                            id="caps-lock-note"
                            className="field-note warning"
                            role="status"
                          >
                            <TriangleAlert size={14} aria-hidden="true" />
                            Caps Lock is on.
                          </p>
                        )}
                      </div>
                    </>
                  )}
                  <button
                    className="primary wide"
                    disabled={!configured || busy}
                  >
                    {busy && <LoaderCircle className="spin" size={16} />}
                    {resolver ? "Verify & continue" : "Sign in to workspace"}
                  </button>
                </form>
                <div id="recaptcha" />
                {DevRoleLogins && (
                  <Suspense fallback={null}>
                    <DevRoleLogins
                      busy={busy || !configured}
                      onLogin={loginAsRole}
                    />
                  </Suspense>
                )}
              </>
            )}
          </div>
        </div>
        <p className="login-hint">
          Access is assigned by your Super Admin. Your mobile app sign-in
          remains unchanged.
        </p>
      </main>
    </div>
  );
}
