// Nút phân trang (pagination do API trả về: page, totalPages)
export default function Pager({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <nav className="exam-pagination">
      <button className="button secondary small" disabled={!pagination.hasPrev} onClick={() => onPage(pagination.page - 1)}>← Trước</button>
      <span>Trang {pagination.page} / {pagination.totalPages}</span>
      <button className="button secondary small" disabled={!pagination.hasNext} onClick={() => onPage(pagination.page + 1)}>Tiếp →</button>
    </nav>
  );
}
