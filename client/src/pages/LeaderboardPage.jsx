import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { examApi, statsApi } from '../api';
import { formatScore, formatSeconds } from '../utils/format';
import '../stats.css';

// Bảng xếp hạng: theo điểm TB (mặc định) hoặc theo từng đề; kèm hạng của tôi
export default function LeaderboardPage() {
  const { token, user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [subject, setSubject] = useState('');
  const [exam, setExam] = useState('');
  const [rows, setRows] = useState([]);
  const [mine, setMine] = useState(null);

  useEffect(() => { examApi.filters(token).then((r) => setSubjects(r.data.subjects)).catch(() => {}); }, [token]);
  useEffect(() => { examApi.list(token, { subject, limit: 50 }).then((r) => setExams(r.data)).catch(() => {}); }, [token, subject]);
  useEffect(() => {
    statsApi.leaderboard(token, { subject, exam, limit: 20 }).then((r) => setRows(r.data)).catch(() => {});
    statsApi.myRank(token, { subject, exam }).then((r) => setMine(r.data)).catch(() => {});
  }, [token, subject, exam]);

  const myId = String(user?._id || user?.id);

  return (
    <section className="stats-page">
      <h1>Bảng xếp hạng</h1>
      <div className="filter-row">
        <select className="filter-select" value={subject} onChange={(e) => { setSubject(e.target.value); setExam(''); }}>
          <option value="">Tất cả môn</option>
          {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <select className="filter-select" value={exam} onChange={(e) => setExam(e.target.value)}>
          <option value="">Điểm trung bình các đề</option>
          {exams.map((e) => <option key={e._id} value={e._id}>{e.title}</option>)}
        </select>
      </div>
      {mine && <div className="my-rank-banner">{mine.rank ? `Hạng của bạn: #${mine.rank} / ${mine.total} người · Điểm ${formatScore(mine.score)}` : 'Bạn chưa có tên trong bảng này.'}</div>}
      <div className="stats-card table-scroll">
        <table className="data-table">
          <thead><tr><th>Hạng</th><th>Học viên</th><th>Điểm</th><th>Thời gian</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.rank} className={String(r.user?.id) === myId ? 'row-me' : ''}>
                <td>{r.rank}</td><td>{r.user?.name}</td><td><strong>{formatScore(r.score)}</strong></td><td>{formatSeconds(r.timeSpentSeconds)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
