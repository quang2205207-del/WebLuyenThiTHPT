import { Link } from 'react-router-dom';

export default function AdminPage() {
  return (
    <section className="admin-overview">
      <article className="panel admin-overview-card">
        <span className="admin-overview-icon" aria-hidden="true">▤</span>
        <div>
          <h2>Ngân hàng đề thi</h2>
          <p className="muted">Tạo đề, biên soạn câu hỏi và quản lý trạng thái xuất bản.</p>
          <Link className="button primary small" to="/admin/exams">Quản lý đề thi</Link>
        </div>
      </article>
      <article className="panel admin-overview-card">
        <span className="admin-overview-icon" aria-hidden="true">◈</span>
        <div>
          <h2>Môn học</h2>
          <p className="muted">Cập nhật danh sách môn học và trạng thái hiển thị.</p>
          <Link className="button primary small" to="/admin/subjects">Quản lý môn học</Link>
        </div>
      </article>
      <article className="panel admin-overview-card">
        <span className="admin-overview-icon" aria-hidden="true">⌘</span>
        <div>
          <h2>Khối thi</h2>
          <p className="muted">Thiết lập tổ hợp xét tuyển và các môn trong từng khối.</p>
          <Link className="button primary small" to="/admin/blocks">Quản lý khối thi</Link>
        </div>
      </article>
    </section>
  );
}
