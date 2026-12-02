import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { examApi } from '../api';
import Pager from '../components/Pager';
import { DIFFICULTY_LABELS } from '../utils/format';
import '../stats.css';

// Trang kho đề: tìm kiếm (không dấu, debounce 400ms) + lọc môn/năm/độ khó + phân trang
export default function ExamsPage() {
  const { token } = useAuth();
  const [options, setOptions] = useState({ subjects: [], years: [], difficulties: [] });
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState({ subject: '', year: '', difficulty: '' });
  const [page, setPage] = useState(1);
  const [exams, setExams] = useState([]);
  const [pagination, setPagination] = useState(null);

  useEffect(() => { examApi.filters(token).then((r) => setOptions(r.data)).catch(() => {}); }, [token]);

  // Gõ xong 400ms mới cập nhật q để không gọi API sau mỗi phím
  useEffect(() => {
    const timer = setTimeout(() => { setQ(search.trim()); setPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true; // bỏ kết quả cũ nếu người dùng đã đổi bộ lọc
    examApi.list(token, { q, ...filters, page, limit: 12 }).then((r) => {
      if (active) { setExams(r.data); setPagination(r.pagination); }
    }).catch(() => {});
    return () => { active = false; };
  }, [token, q, filters, page]);

  const select = (key, label, items) => (
    <select className="filter-select" value={filters[key]} onChange={(e) => { setFilters({ ...filters, [key]: e.target.value }); setPage(1); }}>
      <option value="">{label}</option>
      {items.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );

  return (
    <section className="exam-list-page">
      <h1>Bắt đầu luyện đề</h1>
      <input className="exam-search-box" type="search" placeholder="Tìm đề thi theo tên (không cần gõ dấu)..." value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="filter-row">
        {select('subject', 'Tất cả môn', options.subjects.map((s) => [s._id, s.name]))}
        {select('year', 'Tất cả năm', options.years.map((y) => [y, y]))}
        {select('difficulty', 'Mọi độ khó', Object.entries(DIFFICULTY_LABELS))}
      </div>
      {pagination && <p className="muted">{pagination.total} đề thi</p>}
      <div className="exam-grid">
        {exams.map((e) => (
          <article className="exam-card" key={e._id}>
            <span className="exam-subject">{e.subject?.name}</span>
            <h3>{e.title}</h3>
            <div className="exam-card-meta">
              <span>{e.year}</span><span>{DIFFICULTY_LABELS[e.difficulty]}</span><span>{e.durationMinutes} phút</span><span>{e.attemptCount || 0} lượt làm</span>
            </div>
            <Link className="exam-stats-link" to={`/exams/${e._id}/stats`}>Thống kê đề này →</Link>
            {/* Nút làm bài (của Chính): đề có câu hỏi mới cho làm */}
            {e.questionCount > 0 ? (
              <Link className="button primary" to={token ? `/exam/${e._id}` : '/login'}>
                {token ? 'Bắt đầu làm bài →' : 'Đăng nhập để làm bài'}
              </Link>
            ) : (
              <button className="button secondary" disabled>Đề thi chưa có câu hỏi</button>
            )}
          </article>
        ))}
      </div>
      <Pager pagination={pagination} onPage={setPage} />
    </section>
  );
}
