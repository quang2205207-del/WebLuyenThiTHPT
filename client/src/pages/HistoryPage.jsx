import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { downloadHistoryCsv, examApi, statsApi } from '../api';
import Pager from '../components/Pager';
import { DIFFICULTY_LABELS, formatDateTime, formatScore, formatSeconds, scoreTone } from '../utils/format';
import '../stats.css';

const PAGE_SIZE = 10;
const EMPTY_FILTERS = { subject: '', from: '', to: '', sort: 'newest' };

export default function HistoryPage() {
  const { token } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    let active = true;
    examApi
      .filters(token)
      .then((response) => active && setSubjects(response.data.subjects || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    statsApi
      .history(token, { ...filters, page, limit: PAGE_SIZE })
      .then((response) => {
        if (!active) return;
        setItems(response.data || []);
        setPagination(response.pagination || null);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Không thể tải lịch sử làm bài.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, filters, page, reloadKey]);

  function changeFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }

  async function handleExport() {
    setExporting(true);
    setExportError('');
    try {
      const blob = await downloadHistoryCsv(token, filters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'lich-su-lam-bai.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setExportError(requestError.message || 'Không thể xuất file.');
    } finally {
      setExporting(false);
    }
  }

  const hasFilter = Boolean(filters.subject || filters.from || filters.to);
  const dateRangeInvalid = Boolean(filters.from && filters.to && filters.from > filters.to);

  return (
    <section className="stats-page">
      <div className="exam-list-heading">
        <div>
          <div className="eyebrow">Hành trình luyện đề</div>
          <h1>Lịch sử làm bài</h1>
          <p className="muted">Xem lại mọi lần bạn đã nộp bài, lọc theo môn học hoặc khoảng ngày.</p>
        </div>
        <Link className="button secondary" to="/stats">Xem thống kê →</Link>
      </div>

      <div className="filter-row">
        <select
          className="filter-select"
          value={filters.subject}
          onChange={(event) => changeFilter('subject', event.target.value)}
          aria-label="Lọc theo môn"
        >
          <option value="">Tất cả môn</option>
          {subjects.map((subject) => (
            <option key={subject._id} value={subject._id}>{subject.name}</option>
          ))}
        </select>

        <label className="filter-date">
          <span>Từ ngày</span>
          <input type="date" value={filters.from} onChange={(event) => changeFilter('from', event.target.value)} />
        </label>
        <label className="filter-date">
          <span>Đến ngày</span>
          <input type="date" value={filters.to} onChange={(event) => changeFilter('to', event.target.value)} />
        </label>

        <select
          className="filter-select"
          value={filters.sort}
          onChange={(event) => changeFilter('sort', event.target.value)}
          aria-label="Sắp xếp"
        >
          <option value="newest">Mới nhất</option>
          <option value="oldest">Cũ nhất</option>
          <option value="score">Điểm cao nhất</option>
        </select>

        {hasFilter && (
          <button
            className="button quiet"
            type="button"
            onClick={() => {
              setFilters(EMPTY_FILTERS);
              setPage(1);
            }}
          >
            Xóa bộ lọc
          </button>
        )}
      </div>
      {dateRangeInvalid && <p className="filter-warning">“Từ ngày” đang sau “Đến ngày” nên sẽ không có kết quả.</p>}

      <div className="exam-results-heading">
        <h2>{hasFilter ? 'Kết quả đã lọc' : 'Tất cả lần làm bài'}</h2>
        <div className="results-actions">
          {pagination && <span>{pagination.total} lần làm</span>}
          <button
            className="button secondary small"
            type="button"
            onClick={handleExport}
            disabled={exporting || !pagination || pagination.total === 0}
          >
            {exporting ? 'Đang xuất...' : '⬇ Xuất CSV'}
          </button>
        </div>
      </div>
      {exportError && <p className="filter-warning" role="alert">{exportError}</p>}

      {error && (
        <div className="notice error exam-notice" role="alert">
          <span>{error}</span>
          <button className="button secondary small" type="button" onClick={() => setReloadKey((key) => key + 1)}>
            Thử tải lại
          </button>
        </div>
      )}

      {loading ? (
        <div className="exam-state" role="status">Đang tải lịch sử...</div>
      ) : !error && items.length === 0 ? (
        <div className="exam-state">
          <span className="empty-icon">✎</span>
          <h2>{hasFilter ? 'Không có bài làm nào phù hợp' : 'Bạn chưa làm bài nào'}</h2>
          <p className="muted">
            {hasFilter ? 'Thử bỏ bớt bộ lọc.' : 'Hãy làm một đề thi, kết quả sẽ xuất hiện ở đây.'}
          </p>
          {!hasFilter && <Link className="button primary small" to="/exams">Chọn đề luyện tập</Link>}
        </div>
      ) : (
        <div className="stats-card table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Đề thi</th>
                <th>Môn</th>
                <th>Điểm</th>
                <th>Đúng / Tổng</th>
                <th>Thời gian làm</th>
                <th>Nộp lúc</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="cell-title">{item.exam ? item.exam.title : 'Đề thi đã bị xóa'}</div>
                    {item.exam && (
                      <div className="cell-sub">
                        {[item.exam.year, DIFFICULTY_LABELS[item.exam.difficulty]].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </td>
                  <td>{item.subject?.name || '—'}</td>
                  <td>
                    <span className={`score-badge ${scoreTone(item.score)}`}>{formatScore(item.score)}</span>
                    {item.late && <span className="late-tag">Nộp trễ</span>}
                  </td>
                  <td>{item.correctCount ?? 0} / {item.totalQuestions ?? 0}</td>
                  <td>{formatSeconds(item.timeSpentSeconds)}</td>
                  <td>{formatDateTime(item.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pager pagination={pagination} loading={loading} onPage={setPage} />
    </section>
  );
}
