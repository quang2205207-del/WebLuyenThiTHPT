// Nút phân trang dùng lại style .exam-pagination có sẵn
export default function Pager({ pagination, onPage, loading = false }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <nav className="exam-pagination" aria-label="Phân trang">
      <button
        className="button secondary small"
        type="button"
        onClick={() => onPage(Math.max(1, pagination.page - 1))}
        disabled={!pagination.hasPrev || loading}
      >
        ← Trước
      </button>
      <span>Trang {pagination.page} / {pagination.totalPages}</span>
      <button
        className="button secondary small"
        type="button"
        onClick={() => onPage(pagination.page + 1)}
        disabled={!pagination.hasNext || loading}
      >
        Tiếp →
      </button>
    </nav>
  );
}
