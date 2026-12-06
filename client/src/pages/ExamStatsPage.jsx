import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { statsApi } from '../api';
import { formatScore } from '../utils/format';
import '../stats.css';

// Thống kê 1 đề: tổng quan, phổ điểm (biểu đồ cột bằng div), thành tích của tôi
export default function ExamStatsPage() {
  const { id } = useParams(); // lấy :id từ URL /exams/:id/stats
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    statsApi.examStats(token, id).then((r) => setData(r.data)).catch((e) => setError(e.message));
  }, [token, id]);

  if (error) return <section className="stats-page"><p>{error}</p><Link to="/exams">← Kho đề</Link></section>;
  if (!data) return <section className="stats-page"><p>Đang tải...</p></section>;

  const { exam, summary, distribution, mine } = data;
  const max = Math.max(1, ...distribution.map((b) => b.count));

  return (
    <section className="stats-page">
      <Link to="/exams">← Kho đề</Link>
      <h1>{exam.title}</h1>
      <p className="muted">{exam.subject?.name} · {exam.questionCount} câu</p>
      <div className="stat-cards">
        {[['Lượt làm', summary.attempts], ['Số người làm', summary.participants], ['Điểm TB', formatScore(summary.avgScore)], ['Cao nhất', formatScore(summary.maxScore)]].map(([l, v]) => (
          <div className="stat-card" key={l}><span className="stat-label">{l}</span><strong className="stat-value">{v}</strong></div>
        ))}
      </div>
      <div className="stats-card">
        <h2>Phổ điểm</h2>
        {distribution.map((b) => (
          <div className="bar-row" key={b.label}><span>{b.label}</span><div className="bar" style={{ width: `${(b.count / max) * 100}%` }} /><span>{b.count}</span></div>
        ))}
      </div>
      <div className="stats-card">
        <h2>Thành tích của bạn</h2>
        {mine.attempts ? <p>Đã làm {mine.attempts} lần · Điểm tốt nhất {formatScore(mine.bestScore)} · Hạng #{mine.rank} / {summary.participants} người</p> : <p className="muted">Bạn chưa làm đề này.</p>}
      </div>
    </section>
  );
}
