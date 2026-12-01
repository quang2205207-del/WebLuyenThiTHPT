import { Link } from 'react-router-dom';
import { DIFFICULTY_LABELS } from '../utils/format';

export default function Recommendations({ items }) {
  if (!items.length) return null;
  return (
    <div className="reco-grid">
      {items.map((exam) => (
        <article className="reco-card" key={exam._id}>
          <div className="exam-card-top">
            <span className="exam-subject">{exam.subject?.name || 'Môn học'}</span>
            <span className={`exam-difficulty ${exam.difficulty || 'medium'}`}>
              {DIFFICULTY_LABELS[exam.difficulty] || 'Trung bình'}
            </span>
          </div>
          <h3>{exam.title}</h3>
          <p className="reco-reason">{exam.reason}</p>
          <div className="exam-card-meta">
            {exam.year && <span>{exam.year}</span>}
            <span>{exam.durationMinutes} phút</span>
            <span>{exam.questionCount || 0} câu</span>
          </div>
          {exam.subject?._id && (
            <Link className="exam-stats-link" to={`/exams?subject=${exam.subject._id}`}>
              Xem các đề môn này →
            </Link>
          )}
        </article>
      ))}
    </div>
  );
}
