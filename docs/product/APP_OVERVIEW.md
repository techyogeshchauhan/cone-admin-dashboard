# CONE: Application Overview

**CONE** (Conference Operations & Networking Environment) is a platform for running academic and scientific conferences. It has two parts:

- **Admin Dashboard** (this repository): a web app built with React, TypeScript and Vite, backed by an Express API. Organisers use it to manage the whole event.
- **Mobile App** (a separate Flutter repository): the participant app. People sign in with an email OTP and see their pass, schedule and meal coupons.

Both parts use the same Firebase project. Firebase Authentication handles accounts and Cloud Firestore holds the data. Uploaded images are stored privately on the VPS.

## What it does

CONE handles the whole conference workflow: importing registrations from institutional Excel sheets, planning the programme, issuing signed entry passes, serving meals with single-use coupons, and emailing participants. Each person sees only the parts of the system that their role allows.

## Key features

| Area | What it provides |
|---|---|
| **Overview dashboard** | Live counts of registrations, confirmed participants, roles, meals served and fees, plus a recent-activity feed. |
| **Participant management** | Create, edit, search and filter participants, with server-side pagination and Excel export (up to 5,000 rows). |
| **Excel import** | Inspects `.xlsx` workbooks, maps columns automatically, and previews validation before saving. Each row is saved separately, so one bad row doesn't block the rest. Rejected rows go into a downloadable "rows to fix" report, and failed imports can be resumed. |
| **Programme & sessions** | Schedules sessions, checks for venue clashes, and publishes the schedule to the mobile app. |
| **Papers, disciplines & departments** | Tracks abstracts (`ABS-*` IDs), co-authors, oral and poster presentations, discipline categories and quotas, and records grouped by department. |
| **Venues, staff & VIP hosts** | Manages halls and their capacity, staff and volunteer duties, and VIP liaison assignments. |
| **Fee records** | Records each payment's status (pending, received, waived or refunded) and its reference. This is record-keeping only; no payment gateway is connected. |
| **Digital passes** | Issues, reissues, revokes and verifies entry passes. Passes are signed with HMAC-SHA256 so they can't be forged. |
| **Meal desk** | Defines meal windows, issues coupons and redeems each coupon once, checking the time window. |
| **Email center** | Sends branded HTML emails from templates, queued and delivered by a separate worker that retries failures. SMTP can be configured in the dashboard, and the password is stored encrypted. |
| **Branding** | Sets the app name, logo, conference details and partner logos. Changes appear on the web dashboard and in the mobile app straight away. |
| **Control Center (Super Admin)** | Manages users and sessions, custom roles and permissions, runtime settings and maintenance mode, job recovery, system health and audit logs. |
| **Participant workspace** | A private page where each participant sees their own profile, schedule and meal arrangements. |
| **Mobile API** | Email OTP sign-in for the app, private selfie uploads (with EXIF/GPS data removed), and the public branding feed. |

## Roles

CONE has two separate kinds of role:

- **Dashboard roles** decide what someone can do in the admin dashboard: Super Admin, Conference Admin, Organiser, Registration staff, Programme staff, Meal Desk and Participant. The navigation and home screen adapt to the role. Every page has its own web address (for example `/participants?status=confirmed`), so a page or a filtered list can be bookmarked or shared. Someone who opens an address their role does not allow is taken to their home page instead.
- **Conference roles** describe how someone takes part in the event: Presenter, Attendee, Speaker, VIP, Organiser and Volunteer. A conference role never grants dashboard access on its own.

## Security

- Admin sign-in uses a password plus SMS multi-factor authentication. Sensitive changes require the admin to have signed in recently.
- The API checks the signed-in user's identity, permissions and account status on every request.
- The API uses Helmet security headers, rate limiting, input validation with Zod, and an audit log.

## Current limits

- One active conference at a time.
- No online payment gateway.
- There is no public self-registration form. Participants are added by import, by staff, or through the API.

## Running it

```bash
npm install
npm run dev      # API (port 8080), email worker and dashboard (http://127.0.0.1:3000)
npm test         # unit tests
npm run build    # production build; then `npm start` and `npm run worker:production`
```

Production runs on a VPS behind Nginx, with two systemd services: `cone-api` and `cone-worker`. For detailed setup and deployment steps, see `docs/README.md` and `deploy/README.md`.
