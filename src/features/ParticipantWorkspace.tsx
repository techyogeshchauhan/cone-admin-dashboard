import { useBranding } from "../components/Branding";
import { useEffect, useState } from "react";
import {
  Mail,
  Phone,
  Building2,
  Ticket,
  CalendarDays,
  Utensils,
  CheckCircle2,
  UserRound,
  Smartphone,
} from "lucide-react";
import { request } from "../lib/firebase";
import type { Actor } from "../../shared/schema";
import { LoadMore, usePagedList } from "../lib/paging";
import StatusBadge from "../ui/StatusBadge";
import { roleName } from "../ui/format";
type Schedule = {
  title: string;
  day: string;
  start: string;
  end: string;
  venue?: string;
};
type Profile = {
  [key: string]: unknown;
  fullName?: string;
  email?: string;
  mobile?: string;
  affiliation?: string;
  registrationId?: string;
  registrationStatus?: string;
  role?: string;
  registrationFee?: number;
  feesReceived?: string;
  coupons?: { couponId: string; meal: string; day: string; window: string }[];
};
export default function ParticipantWorkspace({ actor }: { actor: Actor }) {
  const { branding } = useBranding();
  const [data, setData] = useState<{
      profile?: Profile | null;
      schedule?: Schedule[];
    } | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    request<{ profile: Profile | null; schedule: Schedule[] }>("/profile")
      .then((result) => {
        if (active) setData(result);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  const profile = data?.profile || {};
  const schedule = data?.schedule || [];
  const coupons = profile.coupons || [];
  // The programme, one heading per day in date order.
  const days = [...new Set(schedule.map((item) => item.day))].sort();
  const status = profile.registrationStatus;
  return (
    <div className="participant-page">
      <section
        className="pass-card"
        aria-label="Your registration"
        data-status={status || "none"}
      >
        <div className="pass-card-top">
          <span className="pass-card-icon" aria-hidden="true">
            <Ticket size={20} />
          </span>
          <p className="eyebrow">Your registration</p>
          {status && <StatusBadge value={status} />}
        </div>
        <h2 className="pass-card-id">
          {profile.registrationId || "Conference account"}
        </h2>
        <p className="pass-card-name">
          {profile.fullName || actor.fullName}
          <span> · {roleName(profile.role || actor.role)}</span>
        </p>
        <p className="participant-note">
          <Smartphone size={15} aria-hidden="true" />
          {profile.registrationId
            ? `Open the ${branding.applicationName} mobile app to display your QR pass and redeemable meal coupons.`
            : "Your dashboard access is active. Conference registrations are managed separately by your organizer."}
        </p>
      </section>
      {error && (
        <div className="message" role="alert">
          {error}
        </div>
      )}
      <div className="participant-grid">
        <section className="panel identity-card" aria-label="Your profile">
          <div className="panel-heading">
            <div>
              <h2>Profile</h2>
              <p>How the conference team reaches you</p>
            </div>
            <span className="badge badge-success">
              <CheckCircle2 size={12} aria-hidden="true" />
              Your account
            </span>
          </div>
          <dl className="identity-details">
            <div>
              <UserRound size={16} aria-hidden="true" />
              <dt>Name</dt>
              <dd>{profile.fullName || actor.fullName}</dd>
            </div>
            <div>
              <Mail size={16} aria-hidden="true" />
              <dt>Email</dt>
              <dd>{profile.email || actor.email}</dd>
            </div>
            {profile.mobile && (
              <div>
                <Phone size={16} aria-hidden="true" />
                <dt>Mobile</dt>
                <dd>{profile.mobile}</dd>
              </div>
            )}
            {profile.affiliation && (
              <div>
                <Building2 size={16} aria-hidden="true" />
                <dt>Affiliation</dt>
                <dd>{profile.affiliation}</dd>
              </div>
            )}
          </dl>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Your programme</h2>
              <p>Conference sessions and personal schedule items</p>
            </div>
            <CalendarDays size={18} aria-hidden="true" />
          </div>
          {!data && !error ? (
            <p className="loading">Loading your programme…</p>
          ) : schedule.length ? (
            <div className="agenda">
              {days.map((day) => (
                <div className="agenda-day" key={day}>
                  <h3>{formatDay(day)}</h3>
                  <ol className="personal-schedule">
                    {schedule
                      .filter((item) => item.day === day)
                      .sort((a, b) => a.start.localeCompare(b.start))
                      .map((item, index) => (
                        <li
                          className="personal-session"
                          key={`${item.title}-${index}`}
                        >
                          <span className="session-time">
                            {item.start}
                            <small>{item.end}</small>
                          </span>
                          <div>
                            <strong>{item.title}</strong>
                            <small>
                              {item.venue || "Venue to be announced"}
                            </small>
                          </div>
                        </li>
                      ))}
                  </ol>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty">
              <span className="empty-icon" aria-hidden="true">
                <CalendarDays size={20} />
              </span>
              <h3>Your programme will appear here</h3>
              <p>Published sessions will be shown when available.</p>
            </div>
          )}
        </section>
        {data?.profile && (
          <section className="panel" aria-label="Your workbook registration">
            <div className="panel-heading">
              <div>
                <h2>Your registration details</h2>
                <p>Read-only information from your registration</p>
              </div>
            </div>
            <dl className="record-details">
              {[
                ["discipline", "Discipline"],
                ["workingAs", "Working as"],
                ["district", "District"],
                ["gender", "Gender"],
                ["dob", "Date of birth"],
                ["rollNo", "Roll number"],
                ["softCopy", "Soft copy"],
                ["accommodation", "Accommodation"],
                ["travelAssistance", "TA required"],
                ["earlierAwardee", "Earlier awardee"],
                ...(profile.role === "presenter"
                  ? [
                      ["category", "Category"],
                      ["presentationType", "Presentation type (O/P)"],
                      ["abstractTitle", "Abstract title"],
                    ]
                  : []),
              ]
                .filter(
                  ([key]) =>
                    profile[key] !== null &&
                    profile[key] !== undefined &&
                    profile[key] !== "",
                )
                .map(([key, title]) => (
                  <div key={key}>
                    <dt>{title}</dt>
                    <dd>{String(profile[key])}</dd>
                  </div>
                ))}
            </dl>
          </section>
        )}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Meal arrangements</h2>
              <p>Your issued conference meal coupons</p>
            </div>
            <Utensils size={18} aria-hidden="true" />
          </div>
          {coupons.length ? (
            <ul className="personal-schedule">
              {coupons.map((coupon) => (
                <li className="personal-session" key={coupon.couponId}>
                  <span className="quick-icon" aria-hidden="true">
                    <Utensils size={16} />
                  </span>
                  <div>
                    <strong>{coupon.meal}</strong>
                    <small>
                      {formatDay(coupon.day)} · {coupon.window}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty">
              <span className="empty-icon" aria-hidden="true">
                <Utensils size={20} />
              </span>
              <h3>No meal coupons issued yet</h3>
              <p>Your organizer will arrange eligible meal coupons.</p>
            </div>
          )}
        </section>
        {data?.profile && (
          <section className="panel full-width" aria-label="Your fee records">
            <div className="panel-heading">
              <div>
                <h2>Your Fee Records</h2>
                <p>Your own registration and payment information</p>
              </div>
            </div>
            <dl className="record-details">
              <div>
                <dt>Registration fee (INR)</dt>
                <dd>
                  {profile.registrationFee == null
                    ? "Not recorded"
                    : profile.registrationFee.toLocaleString("en-IN")}
                </dd>
              </div>
              <div>
                <dt>Workbook payment / DD reference</dt>
                <dd>{profile.feesReceived || "Not recorded"}</dd>
              </div>
            </dl>
            <p className="inline-note">
              A workbook reference does not confirm payment receipt. Contact
              registration staff to request a correction.
            </p>
            <OwnFeeRecords />
          </section>
        )}
      </div>
    </div>
  );
}

// "2026-10-23" → "Fri, 23 Oct 2026"; anything else as it was recorded.
function formatDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? day
    : date.toLocaleDateString("en-IN", {
        timeZone: "UTC",
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function OwnFeeRecords() {
  const list = usePagedList<{
    id: string;
    amount: number;
    currency: string;
    status: string;
    reference: string;
  }>("/profile/fees");
  return (
    <>
      {list.error && (
        <p className="message" role="alert">
          {list.error}
        </p>
      )}
      {list.loading && !list.rows.length ? (
        <p className="loading">Loading your fee records…</p>
      ) : list.rows.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th className="numeric">Amount (INR)</th>
                <th>Status</th>
                <th>Payment reference</th>
              </tr>
            </thead>
            <tbody>
              {list.rows.map((row) => (
                <tr key={row.id}>
                  <td className="numeric">
                    {Number(row.amount).toLocaleString("en-IN")}
                  </td>
                  <td>
                    <StatusBadge value={row.status} />
                  </td>
                  <td>{row.reference || "Not recorded"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        !list.error && (
          <p className="inline-note">
            No managed fee records have been recorded for you.
          </p>
        )
      )}
      <LoadMore
        next={list.next}
        loading={list.loading}
        onLoad={list.loadMore}
      />
    </>
  );
}
