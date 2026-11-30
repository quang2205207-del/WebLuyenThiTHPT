import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { examApi, statsApi } from '../api';
import { formatScore, formatSeconds } from '../utils/format';
import '../stats.css';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function LeaderboardPage() {
  const { token, user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [subject, setSubject] = useState('');
  const [exam, setExam] = useState('');
  const [minExams, setMinExams] = useState('1');
  const [rows, setRows] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const myId = user ? String(user._id || user.id) : '';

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

  // Danh sách đề để chọn, phụ thuộc môn đang chọn
  useEffect(() => {
    let active = true;
    examApi
      .list(token, { subject, limit: 50, sort: 'title' })
      .then((response) => active && setExams(response.data || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, subject]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    statsApi
      .leaderboard(token, { subject, exam, minExams: exam ? '' : minExams, limit: 20 })
      .then((response) => active && setRows(response.data || []))
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Không thể tải bảng xếp hạng.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, subject, exam, minExams, reloadKey]);

  // Hạng của bạn (kể cả khi nằm ngoài top 20)
  useEffect(() => {
    let active = true;
    statsApi
      .myRank(token, { subject, exam, minExams: exam ? '' : minExams })
      .then((response) => active && setMyRank(response.data))
      .catch(() => active && setMyRank(null));
    return () => {
      active = false;
    };
  }, [token, subject, exam, minExams, reloadKey]);

  return (
    <section className="stats-page">
      <div className="exam-list-heading">
        <div>
          <div className="eyebrow">Bảng vàng</div>
          <h1>Bảng xếp hạng</h1>
          <p className="muted">
            {exam
              ? 'Xếp theo lần làm tốt nhất của mỗi người trên đề này; cùng điểm thì ai làm nhanh hơn xếp trên.'
              : 'Xếp theo điểm trung bình các đề (mỗi đề lấy lần làm tốt nhất).'}
          </p>
        </div>
        <Link className="button secondary" to="/stats">← Thống kê của tôi</Link>
      </div>

      <div className="filter-row">
        <select
          className="filter-select"
          value={subject}
          onChange={(event) => {
            setSubject(event.target.value);
            setExam('');
          }}
          aria-label="Lọc theo môn"
        >
          <option value="">Tất cả môn</option>
          {subjects.map((item) => (
            <option key={item._id} value={item._id}>{item.name}</option>
          ))}
        </select>

        <select
          className="filter-select filter-select-wide"
          value={exam}
          onChange={(event) => setExam(event.target.value)}
          aria-label="Chọn đề"
        >
          <option value="">Điểm trung bình các đề</option>
          {exams.map((item) => (
            <option key={item._id} value={item._id}>{item.title}</option>
          ))}
        </select>

        {!exam && (
          <select
            className="filter-select"
            value={minExams}
            onChange={(event) => setMinExams(event.target.value)}
            aria-label="Số đề tối thiểu"
          >
            <option value="1">Từ 1 đề trở lên</option>
            <option value="2">Từ 2 đề trở lên</option>
            <option value="3">Từ 3 đề trở lên</option>
            <option value="5">Từ 5 đề trở lên</option>
          </select>
        )}
      </div>

      {myRank && (
        <div className="my-rank-banner">
          {myRank.rank ? (
            <>
              <strong>Hạng của bạn: #{myRank.rank}</strong>
              <span>
                trong {myRank.total} người · {exam ? 'Điểm' : 'Điểm TB'} {formatScore(myRank.score)}
                {!exam && ` · ${myRank.examsTaken} đề`}
              </span>
            </>
          ) : (
            <span>Bạn chưa có tên trong bảng xếp hạng này. Hãy làm một đề để lên bảng!</span>
          )}
        </div>
      )}

      {error && (
        <div className="notice error exam-notice" role="alert">
          <span>{error}</span>
          <button className="button secondary small" type="button" onClick={() => setReloadKey((key) => key + 1)}>
            Thử tải lại
          </button>
        </div>
      )}

      {loading ? (
        <div className="exam-state" role="status">Đang tải bảng xếp hạng...</div>
      ) : !error && rows.length === 0 ? (
        <div className="exam-state">
          <span className="empty-icon">♛</span>
          <h2>Chưa có dữ liệu xếp hạng</h2>
          <p className="muted">Bảng xếp hạng sẽ xuất hiện khi có người nộp bài.</p>
        </div>
      ) : (
        <div className="stats-card table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th className="col-rank">Hạng</th>
                <th>Học viên</th>
                <th>{exam ? 'Điểm' : 'Điểm TB'}</th>
                {!exam && <th>Số đề</th>}
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isMe = String(row.user?.id) === myId;
                return (
                  <tr key={row.user?.id || row.rank} className={isMe ? 'row-me' : ''}>
                    <td className="col-rank">{MEDALS[row.rank - 1] || row.rank}</td>
                    <td>
                      <div className="lb-user">
                        <span className="lb-avatar">{(row.user?.name || '?').trim().charAt(0).toUpperCase()}</span>
                        <span>{row.user?.name || 'Ẩn danh'}</span>
                        {isMe && <span className="me-tag">Bạn</span>}
                      </div>
                    </td>
                    <td><strong>{formatScore(row.score)}</strong></td>
                    {!exam && <td>{row.examsTaken}</td>}
                    <td>{formatSeconds(row.timeSpentSeconds)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
