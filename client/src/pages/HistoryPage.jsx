import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { downloadHistoryCsv, examApi, statsApi } from '../api';
import Pager from '../components/Pager';
import { formatDateTime, formatScore, formatSeconds } from '../utils/format';
import '../stats.css';

// Lịch sử làm bài: lọc môn + khoảng ngày, phân trang, xuất CSV
export default function HistoryPage() {
  const { token } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [filters, setFilters] = useState({ subject: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);

  useEffect(() => { examApi.filters(token).then((r) => setSubjects(r.data.subjects)).catch(() => {}); }, [token]);

  useEffect(() => {
    statsApi.history(token, { ...filters, page, limit: 10 }).then((r) => { setItems(r.data); setPagination(r.pagination); }).catch(() => {});
  }, [token, filters, page]);

  const change = (key) => (e) => { setFilters({ ...filters, [key]: e.target.value }); setPage(1); };

  async function exportCsv() {
    const url = URL.createObjectURL(await downloadHistoryCsv(token));
    Object.assign(document.createElement('a'), { href: url, download: 'lich-su.csv' }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="stats-page">
      <h1>Lịch sử làm bài</h1>
      <div className="filter-row">
        <select className="filter-select" value={filters.subject} onChange={change('subject')}>
          <option value="">Tất cả môn</option>
          {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <input type="date" value={filters.from} onChange={change('from')} />
        <input type="date" value={filters.to} onChange={change('to')} />
        <button className="button secondary small" onClick={exportCsv}>⬇ Xuất CSV</button>
      </div>
      <div className="stats-card table-scroll">
        <table className="data-table">
          <thead><tr><th>Đề thi</th><th>Môn</th><th>Điểm</th><th>Đúng / Tổng</th><th>Thời gian</th><th>Nộp lúc</th></tr></thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id}>
                <td>{s.exam?.title || 'Đề đã bị xóa'}</td><td>{s.subject?.name}</td><td>{formatScore(s.score)}</td>
                <td>{s.correctCount} / {s.totalQuestions}</td><td>{formatSeconds(s.timeSpentSeconds)}</td><td>{formatDateTime(s.submittedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <p className="muted">Chưa có bài làm nào.</p>}
      </div>
      <Pager pagination={pagination} onPage={setPage} />
    </section>
  );
}
