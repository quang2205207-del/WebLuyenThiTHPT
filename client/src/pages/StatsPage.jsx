import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { statsApi } from '../api';
import LineChart from '../components/LineChart';
import { formatScore, formatSeconds } from '../utils/format';
import '../stats.css';

// Trang thống kê cá nhân: tổng quan + biểu đồ điểm + streak + theo môn + gợi ý đề
export default function StatsPage() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [activity, setActivity] = useState(null);
  const [reco, setReco] = useState([]);

  useEffect(() => {
    // 3 API gọi song song cho nhanh
    Promise.all([statsApi.overview(token), statsApi.activity(token), statsApi.recommendations(token)])
      .then(([o, a, r]) => { setData(o.data); setActivity(a.data); setReco(r.data); })
      .catch(() => {});
  }, [token]);

  if (!data) return <section className="stats-page"><p>Đang tải...</p></section>;

  const cards = [
    ['Số lượt làm', data.totalAttempts], ['Số đề đã làm', data.distinctExams], ['Điểm trung bình', formatScore(data.avgScore)],
    ['Điểm cao nhất', formatScore(data.bestScore)], ['Tổng thời gian', formatSeconds(data.totalTimeSeconds)],
  ];

  return (
    <section className="stats-page">
      <h1>Thống kê kết quả</h1>
      <div className="stat-cards">
        {cards.map(([label, value]) => <div className="stat-card" key={label}><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong></div>)}
      </div>
      <div className="stats-card"><h2>Điểm các lần làm gần nhất</h2><LineChart data={data.recent.map((r) => r.score)} /></div>
      {activity && <div className="stats-card"><h2>Chuỗi ngày luyện tập</h2><p>🔥 Hiện tại: {activity.currentStreak} ngày · 🏆 Dài nhất: {activity.longestStreak} ngày · 📅 Tổng: {activity.activeDays} ngày</p></div>}
      <div className="stats-card table-scroll">
        <h2>Kết quả theo môn</h2>
        <table className="data-table">
          <thead><tr><th>Môn</th><th>Số lượt</th><th>Điểm TB</th><th>Cao nhất</th></tr></thead>
          <tbody>{data.bySubject.map((s) => <tr key={s.subject?.name}><td>{s.subject?.name}</td><td>{s.attempts}</td><td>{formatScore(s.avgScore)}</td><td>{formatScore(s.bestScore)}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="stats-card">
        <h2>Gợi ý đề nên làm tiếp</h2>
        <ul className="reco-list">{reco.map((e) => <li key={e._id}><strong>{e.title}</strong> — {e.reason}</li>)}</ul>
      </div>
    </section>
  );
}
