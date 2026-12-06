import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { apiRequest } from "../api";
import Pager from "../components/Pager";
import { DIFFICULTY_LABELS } from "../utils/format";
import "../stats.css";

const PAGE_SIZE = 12;

function formatDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes < 1) return "Chưa có thời lượng";
  return minutes >= 60
    ? `${Math.floor(minutes / 60)} giờ${minutes % 60 ? ` ${minutes % 60} phút` : ""}`
    : `${minutes} phút`;
}

export default function ExamsPage() {
  const { token } = useAuth();
  const [options, setOptions] = useState({
    subjects: [],
    years: [],
    difficulties: [],
  });
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({
    subject: "",
    year: "",
    difficulty: "",
  });
  const [page, setPage] = useState(1);
  const [exams, setExams] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    apiRequest("/exams/filters", { token })
      .then((response) => {
        if (active) setOptions(response.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.message || "Không thể tải bộ lọc đề thi.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [token, reloadKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
      sort: "newest",
    });
    if (query) params.set("q", query);
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });

    apiRequest(`/exams?${params.toString()}`, { token })
      .then((response) => {
        if (!active) return;
        setExams(response.data || []);
        setPagination(response.pagination || null);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || "Không thể tải danh sách đề thi.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, query, filters, reloadKey, token]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  function updateFilter(key, value) {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="exam-list-page">
      <div className="exam-list-heading">
        <div>
          <div className="eyebrow">Kho đề luyện tập</div>
          <h1>Bắt đầu luyện đề</h1>
          <p className="muted">
            Chọn đề thi phù hợp để củng cố kiến thức và làm quen với thời gian
            phòng thi.
          </p>
        </div>
        <Link className="button secondary" to="/">
          ← Trang chủ
        </Link>
      </div>

      <form className="exam-search" onSubmit={handleSearch}>
        <label className="exam-search-input">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm đề thi theo tên (không cần gõ dấu)..."
            aria-label="Tìm đề thi theo tên"
          />
        </label>
        <button className="button primary" type="submit">
          Tìm đề
        </button>
      </form>

      <div className="filter-row">
        <select
          className="filter-select"
          value={filters.subject}
          onChange={(event) => updateFilter("subject", event.target.value)}
          aria-label="Lọc theo môn học"
        >
          <option value="">Tất cả môn</option>
          {options.subjects.map((subject) => (
            <option key={subject._id} value={subject._id}>
              {subject.name}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.year}
          onChange={(event) => updateFilter("year", event.target.value)}
          aria-label="Lọc theo năm"
        >
          <option value="">Tất cả năm</option>
          {options.years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.difficulty}
          onChange={(event) => updateFilter("difficulty", event.target.value)}
          aria-label="Lọc theo độ khó"
        >
          <option value="">Mọi độ khó</option>
          {options.difficulties.map((difficulty) => (
            <option key={difficulty.value} value={difficulty.value}>
              {DIFFICULTY_LABELS[difficulty.value] || difficulty.label}
            </option>
          ))}
        </select>
      </div>

      <div className="exam-results-heading">
        <h2>{query ? `Kết quả cho “${query}”` : "Đề thi mới nhất"}</h2>
        {pagination && <span>{pagination.total} đề thi</span>}
      </div>

      {error && (
        <div className="notice error exam-notice" role="alert">
          <span>{error}</span>
          <button
            className="button secondary small"
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Thử tải lại
          </button>
        </div>
      )}

      {loading ? (
        <div className="exam-state" role="status">
          Đang tải danh sách đề thi...
        </div>
      ) : !error && exams.length === 0 ? (
        <div className="exam-state">
          <span className="empty-icon">⌕</span>
          <h2>
            {query ? "Chưa tìm thấy đề phù hợp" : "Chưa có đề thi phù hợp"}
          </h2>
          <p className="muted">
            Thử từ khóa hoặc bộ lọc khác để tìm đề thi.
          </p>
        </div>
      ) : (
        <div className="exam-grid">
          {exams.map((exam) => (
            <article className="exam-card" key={exam._id}>
              <div className="exam-card-top">
                <span className="exam-subject">
                  {exam.subject?.name || "Môn học"}
                </span>
                <span
                  className={`exam-difficulty ${exam.difficulty || "medium"}`}
                >
                  {DIFFICULTY_LABELS[exam.difficulty] || "Trung bình"}
                </span>
              </div>
              <h3>
                <Link
                  to={`/exam/${exam._id}`}
                  className="exam-title-link"
                >
                  {exam.title}
                </Link>
              </h3>
              {exam.description && (
                <p className="exam-description">{exam.description}</p>
              )}
              <div className="exam-card-meta">
                {exam.year && <span>{exam.year}</span>}
                <span>{formatDuration(exam.durationMinutes)}</span>
                <span>{exam.questionCount || 0} câu hỏi</span>
                <span>{exam.attemptCount || 0} lượt làm</span>
              </div>
              <Link
                className="exam-stats-link"
                to={`/exams/${exam._id}/stats`}
              >
                Thống kê đề này →
              </Link>
              {exam.questionCount > 0 ? (
                <Link
                  className="button primary"
                  to={token ? `/exam/${exam._id}` : "/login"}
                >
                  {token ? "Bắt đầu làm bài →" : "Đăng nhập để làm bài"}
                </Link>
              ) : (
                <button className="button secondary" disabled>
                  Đề thi chưa có câu hỏi
                </button>
              )}
            </article>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <Pager pagination={pagination} onPage={setPage} />
      )}
    </section>
  );
}
