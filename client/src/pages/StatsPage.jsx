import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { statsApi } from '../api';
import ActivityHeatmap from '../components/ActivityHeatmap';
import Recommendations from '../components/Recommendations';
import { BarChart, LineChart } from '../components/StatsCharts';
import { formatScore, formatSeconds, formatShortDate } from '../utils/format';
import '../stats.css';

export default function StatsPage() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [activity, setActivity] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    // Tổng quan là bắt buộc; lịch hoạt động và gợi ý lỗi thì chỉ ẩn phần đó đi
    Promise.allSettled([
      statsApi.overview(token),
      statsApi.activity(token, { days: 84 }),
      statsApi.recommendations(token, { limit: 6 }),
    ]).then(([overview, act, reco]) => {
      if (!active) return;
      if (overview.status === 'rejected') {
        setError(overview.reason?.message || 'Không thể tải thống kê.');
      } else {
        setData(overview.value.data);
      }
      setActivity(act.status === 'fulfilled' ? act.value.data : null);
      setRecommendations(reco.status === 'fulfilled' ? reco.value.data || [] : []);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [token, reloadKey]);

  const heading = (
    <div className="exam-list-heading">
      <div>
        <div className="eyebrow">Tiến độ của bạn</div>
        <h1>Thống kê kết quả</h1>
        <p className="muted">Tổng quan điểm số, xu hướng gần đây và kết quả theo từng môn học.</p>
      </div>
      <Link className="button secondary" to="/leaderboard">Bảng xếp hạng →</Link>
    </div>
  );

  if (loading) {
    return (
      <section className="stats-page">
        {heading}
        <div className="exam-state" role="status">Đang tải thống kê...</div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="stats-page">
        {heading}
        <div className="notice error exam-notice" role="alert">
          <span>{error}</span>
          <button className="button secondary small" type="button" onClick={() => setReloadKey((key) => key + 1)}>
            Thử tải lại
          </button>
        </div>
      </section>
    );
  }

  if (!data || data.totalAttempts === 0) {
    return (
      <section className="stats-page">
        {heading}
        <div className="exam-state">
          <span className="empty-icon">✦</span>
          <h2>Chưa có dữ liệu thống kê</h2>
          <p className="muted">Hoàn thành một đề thi để xem điểm số và biểu đồ tiến bộ.</p>
          <Link className="button primary small" to="/exams">Chọn đề luyện tập</Link>
        </div>
        {recommendations.length > 0 && (
          <div className="stats-card">
            <h2>Gợi ý đề để bắt đầu</h2>
            <Recommendations items={recommendations} />
          </div>
        )}
      </section>
    );
  }

  const cards = [
    { label: 'Số lượt làm', value: data.totalAttempts, hint: 'Mỗi lần nộp bài tính một lượt' },
    { label: 'Số đề đã làm', value: data.distinctExams, hint: 'Đề khác nhau (làm lại không tính thêm)' },
    { label: 'Điểm trung bình', value: formatScore(data.avgScore), hint: 'Trên thang 10' },
    { label: 'Điểm cao nhất', value: formatScore(data.bestScore), hint: 'Lần làm tốt nhất' },
    { label: 'Tổng thời gian', value: formatSeconds(data.totalTimeSeconds), hint: 'Thời gian làm bài tích lũy' },
  ];

  const lineData = data.recent.map((item, index) => ({
    label: formatShortDate(item.submittedAt) || `#${index + 1}`,
    value: item.score,
    title: item.exam?.title,
  }));
  const barData = data.bySubject.map((item) => ({
    label: item.subject?.name || 'Khác',
    avg: item.avgScore,
    best: item.bestScore,
  }));

  return (
    <section className="stats-page">
      {heading}

      <div className="stat-cards">
        {cards.map((card) => (
          <div className="stat-card" key={card.label}>
            <span className="stat-label">{card.label}</span>
            <strong className="stat-value">{card.value}</strong>
            <span className="stat-hint">{card.hint}</span>
          </div>
        ))}
      </div>

      <div className="stats-card">
        <h2>Điểm {data.recent.length} lần làm gần nhất</h2>
        <LineChart data={lineData} />
      </div>

      {activity && (
        <div className="stats-card">
          <h2>Chuỗi ngày luyện tập</h2>
          <div className="streak-row">
            <div className="streak-item">
              <strong>🔥 {activity.currentStreak}</strong>
              <span>ngày liên tiếp hiện tại</span>
            </div>
            <div className="streak-item">
              <strong>🏆 {activity.longestStreak}</strong>
              <span>chuỗi dài nhất</span>
            </div>
            <div className="streak-item">
              <strong>📅 {activity.activeDays}</strong>
              <span>ngày đã luyện đề</span>
            </div>
          </div>
          <ActivityHeatmap days={activity.days} today={activity.today} windowDays={activity.windowDays} />
        </div>
      )}

      <div className="stats-card">
        <h2>Kết quả theo môn học</h2>
        <div className="chart-legend">
          <span><i className="legend-avg" /> Điểm trung bình</span>
          <span><i className="legend-best" /> Điểm cao nhất</span>
        </div>
        <BarChart data={barData} />
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Môn</th><th>Số lượt</th><th>Điểm TB</th><th>Cao nhất</th></tr>
            </thead>
            <tbody>
              {data.bySubject.map((item) => (
                <tr key={item.subject?.id || item.subject?.name}>
                  <td>{item.subject?.name || 'Khác'}</td>
                  <td>{item.attempts}</td>
                  <td>{formatScore(item.avgScore)}</td>
                  <td>{formatScore(item.bestScore)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {recommendations.length > 0 && (
        <div className="stats-card">
          <h2>Gợi ý đề nên làm tiếp</h2>
          <p className="muted reco-intro">Ưu tiên môn có điểm trung bình thấp và các môn bạn chưa thử.</p>
          <Recommendations items={recommendations} />
        </div>
      )}
    </section>
  );
}
