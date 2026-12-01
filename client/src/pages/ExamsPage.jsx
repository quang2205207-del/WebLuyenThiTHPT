import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { examApi } from '../api';
import Pager from '../components/Pager';
import '../stats.css';

const PAGE_SIZE = 12;

const DIFFICULTY_LABELS = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Nâng cao',
};

const SORT_LABELS = {
  newest: 'Mới nhất',
  oldest: 'Cũ nhất',
  popular: 'Nhiều lượt làm nhất',
  year_desc: 'Năm giảm dần',
  year_asc: 'Năm tăng dần',
  title: 'Tên A → Z',
};

const FILTER_KEYS = ['subject', 'block', 'year', 'difficulty', 'sort'];

function formatDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes < 1)
    return 'Chưa có thời lượng';

  return minutes >= 60
    ? `${Math.floor(minutes / 60)} giờ${minutes % 60 ? ` ${minutes % 60} phút` : ''}`
    : `${minutes} phút`;
}

export default function ExamsPage() {
  const { token } = useAuth();
  // Toàn bộ bộ lọc nằm trên URL (?q=&subject=&year=...) nên F5 hoặc gửi link vẫn giữ nguyên kết quả.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const page = Math.max(parseInt(searchParams.get('page'), 10) || 1, 1);
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) || '']));
  const paramsKey = searchParams.toString();

  const [search, setSearch] = useState(query);
  const [options, setOptions] = useState({ subjects: [], blocks: [], years: [], difficulties: [], sorts: [] });
  const [exams, setExams] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Cập nhật URL; đổi bộ lọc thì quay về trang 1 (trừ khi chính là đổi trang)
  function updateParams(patch) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      Object.entries(patch).forEach(([key, value]) => {
        if (value) next.set(key, String(value));
        else next.delete(key);
      });
      if (!('page' in patch)) next.delete('page');
      return next;
    });
  }

  // Dữ liệu cho các ô lọc (môn, khối, năm, độ khó, sắp xếp)
  useEffect(() => {
    let active = true;
    examApi
      .filters(token)
      .then((response) => active && setOptions(response.data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token]);

  // Gõ xong 400ms mới tìm, tránh gọi API sau mỗi phím
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = search.trim();
      if (trimmed !== query) updateParams({ q: trimmed });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    examApi
      .list(token, { page, limit: PAGE_SIZE, q: query, ...filters, sort: filters.sort || 'newest' })
      .then((response) => {
        if (!active) return;

        setExams(response.data || []);
        setPagination(response.pagination || null);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.message ||
            'Không thể tải danh sách đề thi.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey, reloadKey, token]);

  function handleSearch(event) {
    event.preventDefault();
    updateParams({ q: search.trim() });
  }

  function resetFilters() {
    setSearch('');
    setSearchParams({});
  }

  const hasFilter = Boolean(query) || FILTER_KEYS.some((key) => key !== 'sort' && filters[key]);

  return (
    <section className="exam-list-page">

      <div className="exam-list-heading">
        <div>
          <div className="eyebrow">
            Kho đề luyện tập
          </div>

          <h1>Bắt đầu luyện đề</h1>

          <p className="muted">
            Chọn đề thi phù hợp để củng cố kiến thức
            và làm quen với thời gian phòng thi.
          </p>
        </div>

        <Link className="button secondary" to="/">
          ← Trang chủ
        </Link>
      </div>

      {/* Tìm kiếm đề thi */}
      <form
        className="exam-search"
        onSubmit={handleSearch}
      >
        <label className="exam-search-input">
          <span aria-hidden="true">⌕</span>

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Tìm đề thi theo tên..."
            aria-label="Tìm đề thi theo tên"
          />
        </label>

        <button
          className="button primary"
          type="submit"
        >
          Tìm đề
        </button>
      </form>

      <div className="filter-row">
        <select
          className="filter-select"
          value={filters.subject}
          onChange={(event) => updateParams({ subject: event.target.value })}
          aria-label="Lọc theo môn"
        >
          <option value="">Tất cả môn</option>
          {options.subjects.map((subject) => (
            <option key={subject._id} value={subject._id}>{subject.name}</option>
          ))}
        </select>

        <select
          className="filter-select"
          value={filters.block}
          onChange={(event) => updateParams({ block: event.target.value })}
          aria-label="Lọc theo khối thi"
        >
          <option value="">Tất cả khối</option>
          {options.blocks.map((block) => (
            <option key={block._id} value={block._id}>{block.code}</option>
          ))}
        </select>

        <select
          className="filter-select"
          value={filters.year}
          onChange={(event) => updateParams({ year: event.target.value })}
          aria-label="Lọc theo năm"
        >
          <option value="">Tất cả năm</option>
          {options.years.map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>

        <select
          className="filter-select"
          value={filters.difficulty}
          onChange={(event) => updateParams({ difficulty: event.target.value })}
          aria-label="Lọc theo độ khó"
        >
          <option value="">Mọi độ khó</option>
          {options.difficulties.map((item) => (
            <option key={item.value} value={item.value}>{DIFFICULTY_LABELS[item.value] || item.label}</option>
          ))}
        </select>

        <select
          className="filter-select"
          value={filters.sort}
          onChange={(event) => updateParams({ sort: event.target.value })}
          aria-label="Sắp xếp"
        >
          <option value="">Sắp xếp: Mới nhất</option>
          {options.sorts.filter((sort) => sort !== 'newest').map((sort) => (
            <option key={sort} value={sort}>{SORT_LABELS[sort] || sort}</option>
          ))}
        </select>

        {hasFilter && (
          <button className="button quiet" type="button" onClick={resetFilters}>Xóa bộ lọc</button>
        )}
      </div>

      <div className="exam-results-heading">
        <h2>{query ? `Kết quả cho “${query}”` : hasFilter ? 'Kết quả đã lọc' : 'Đề thi mới nhất'}</h2>
        {pagination && <span>{pagination.total} đề thi</span>}
      </div>

      {/* Thông báo lỗi */}
      {error && (
        <div
          className="notice error exam-notice"
          role="alert"
        >
          <span>{error}</span>

          <button
            className="button secondary small"
            type="button"
            onClick={() =>
              setReloadKey((key) => key + 1)
            }
          >
            Thử tải lại
          </button>
        </div>
      )}

      {/* Danh sách đề thi */}
      {loading ? (
        <div className="exam-state" role="status">
          Đang tải danh sách đề thi...
        </div>
      ) : !error && exams.length === 0 ? (
        <div className="exam-state">

          <span className="empty-icon">⌕</span>
          <h2>{hasFilter ? 'Chưa tìm thấy đề phù hợp' : 'Chưa có đề thi được xuất bản'}</h2>
          <p className="muted">
            {hasFilter ? 'Thử đổi từ khóa hoặc bỏ bớt bộ lọc.' : 'Đề thi mới sẽ xuất hiện tại đây khi được đăng tải.'}
          </p>
        </div>
      ) : (
        <div className="exam-grid">

          {exams.map((exam) => (
            <article
              className="exam-card"
              key={exam._id}
            >

              <div className="exam-card-top">

                <span className="exam-subject">
                  {exam.subject?.name || 'Môn học'}
                </span>

                <span
                  className={`exam-difficulty ${
                    exam.difficulty || 'medium'
                  }`}
                >
                  {DIFFICULTY_LABELS[exam.difficulty] ||
                    'Trung bình'}
                </span>

              </div>

              <h3>{exam.title}</h3>

              {exam.description && (
                <p className="exam-description">
                  {exam.description}
                </p>
              )}

              <div className="exam-card-meta">

          ))}

        </div>
      )}

      <Pager pagination={pagination} loading={loading} onPage={(next) => updateParams({ page: next })} />
    </section>
  );
}
