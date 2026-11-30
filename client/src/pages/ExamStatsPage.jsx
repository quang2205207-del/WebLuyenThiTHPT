import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { statsApi } from '../api';
import { HistogramChart } from '../components/StatsCharts';
import { DIFFICULTY_LABELS, formatScore, formatSeconds } from '../utils/format';
import '../stats.css';

export default function ExamStatsPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    statsApi
      .examStats(token, id)
      .then((response) => active && setData(response.data))
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Không thể tải thống kê đề thi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, id]);

  const back = <Link className="button secondary" to="/exams">← Kho đề</Link>;

  if (loading) return <section className="stats-page"><div className="exam-state" role="status">Đang tải...</div></section>;
  if (error) {
    return (
      <section className="stats-page">
        <div className="notice error exam-notice" role="alert"><span>{error}</span>{back}</div>
      </section>
    );
  }

  const { exam, summary, distribution, mine, hardestQuestions } = data;
  const cards = [
    { label: 'Lượt làm', value: summary.attempts },
    { label: 'Số người làm', value: summary.participants },
    { label: 'Điểm trung bình', value: formatScore(summary.avgScore) },
    { label: 'Cao nhất', value: formatScore(summary.maxScore) },
    { label: 'Thấp nhất', value: formatScore(summary.minScore) },
    { label: 'Thời gian TB', value: formatSeconds(summary.avgTimeSeconds) },
  ];

  return (
    <section className="stats-page">
      <div className="exam-list-heading">
        <div>
          <div className="eyebrow">{exam.subject?.name || 'Đề thi'}</div>
          <h1>{exam.title}</h1>
          <p className="muted">
            {[exam.year, DIFFICULTY_LABELS[exam.difficulty], `${exam.durationMinutes} phút`, `${exam.questionCount || 0} câu`]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        {back}
      </div>

      {summary.attempts === 0 ? (
        <div className="exam-state">
          <span className="empty-icon">✦</span>
          <h2>Chưa có ai làm đề này</h2>
          <p className="muted">Thống kê sẽ xuất hiện sau lần nộp bài đầu tiên.</p>
        </div>
      ) : (
        <>
          <div className="stat-cards stat-cards-6">
            {cards.map((card) => (
              <div className="stat-card" key={card.label}>
                <span className="stat-label">{card.label}</span>
                <strong className="stat-value">{card.value}</strong>
              </div>
            ))}
          </div>

          <div className="stats-card">
            <h2>Phổ điểm</h2>
            <HistogramChart data={distribution} />
          </div>
        </>
      )}

      <div className="stats-card">
        <h2>Thành tích của bạn trên đề này</h2>
        {mine.attempts === 0 ? (
          <p className="muted">Bạn chưa làm đề này.</p>
        ) : (
          <div className="streak-row">
            <div className="streak-item"><strong>{mine.attempts}</strong><span>lần đã làm</span></div>
            <div className="streak-item"><strong>{formatScore(mine.bestScore)}</strong><span>điểm tốt nhất</span></div>
            <div className="streak-item">
              <strong>{mine.rank ? `#${mine.rank}` : '—'}</strong>
              <span>hạng / {mine.participants} người</span>
            </div>
          </div>
        )}
      </div>

      {hardestQuestions && hardestQuestions.length > 0 && (
        <div className="stats-card">
          <h2>Câu hỏi sai nhiều nhất (dành cho quản trị)</h2>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr><th>Câu</th><th>Nội dung</th><th>Đúng</th><th>Sai</th><th>Bỏ trống</th><th>Tỉ lệ sai</th></tr>
              </thead>
              <tbody>
                {hardestQuestions.map((q) => (
                  <tr key={q.question}>
                    <td>{q.number}</td>
                    <td>{q.content}</td>
                    <td>{q.correct}</td>
                    <td>{q.wrong}</td>
                    <td>{q.skipped}</td>
                    <td><strong>{Math.round(q.missRate * 100)}%</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
