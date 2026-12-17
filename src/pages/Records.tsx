import { useEffect, useState, type FormEvent } from "react";
import { Download, Plus, Search, X } from "lucide-react";
import { request } from "../lib/firebase";
import { LoadMore, useDebounced, usePagedList } from "../lib/paging";
import { useNavigation } from "../lib/router";
import { NoMatches } from "../components/SearchBox";
import WorkbookFees from "../features/WorkbookFees";
import InviteUser from "../features/InviteUser";
import { financialFields } from "../../shared/role-fields";
import { accessRoles, can, type Actor, type Module } from "../../shared/schema";
import DataTable from "../ui/DataTable";
import { Dialog } from "../ui/Dialog";
import { useConfirm } from "../ui/ConfirmDialog";
import { Empty, Loading, Message, Notice } from "../ui/Feedback";
import { PageActions } from "../ui/PageHeader";
import Pagination from "../ui/Pagination";
import { download, label } from "../ui/format";
import { CouponTools } from "./MealDesk";
import { fields, sectionOrder, type Field, type Row } from "./record-fields";

export type ParticipantFilter = {
  role?: string;
  status?: string;
  excludeDemo?: boolean;
};

// Overview links to filtered participant lists by address, so a filtered
// list can be bookmarked and survives a reload.
export function filterFromSearch(search: string): ParticipantFilter {
  const params = new URLSearchParams(search);
  return {
    ...(params.get("role") ? { role: params.get("role")! } : {}),
    ...(params.get("status") ? { status: params.get("status")! } : {}),
    ...(params.get("demo") === "exclude" ? { excludeDemo: true } : {}),
  };
}

export function searchFromFilter(filter: ParticipantFilter) {
  const params = new URLSearchParams();
  if (filter.role) params.set("role", filter.role);
  if (filter.status) params.set("status", filter.status);
  if (filter.excludeDemo) params.set("demo", "exclude");
  const text = params.toString();
  return text ? `?${text}` : "";
}

const singular: Partial<Record<Module, string>> = {
  users: "user",
  participants: "participant",
  sessions: "session",
  disciplines: "discipline",
  submissions: "paper",
  meals: "meal",
};

export default function Records({
  module,
  actor,
}: {
  module: Module;
  actor: Actor;
}) {
  const { search: locationSearch, replaceSearch } = useNavigation();
  const confirm = useConfirm();
  const participantFilter =
    module === "participants" ? filterFromSearch(locationSearch) : {};
  const [deleting, setDeleting] = useState<string>();
  const [success, setSuccess] = useState("");
  const [actionError, setError] = useState(""),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<Row | null | undefined>();
  // Searched on the server across every record, a page at a time.
  const q = useDebounced(search.trim());
  const paginated = module === "participants" || module === "users";
  const list = usePagedList<Row>(
    `/records/${module}`,
    {
      ...(paginated ? { limit: "50" } : {}),
      q: q.length >= 2 ? q : undefined,
      ...(module === "participants"
        ? {
            role: participantFilter.role,
            status: participantFilter.status,
            excludeDemo: participantFilter.excludeDemo ? "true" : undefined,
          }
        : {}),
    },
    paginated ? "pages" : "append",
  );
  const { rows, next, loading } = list;
  const error = actionError || list.error;
  const load = list.reload;
  const columns =
    module === "participants"
      ? [
          "fullName",
          "email",
          "role",
          "registrationStatus",
          "discipline",
          "category",
          "presentationType",
          "workingAs",
          "district",
          "softCopy",
          "accommodation",
          "travelAssistance",
          "earlierAwardee",
          ...(can(actor, "fees", "read") ? [...financialFields] : []),
        ]
      : module === "users"
        ? ["fullName", "email", "accessRole", "status"]
        : module === "fees"
          ? ["participantEmail", "amount", "currency", "status", "reference"]
          : fields[module].slice(0, 4).map((f) => f.key);
  const filterChips = [
    participantFilter.role && {
      key: "role",
      text: `Role: ${participantFilter.role}`,
    },
    participantFilter.status && {
      key: "status",
      text: `Status: ${participantFilter.status}`,
    },
    participantFilter.excludeDemo && {
      key: "demo",
      text: "Excluding demo records",
    },
  ].filter(Boolean) as { key: string; text: string }[];

  async function remove(row: Row) {
    const name = String(
      row.fullName || row.title || row.name || row.email || row.id,
    );
    const confirmed = await confirm(
      module === "users"
        ? {
            title: `Delete ${name}?`,
            message: `Permanently delete ${name} (${String(row.email)})? This removes their Firebase login and dashboard access. Conference registration and history are retained. This cannot be undone.`,
            confirmLabel: "Delete user",
            tone: "danger",
          }
        : {
            title: `Delete ${name}?`,
            message: `Delete ${name}? It will be removed from all lists and the app. Its history stays in the audit log.`,
            confirmLabel: "Delete",
            tone: "danger",
          },
    );
    if (!confirmed) return;
    setDeleting(row.id);
    setError("");
    setSuccess("");
    try {
      if (module === "users")
        await request(`/control/users/${encodeURIComponent(row.id)}/delete`, {
          method: "POST",
          body: JSON.stringify({ version: Number(row.version || 1) }),
        });
      else
        await request(
          `/records/${module}/${encodeURIComponent(row.id)}/archive`,
          { method: "POST" },
        );
      setSuccess(
        module === "users"
          ? "User login and dashboard access deleted. Conference history retained."
          : `${name} deleted. Its history is kept in the audit log.`,
      );
      await load();
    } catch (error) {
      const message = (error as Error).message;
      await load();
      setError(message);
    } finally {
      setDeleting(undefined);
    }
  }

  return (
    <div className="stack">
      <PageActions>
        {module === "participants" && can(actor, "reports", "read") && (
          <button
            className="secondary"
            onClick={async () => {
              try {
                download(
                  await request<Blob>("/reports/participants"),
                  "cone-registrations.xlsx",
                );
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <Download size={16} />
            Export
          </button>
        )}
        {can(actor, module, "write") && (
          <button className="primary" onClick={() => setSelected(null)}>
            <Plus size={16} />
            Add {singular[module] || "record"}
          </button>
        )}
      </PageActions>
      <Message error={error} />
      <Notice>{success}</Notice>
      <section className="panel table-panel">
        <div className="toolbar">
          <div className="search">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label={`Search ${module === "participants" ? "participants by name, email or mobile" : "records"}`}
              placeholder={
                module === "participants" || module === "users"
                  ? "Search by name, email or mobile…"
                  : "Search records…"
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {filterChips.length > 0 && (
            <div className="filter-summary" role="status">
              {filterChips.map((chip) => (
                <span className="chip" key={chip.key}>
                  {chip.text}
                </span>
              ))}
              <button className="ghost small" onClick={() => replaceSearch("")}>
                <X size={14} />
                Clear filters
              </button>
            </div>
          )}
          <span className="record-count" aria-live="polite">
            {loading && !rows.length
              ? "Loading…"
              : paginated
                ? `${rows.length} ${q.length >= 2 ? "found" : "shown"} · 50 per page`
                : `${rows.length}${next ? "+" : ""} ${q.length >= 2 ? "found" : "shown"}`}
          </span>
        </div>
        {module === "users" && (
          <p className="inline-note toolbar-note">
            Create a Firebase login with a password, or invite a user by email.
            Dashboard access and conference roles are managed separately.
          </p>
        )}
        {loading && !rows.length ? (
          <Loading />
        ) : rows.length ? (
          <DataTable
            rows={rows}
            columns={columns}
            compactParticipants={module === "participants"}
            onEdit={setSelected}
            readOnly={!can(actor, module, "write")}
            ownUid={actor.uid}
            deleting={deleting}
            deleteBlocked={
              ["staff", "submissions"].includes(module)
                ? "Linked duties and papers must be reassigned before deletion"
                : undefined
            }
            onDelete={actor.role === "superadmin" ? remove : undefined}
          />
        ) : q.length >= 2 ? (
          <NoMatches what="records" query={q} />
        ) : (
          <Empty
            description={
              can(actor, module, "write")
                ? "Add your first record to get started."
                : "Records will appear here when your administrator publishes them."
            }
          />
        )}
        {paginated ? (
          <Pagination
            label={
              module === "users" ? "User pagination" : "Participant pagination"
            }
            page={list.pageNumber}
            perPage={50}
            loading={loading}
            hasNext={Boolean(next)}
            onPrevious={list.previousPage}
            onNext={list.loadMore}
          />
        ) : (
          <LoadMore next={next} loading={loading} onLoad={list.loadMore} />
        )}
      </section>
      {module === "fees" && (
        <WorkbookFees writable={can(actor, "fees", "write")} />
      )}
      {module === "users" && can(actor, "users", "write") && <InviteUser />}
      {module === "meals" && can(actor, "meals", "write") && <CouponTools />}
      {selected !== undefined && (
        <RecordEditor
          actor={actor}
          module={module}
          row={selected}
          close={() => setSelected(undefined)}
          saved={() => {
            setSuccess("Record and login setup saved successfully.");
            setSelected(undefined);
            void load();
          }}
        />
      )}
    </div>
  );
}

function RecordEditor({
  actor,
  module,
  row,
  close,
  saved,
}: {
  module: Module;
  actor: Actor;
  row: Row | null;
  close: () => void;
  saved: () => void;
}) {
  const confirm = useConfirm();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [roleOptions, setRoleOptions] = useState<string[]>([...accessRoles]);
  const editable = can(actor, module, "write");
  useEffect(() => {
    if (module === "users")
      request<{ id: string; active: boolean }[]>("/control/roles")
        .then((roles) =>
          setRoleOptions(roles.filter((r) => r.active).map((r) => r.id)),
        )
        .catch((e) => setError(e.message));
  }, [module]);
  const editorFields = fields[module]
    .filter(
      (f) =>
        module !== "participants" ||
        f.key !== "registrationFee" ||
        can(actor, "fees", editable ? "write" : "read"),
    )
    .map((f) => (f.key === "accessRole" ? { ...f, options: roleOptions } : f));
  // Fields with a section are grouped under it; the rest form one group.
  const groups = editorFields.some((f) => f.section)
    ? sectionOrder
        .map((section) => ({
          section,
          items: editorFields.filter((f) => f.section === section),
        }))
        .filter((group) => group.items.length)
    : [{ section: "", items: editorFields }];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editable) return;
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(
      editorFields.map((f) => [
        f.key,
        f.type === "number"
          ? Number(form.get(f.key) || 0)
          : form.get(f.key) || "",
      ]),
    );
    try {
      await request(`/records/${module}`, {
        method: "POST",
        body: JSON.stringify({
          id: row?.id,
          version: row?.version || 1,
          data,
        }),
      });
      saved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function archive() {
    if (!row) return;
    if (
      !(await confirm({
        title: "Archive this record?",
        message: "Its history will be retained.",
        confirmLabel: "Archive record",
        tone: "danger",
      }))
    )
      return;
    setBusy(true);
    try {
      await request(
        `/records/${module}/${encodeURIComponent(row.id)}/archive`,
        { method: "POST" },
      );
      saved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const title = !editable
    ? "Record details"
    : row
      ? "Edit record"
      : "Create a record";
  return (
    <Dialog
      variant="drawer"
      eyebrow="Conference data"
      title={title}
      description={
        row
          ? String(row.fullName || row.title || row.name || row.email || "")
          : undefined
      }
      onClose={close}
      closeOnBackdrop={false}
    >
      <form className="record-form" onSubmit={submit}>
        <Message error={error} />
        {groups.map((group) => (
          <fieldset className="form-section" key={group.section || "all"}>
            {group.section && <legend>{group.section}</legend>}
            <div className="form-grid">
              {group.items.map((f) => (
                <FieldInput
                  key={f.key}
                  field={f}
                  row={row}
                  editable={editable}
                />
              ))}
            </div>
          </fieldset>
        ))}
        {module === "participants" && row && can(actor, "fees", "read") && (
          <dl className="record-details">
            {!can(actor, "fees", "write") && (
              <div>
                <dt>Registration fee (INR)</dt>
                <dd>{label(row.registrationFee)}</dd>
              </div>
            )}
            <div>
              <dt>Workbook payment / DD reference</dt>
              <dd>{label(row.feesReceived)}</dd>
            </div>
          </dl>
        )}
        {module === "participants" && row && actor.role === "superadmin" && (
          <TestAccountToggle row={row} />
        )}
        <div className="form-actions drawer-actions">
          {row &&
            can(actor, module, "archive") &&
            !["staff", "submissions"].includes(module) && (
              <button
                type="button"
                className="ghost danger-text"
                disabled={busy}
                onClick={() => void archive()}
              >
                Archive record
              </button>
            )}
          <span className="spacer" />
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
          {editable && (
            <button className="primary" disabled={busy}>
              {busy ? "Saving…" : "Save record"}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}

function FieldInput({
  field: f,
  row,
  editable,
}: {
  field: Field;
  row: Row | null;
  editable: boolean;
}) {
  return (
    <label className={f.type === "textarea" ? "full-width" : ""}>
      <span className="field-label">
        {f.label}
        {f.required && (
          <span className="required" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </span>
      {f.options ? (
        <select
          name={f.key}
          disabled={!editable}
          defaultValue={String(row?.[f.key] ?? f.options[0])}
        >
          {f.options.map((o) => (
            <option key={o} value={o}>
              {o || "Not set"}
            </option>
          ))}
        </select>
      ) : f.type === "textarea" ? (
        <textarea
          name={f.key}
          readOnly={!editable}
          required={f.required}
          defaultValue={String(row?.[f.key] || "")}
          rows={4}
        />
      ) : (
        <input
          name={f.key}
          type={f.type || "text"}
          required={f.required}
          min={f.type === "number" ? 0 : undefined}
          defaultValue={String(row?.[f.key] || "")}
          readOnly={!editable || Boolean(row && f.key === "email")}
        />
      )}
    </label>
  );
}

// Saved on its own, straight away: it is not part of the registration form.
function TestAccountToggle({ row }: { row: Row }) {
  const [enabled, setEnabled] = useState(row.accountType === "test"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="callout">
      <label className="checkbox">
        <input
          type="checkbox"
          checked={enabled}
          disabled={busy}
          onChange={async (e) => {
            const next = e.target.checked;
            setBusy(true);
            setError("");
            try {
              await request(
                `/people/${encodeURIComponent(row.id)}/test-account`,
                { method: "PUT", body: JSON.stringify({ enabled: next }) },
              );
              setEnabled(next);
              row.accountType = next ? "test" : undefined;
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        />
        Test account: mobile app login skips email OTP
      </label>
      <p className="inline-note">
        Anyone who knows this person's name, email and mobile can sign in. Use
        only for test accounts, never for real participants.
      </p>
      <Message error={error} />
    </div>
  );
}
