import { useState } from "react";
import { LoadMore, usePagedList } from "../lib/paging";
import SearchBox, { matchesSearch, NoMatches } from "../components/SearchBox";
import DataTable from "../ui/DataTable";
import { Empty, Loading, Message } from "../ui/Feedback";
import { type Row } from "./record-fields";

type Endpoint = "audit" | "analysis" | "imports" | "redemptions";

const settings: Record<
  Endpoint,
  { title: string; columns: string[]; search: string }
> = {
  audit: {
    title: "Activity history",
    columns: ["actorName", "action", "target", "createdAt"],
    search: "activity by person, action or target",
  },
  analysis: {
    title: "Code analysis reports",
    columns: ["tool", "result", "buildId", "generatedAt"],
    search: "reports by tool, result or build",
  },
  imports: {
    title: "Import history",
    columns: ["fileName", "status", "total", "createdAt"],
    search: "imports by workbook or status",
  },
  redemptions: {
    title: "Meal redemption history",
    columns: ["couponId", "participantEmail", "meal", "day"],
    search: "redemptions by coupon, email or meal",
  },
};

// Newest first, a page at a time; more load as the list is scrolled.
export default function LogTable({ endpoint }: { endpoint: Endpoint }) {
  const list = usePagedList<Row>(`/${endpoint}`);
  const [query, setQuery] = useState("");
  const { title, columns, search } = settings[endpoint];
  const rows = list.loaded ? list.rows : null;
  const error = list.error;
  const shownRows = (rows || []).filter((row) =>
    matchesSearch(query, ...columns.map((c) => row[c])),
  );
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
        </div>
        <span className="record-count">
          {list.rows.length}
          {list.next ? "+" : ""} loaded · newest first
        </span>
      </div>
      <Message error={error} />
      {rows ? (
        rows.length ? (
          <>
            <SearchBox
              value={query}
              onChange={setQuery}
              label={search}
              shown={shownRows.length}
              total={rows.length}
            />
            <DataTable rows={shownRows} columns={columns} />
            {!shownRows.length && <NoMatches what="records" query={query} />}
            <LoadMore
              next={list.next}
              loading={list.loading}
              onLoad={list.loadMore}
            />
          </>
        ) : (
          <Empty
            title="No activity recorded"
            description="Records will appear here when operations are completed."
          />
        )
      ) : (
        !error && <Loading />
      )}
    </section>
  );
}
