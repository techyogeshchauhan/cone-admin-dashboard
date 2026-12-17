import { useEffect, useRef, useState } from "react";
import { Image, ImagePlus, Upload } from "lucide-react";
import { request } from "../lib/firebase";
import { LoadMore, useNearScreen, usePagedList } from "../lib/paging";
import SearchBox, { matchesSearch, NoMatches } from "../components/SearchBox";
import { useConfirm } from "../ui/ConfirmDialog";
import { Empty, Loading, Message } from "../ui/Feedback";
import { label } from "../ui/format";
import { type Row } from "./record-fields";

export default function Media() {
  const list = usePagedList<Row>("/media");
  const [actionError, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [query, setQuery] = useState(""),
    [fileName, setFileName] = useState("");
  const { rows } = list;
  const error = actionError || list.error;
  const load = list.reload;
  const shown = rows.filter((row) => matchesSearch(query, row.name));
  return (
    <>
      <Message error={error} />
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Upload an image</h2>
            <p>
              Private images stored on your VPS. JPEG, PNG or WebP · up to 5 MB.
            </p>
          </div>
        </div>
        <form
          className="upload-row"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            const form = e.currentTarget;
            try {
              await request("/media", {
                method: "POST",
                body: new FormData(form),
              });
              form.reset();
              setFileName("");
              await load();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="file-drop">
            <ImagePlus size={20} aria-hidden="true" />
            <span>
              <strong>{fileName || "Choose an image"}</strong>
              <small>JPEG, PNG or WebP</small>
            </span>
            <input
              type="file"
              name="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
            />
          </label>
          <button className="primary" disabled={busy}>
            <Upload size={16} />
            {busy ? "Uploading…" : "Upload image"}
          </button>
        </form>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Library</h2>
            <p>Each image loads privately as it scrolls into view.</p>
          </div>
        </div>
        {rows.length ? (
          <>
            <SearchBox
              value={query}
              onChange={setQuery}
              label="images by file name"
              shown={shown.length}
              total={rows.length}
            />
            <div className="media-grid">
              {shown.map((row) => (
                <MediaCard
                  key={row.id}
                  row={row}
                  onArchived={() => void load()}
                />
              ))}
            </div>
            {!shown.length && <NoMatches what="images" query={query} />}
            <LoadMore
              next={list.next}
              loading={list.loading}
              onLoad={list.loadMore}
            />
          </>
        ) : list.loading ? (
          <Loading />
        ) : (
          <Empty
            icon={Image}
            title="Your media library is ready"
            description="Upload conference branding and other images to your private VPS storage."
          />
        )}
      </section>
    </>
  );
}

function MediaCard({ row, onArchived }: { row: Row; onArchived: () => void }) {
  const confirm = useConfirm();
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  // Each image is a private download: fetch it only once it can be seen.
  const card = useRef<HTMLDivElement>(null);
  const near = useNearScreen(card);
  useEffect(() => {
    if (!near) return;
    let active = true;
    let objectUrl = "";
    request<Blob>(`/media/${row.id}/file`)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (active) setUrl(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [row.id, near]);
  return (
    <div className="media-card" ref={card}>
      <div className="media-thumb">
        {url ? (
          <img src={url} alt={String(row.name)} />
        ) : (
          <Image size={24} aria-hidden="true" />
        )}
      </div>
      <div className="media-meta">
        <strong title={label(row.name)}>{label(row.name)}</strong>
        <small>Private · VPS storage</small>
      </div>
      <button
        className="ghost small danger-text"
        onClick={async () => {
          if (
            !(await confirm({
              title: "Archive this image?",
              message: "Its file will be retained for recovery.",
              confirmLabel: "Archive image",
              tone: "danger",
            }))
          )
            return;
          try {
            await request(`/media/${row.id}/archive`, { method: "POST" });
            onArchived();
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        Archive image
      </button>
      {error && (
        <small className="danger-text" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
