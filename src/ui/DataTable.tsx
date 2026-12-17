import { useState } from "react";
import { Pencil, Eye, Trash2 } from "lucide-react";
import { Dialog } from "./Dialog";
import StatusBadge from "./StatusBadge";
import { formatDateTime, label } from "./format";
import {
  codeColumns,
  columnLabel,
  numericColumns,
  type Row,
} from "../pages/record-fields";

const statusColumns = new Set([
  "status",
  "registrationStatus",
  "role",
  "accessRole",
  "result",
]);

// Long free text in the wide participants table opens in a dialog instead
// of stretching the row.
const expandableColumns = new Set([
  "workingAs",
  "travelAssistance",
  "feesReceived",
]);

function isTimestamp(column: string, value: unknown) {
  return (
    /(At|Date)$/.test(column) &&
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T/.test(value)
  );
}

export default function DataTable({
  rows,
  columns,
  onEdit,
  readOnly = false,
  onDelete,
  deleting,
  deleteBlocked,
  ownUid,
  compactParticipants = false,
  caption,
}: {
  rows: Row[];
  columns: string[];
  readOnly?: boolean;
  onEdit?: (r: Row) => void;
  onDelete?: (r: Row) => void;
  deleting?: string;
  deleteBlocked?: string;
  ownUid?: string;
  compactParticipants?: boolean;
  caption?: string;
}) {
  const [detail, setDetail] = useState<{
    title: string;
    value: string;
    person: string;
  } | null>(null);
  const name = (row: Row) =>
    String(row.fullName || row.title || row.name || row.email || row.id);
  return (
    <>
      <div
        className={`table-wrap${compactParticipants ? " participant-table-wrap" : ""}`}
        tabIndex={compactParticipants ? 0 : undefined}
        role={compactParticipants ? "region" : undefined}
        aria-label={
          compactParticipants
            ? "Participant records, scroll horizontally for more columns"
            : undefined
        }
      >
        <table className={compactParticipants ? "sticky-first" : undefined}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c}
                  scope="col"
                  className={numericColumns.has(c) ? "numeric" : undefined}
                >
                  {columnLabel(c)}
                </th>
              ))}
              {(onEdit || onDelete) && (
                <th scope="col" className="actions-column">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {columns.map((c) => {
                  const value = row[c];
                  const text = label(value);
                  return (
                    <td
                      key={c}
                      className={
                        numericColumns.has(c)
                          ? "numeric"
                          : codeColumns.has(c)
                            ? "code"
                            : undefined
                      }
                    >
                      {compactParticipants &&
                      value &&
                      (c === "discipline" ||
                        (expandableColumns.has(c) && text.length > 60)) ? (
                        <button
                          className="text-button cell-view-button"
                          aria-label={`View ${columnLabel(c).toLowerCase()} for ${String(row.fullName || row.email)}`}
                          onClick={() =>
                            setDetail({
                              title: columnLabel(c),
                              value: text,
                              person: String(
                                row.fullName || row.email || "Participant",
                              ),
                            })
                          }
                        >
                          View
                        </button>
                      ) : statusColumns.has(c) && value ? (
                        <StatusBadge value={value} />
                      ) : isTimestamp(c, value) ? (
                        <time dateTime={String(value)}>
                          {formatDateTime(value)}
                        </time>
                      ) : (
                        <span
                          className={
                            c === "fullName" || c === "title"
                              ? "cell-name"
                              : undefined
                          }
                          title={compactParticipants ? text : undefined}
                        >
                          {text}
                        </span>
                      )}
                      {c === "fullName" && row.accountType === "test" && (
                        <>
                          {" "}
                          <span className="badge badge-info">Test login</span>
                        </>
                      )}
                    </td>
                  );
                })}
                {(onEdit || onDelete) && (
                  <td className="actions-column">
                    <div className="row-actions">
                      {onEdit && (
                        <button
                          className="ghost small"
                          disabled={
                            Boolean(deleting) || Boolean(row.deletionPending)
                          }
                          onClick={() => onEdit(row)}
                        >
                          {readOnly ? (
                            <Eye size={14} aria-hidden="true" />
                          ) : (
                            <Pencil size={14} aria-hidden="true" />
                          )}
                          {readOnly ? "View details" : "Edit"}
                        </button>
                      )}
                      {onDelete && (
                        <button
                          className="ghost small danger-text"
                          disabled={
                            Boolean(deleting) ||
                            Boolean(deleteBlocked) ||
                            row.id === ownUid
                          }
                          aria-label={`Delete ${name(row)}`}
                          title={
                            row.id === ownUid
                              ? "You cannot delete your own account"
                              : deleteBlocked || "Delete"
                          }
                          onClick={() => onDelete(row)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          {deleting === row.id
                            ? "Deleting..."
                            : row.deletionPending
                              ? "Retry Delete"
                              : "Delete"}
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {detail && (
        <Dialog
          size="sm"
          className="table-cell-dialog"
          title={detail.title}
          description={detail.person}
          describedBy="cell-detail-value"
          closeLabel="Close details"
          onClose={() => setDetail(null)}
        >
          <p id="cell-detail-value" className="cell-detail-value">
            {detail.value}
          </p>
        </Dialog>
      )}
    </>
  );
}
