import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { submissionApi } from '../api';
import { useAuth } from '../AuthContext';

function formatTime(seconds) {
  const safe = Math.max(0, seconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ExamTakePage() {
  const { id } = useParams();
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const deadlineRef = useRef(null);
  const hasSubmittedRef = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    submissionApi
      .start(token, id)
      .then((response) => {
        if (!active) return;
        const payload = response.data;
        if (payload.status === 'graded') {
          setResult(payload);
          return;
        }
        const restored = {};
        (payload.submission.answers || []).forEach((answer) => {
          restored[String(answer.question)] = Array.from(answer.selected || []);
        });
        setAnswers(restored);
        setData(payload);
        const serverTime = new Date(payload.submission.serverTime).getTime();
        const deadline = new Date(payload.submission.deadline).getTime();
        const networkOffset = Date.now() - serverTime;
        deadlineRef.current = deadline + networkOffset;
        setRemaining(Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Không thể bắt đầu bài thi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, id]);

  useEffect(() => {
    if (!data || result) return undefined;
    const timer = window.setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [data, result]);

  const answerArray = useMemo(
    () => Object.entries(answers).map(([question, selected]) => ({ question, selected })),
    [answers],
  );

  async function submitAnswers(answersToSubmit = answerArray) {
    if (!data || hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    setSubmitting(true);
    setError('');
    try {
      const response = await submissionApi.submit(token, data.submission.id, answersToSubmit);
      setResult(response.data);
    } catch (requestError) {
      hasSubmittedRef.current = false;
      setError(requestError.message || 'Không thể nộp bài.');
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (remaining === 0 && data && !result && !submitting) {
      submitAnswers(answerArray);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  async function saveAnswers(nextAnswers) {
    if (!data) return;
    const list = Object.entries(nextAnswers).map(([question, selected]) => ({ question, selected }));
    setSaving(true);
    try {
      await submissionApi.progress(token, data.submission.id, list);
    } catch (requestError) {
      if (requestError.code !== 'TIME_UP') {
        setError(requestError.message || 'Không thể lưu đáp án.');
      }
    } finally {
      setSaving(false);
    }
  }

  function chooseAnswer(questionId, optionIndex, isMultiple) {
    setAnswers((previous) => {
      const current = previous[String(questionId)] || [];
      let selected;
      if (isMultiple) {
        selected = current.includes(optionIndex)
          ? current.filter((index) => index !== optionIndex)
          : [...current, optionIndex].sort((a, b) => a - b);
      } else {
        selected = [optionIndex];
      }
      const next = { ...previous, [String(questionId)]: selected };
      saveAnswers(next);
      return next;
    });
  }

  if (loading) return <div className="exam-state" role="status">Đang chuẩn bị đề thi...</div>;

  if (error && !data) {
    return (
      <div className="exam-state">
        <h2>Không thể làm bài</h2>
        <p className="muted">{error}</p>
        <Link className="button secondary" to="/exams">← Quay lại danh sách</Link>
      </div>
    );
  }

  if (result) {
    const stats = result.result;
    return (
      <section className="exam-take-page">
        <div className="exam-take-heading">
          <div>
            <div className="eyebrow">Kết quả bài thi</div>
            <h1>{result.exam?.title || data?.exam?.title || 'Bài thi'}</h1>
          </div>
          <Link className="button secondary" to="/exams">← Danh sách đề</Link>
        </div>
        <div className="exam-result-summary">
          <div className="exam-score">{stats.score}<span>/10</span></div>
          <div className="exam-result-stats">
            <span>Đúng: <strong>{stats.correctCount}</strong></span>
            <span>Sai: <strong>{stats.wrongCount}</strong></span>
            <span>Chưa làm: <strong>{stats.unansweredCount}</strong></span>
          </div>
        </div>
        <div className="exam-question-list">
          {result.details.map((detail, index) => (
            <article className={`exam-question ${detail.isCorrect ? 'correct' : 'incorrect'}`} key={detail.question._id}>
              <h3>Câu {index + 1}</h3>
              <p>{detail.question.content}</p>
              <div className="exam-answer-review">
                {(detail.question.options || []).map((option, optionIndex) => (
                  <div
                    className={[
                      'exam-option',
                      detail.correctAnswers.includes(optionIndex) ? 'right-answer' : '',
                      detail.selected.includes(optionIndex) ? 'selected-answer' : '',
                    ].join(' ')}
                    key={optionIndex}
                  >
                    <strong>{String.fromCharCode(65 + optionIndex)}.</strong> {option.text}
                  </div>
                ))}
              </div>
              {detail.explanation && <p className="exam-explanation">Giải thích: {detail.explanation}</p>}
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section className="exam-take-page">
      <div className="exam-take-heading">
        <div>
          <div className="eyebrow">Đang làm bài</div>
          <h1>{data.exam.title}</h1>
          <p className="muted">{data.exam.questionCount} câu hỏi · Thời gian {data.exam.durationMinutes} phút</p>
        </div>
        <div className={`exam-timer ${remaining <= 300 ? 'warning' : ''}`}>
          <span>Thời gian còn lại</span>
          <strong>{formatTime(remaining)}</strong>
        </div>
      </div>

      {error && <div className="notice error" role="alert">{error}</div>}

      <div className="exam-question-list">
        {data.questions.map((question, index) => {
          const isMultiple = question.type === 'multiple_choice';
          const selected = answers[String(question._id)] || [];
          return (
            <article className="exam-question" key={question._id}>
              <h3>Câu {index + 1} <span>({question.weight} điểm)</span></h3>
              <p>{question.content}</p>
              {question.images?.map((image, imageIndex) => (
                <img className="exam-question-image" src={image} alt={`Hình minh họa câu ${index + 1}`} key={imageIndex} />
              ))}
              <div className="exam-options">
                {question.options.map((option, optionIndex) => (
                  <label className={`exam-option ${selected.includes(optionIndex) ? 'selected' : ''}`} key={optionIndex}>
                    <input
                      type={isMultiple ? 'checkbox' : 'radio'}
                      name={`question-${question._id}`}
                      checked={selected.includes(optionIndex)}
                      onChange={() => chooseAnswer(question._id, optionIndex, isMultiple)}
                    />
                    <strong>{String.fromCharCode(65 + optionIndex)}.</strong>
                    <span>{option.text}</span>
                  </label>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      <div className="exam-submit-bar">
        <span>{saving ? 'Đang lưu đáp án...' : `Đã chọn ${Object.values(answers).filter((items) => items.length).length}/${data.questions.length} câu`}</span>
        <button
          className="button primary"
          type="button"
          disabled={submitting}
          onClick={() => {
            if (window.confirm('Bạn có chắc muốn nộp bài ngay không?')) submitAnswers(answerArray);
          }}
        >
          {submitting ? 'Đang nộp bài...' : 'Nộp bài'}
        </button>
      </div>
    </section>
  );
}
