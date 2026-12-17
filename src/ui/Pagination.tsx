import { ArrowLeft, ArrowRight } from "lucide-react";

export default function Pagination({
  label,
  page,
  perPage,
  loading,
  hasNext,
  onPrevious,
  onNext,
}: {
  label: string;
  page: number;
  perPage: number;
  loading: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <nav className="pagination" aria-label={label}>
      <span aria-live="polite">
        Page {page} · {perPage} rows per page
      </span>
      <div className="pagination-buttons">
        <button
          type="button"
          className="secondary small"
          disabled={loading || page === 1}
          onClick={onPrevious}
        >
          <ArrowLeft size={15} />
          Previous
        </button>
        <button
          type="button"
          className="secondary small"
          disabled={loading || !hasNext}
          onClick={onNext}
        >
          Next
          <ArrowRight size={15} />
        </button>
      </div>
    </nav>
  );
}
