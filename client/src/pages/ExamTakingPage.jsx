import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { apiRequest } from "../api";
import MathText from "../components/MathText";
import "../exam-taking.css";

const MULTIPLE_CHOICE_TYPES = [
  "multiple",
  "multiple_choice",
  "multi",
  "multi_choice",
  "multiple_select",
];

function isAnswered(question, answer) {
  if (question.type === "true_false") {
    return (
      Array.isArray(answer) &&
      (question.statements || []).length > 0 &&
      answer.length === (question.statements || []).length &&
      answer.every(
        (value, index) => index in answer && typeof value === "boolean",
      )
    );
  }

  if (question.type === "short_answer") {
    return typeof answer === "string" && answer.trim().length > 0;
  }

  return Array.isArray(answer) && answer.length > 0;
}

function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return [hours, minutes, secs]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function questionTypeLabel(type) {
  if (type === "true_false") return "Đúng / Sai";
  if (type === "short_answer") return "Trả lời ngắn";
  if (MULTIPLE_CHOICE_TYPES.includes(type)) return "Chọn nhiều đáp án";
  return "Trắc nghiệm";
}

export default function ExamTakingPage() {
  const { examId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [submissionId, setSubmissionId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [remaining, setRemaining] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [saveStatus, setSaveStatus] = useState("");

  const deadlineRef = useRef(0);
  const answersRef = useRef({});
  const submittingRef = useRef(false);
  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function startExam() {
      try {
        const response = await apiRequest("/submissions/start", {
          token,
          method: "POST",
          body: JSON.stringify({ examId }),
        });

        if (!active) return;

        const data = response.data;
        const submission = data.submission;
        const saved = {};

        (submission.answers || []).forEach((item) => {
          saved[item.question] = item.selected;
        });

        try {
          const local = localStorage.getItem(`exam-${submission.id}`);
          if (local) Object.assign(saved, JSON.parse(local));
        } catch {
          // Keep the answers restored from the server.
        }

        setExam(data.exam);
        setQuestions(data.questions || []);
        setSubmissionId(submission.id);
        setAnswers(saved);
        answersRef.current = saved;

        const duration =
          new Date(submission.deadline).getTime() -
          new Date(submission.serverTime).getTime();

        deadlineRef.current = Date.now() + duration;
        setRemaining(Math.max(0, Math.ceil(duration / 1000)));
        setSaveStatus(
          Object.keys(saved).length ? "Đã khôi phục tiến độ" : "Sẵn sàng làm bài",
        );
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    startExam();

    return () => {
      active = false;
    };
  }, [examId, token]);

  useEffect(() => {
    if (!submissionId) return undefined;

    const timer = setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)));
    }, 1000);

    return () => clearInterval(timer);
  }, [submissionId]);

  function updateAnswer(questionId, answer) {
    if (submittingRef.current || remaining === 0) return;

    const updated = { ...answersRef.current, [questionId]: answer };
    answersRef.current = updated;
    setAnswers(updated);

    try {
      localStorage.setItem(`exam-${submissionId}`, JSON.stringify(updated));
      setSaveStatus("Đã lưu trên thiết bị");
    } catch {
      setSaveStatus("Không thể lưu trên thiết bị");
    }
  }

  function selectOption(question, index) {
    const selected = Array.isArray(answersRef.current[question._id])
      ? answersRef.current[question._id]
      : [];
    const multiple = MULTIPLE_CHOICE_TYPES.includes(question.type);
    const next = multiple
      ? selected.includes(index)
        ? selected.filter((item) => item !== index)
        : [...selected, index]
      : [index];

    updateAnswer(question._id, next);
  }

  function selectStatement(question, statementIndex, value) {
    const currentAnswer = Array.isArray(answersRef.current[question._id])
      ? answersRef.current[question._id]
      : [];
    const next = [...currentAnswer];
    next[statementIndex] = value;
    updateAnswer(question._id, next);
  }

  useEffect(() => {
    if (!submissionId) return undefined;

    async function saveProgress() {
      if (
        submittingRef.current ||
        savingRef.current ||
        Date.now() >= deadlineRef.current
      ) {
        return;
      }

      savingRef.current = true;

      try {
        await apiRequest(`/submissions/${submissionId}/progress`, {
          token,
          method: "PUT",
          body: JSON.stringify({ answers: answersRef.current }),
        });
        setSaveStatus("Đã đồng bộ lên máy chủ");
      } catch {
        setSaveStatus("Chưa đồng bộ được với máy chủ");
      } finally {
        savingRef.current = false;
      }
    }

    const timer = setInterval(saveProgress, 5000);
    return () => clearInterval(timer);
  }, [submissionId, token]);

  async function submitExam(auto = false) {
    if (!submissionId || submittingRef.current) return;

    const answeredCount = questions.filter((question) =>
      isAnswered(question, answersRef.current[question._id]),
    ).length;
    const unansweredCount = questions.length - answeredCount;

    if (
      !auto &&
      !window.confirm(
        unansweredCount
          ? `Bạn còn ${unansweredCount} câu chưa trả lời. Bạn vẫn muốn nộp bài chứ?`
          : "Bạn đã hoàn thành tất cả câu hỏi. Nộp bài ngay?",
      )
    ) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setError("");

    try {
      await apiRequest(`/submissions/${submissionId}/submit`, {
        token,
        method: "POST",
        body: JSON.stringify({ answers: answersRef.current }),
      });

      localStorage.removeItem(`exam-${submissionId}`);
      navigate(`/exam-result/${submissionId}`);
    } catch (requestError) {
      if (requestError.code === "ALREADY_SUBMITTED") {
        navigate(`/exam-result/${submissionId}`);
        return;
      }
      setError(requestError.message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (remaining === 0 && submissionId) submitExam(true);
  }, [remaining, submissionId]);

  if (loading) {
    return (
      <section className="exam-room-state" role="status">
        <span className="exam-room-spinner" aria-hidden="true" />
        <h1>Đang chuẩn bị phòng thi</h1>
        <p>Đề thi và tiến độ của bạn đang được tải.</p>
      </section>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <section className="exam-room-state">
        <span className="exam-room-state-icon" aria-hidden="true">
          !
        </span>
        <h1>Chưa thể bắt đầu bài thi</h1>
        <p>{error || "Đề thi hiện chưa có câu hỏi."}</p>
        <button
          className="button primary"
          type="button"
          onClick={() => navigate("/exams")}
        >
          Quay lại danh sách đề
        </button>
      </section>
    );
  }

  const question = questions[current];
  const answeredCount = questions.filter((item) =>
    isAnswered(item, answers[ item._id ]),
  ).length;
  const progress = Math.round((answeredCount / questions.length) * 100);
  const timeIsLow = remaining <= 300;
  const currentAnswer = answers[question._id];
  const isLocked = submitting || remaining === 0;

  return (
    <section className="exam-room">
      <header className="exam-room-header">
        <div className="exam-room-heading">
          <button
            className="exam-room-back"
            type="button"
            onClick={() => navigate("/exams")}
          >
            <span aria-hidden="true">←</span> Rời phòng thi
          </button>
          <h1>{exam.title}</h1>
          <p>
            {exam.subject?.name || "Đề thi"} <span aria-hidden="true">·</span>{" "}
            {questions.length} câu hỏi
            {exam.durationMinutes ? ` · ${exam.durationMinutes} phút` : ""}
          </p>
        </div>

        <div
          className={`exam-room-timer${timeIsLow ? " is-low" : ""}`}
          role="timer"
          aria-live="off"
          aria-label={`Thời gian còn lại ${formatTime(remaining ?? 0)}`}
        >
          <span className="exam-room-timer-icon" aria-hidden="true">
            ◷
          </span>
          <span>
            <small>Thời gian còn lại</small>
            <strong>{formatTime(remaining ?? 0)}</strong>
          </span>
        </div>
      </header>

      {error && (
        <div className="exam-room-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Đóng">
            ×
          </button>
        </div>
      )}

      <div className="exam-room-layout">
        <main className="exam-question-card">
          <div className="exam-question-meta">
            <span className="exam-question-index">
              Câu {current + 1} <span>/ {questions.length}</span>
            </span>
            <span className="exam-question-type">
              {questionTypeLabel(question.type)}
            </span>
          </div>

          <div className="exam-question-content">
            <MathText>{question.content}</MathText>
          </div>

          {(question.images || []).map((image, index) => (
            <img
              key={`${image}-${index}`}
              className="exam-question-image"
              src={image}
              alt={`Minh họa câu ${current + 1}`}
            />
          ))}

          {question.type === "true_false" ? (
            <div className="exam-statement-list">
              {(question.statements || []).map((statement, index) => {
                const selected = Array.isArray(currentAnswer)
                  ? currentAnswer[index]
                  : undefined;

                return (
                  <article
                    className="exam-statement"
                    key={`${statement.label || "statement"}-${index}`}
                  >
                    <p>
                      <strong>
                        {(statement.label || String.fromCharCode(97 + index))
                          .toUpperCase()}
                        .
                      </strong>{" "}
                      <MathText>{statement.content}</MathText>
                    </p>
                    <div className="exam-boolean-options">
                      {[true, false].map((value) => (
                        <button
                          key={String(value)}
                          className={
                            selected === value
                              ? "exam-boolean-option is-selected"
                              : "exam-boolean-option"
                          }
                          type="button"
                          disabled={isLocked}
                          aria-pressed={selected === value}
                          onClick={() =>
                            selectStatement(question, index, value)
                          }
                        >
                          <span aria-hidden="true">
                            {selected === value ? "●" : "○"}
                          </span>
                          {value ? "Đúng" : "Sai"}
                        </button>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : question.type === "short_answer" ? (
            <label className="exam-short-answer">
              <span>Đáp án của bạn</span>
              <input
                type="text"
                inputMode="decimal"
                value={typeof currentAnswer === "string" ? currentAnswer : ""}
                placeholder="Nhập câu trả lời..."
                disabled={isLocked}
                onChange={(event) =>
                  updateAnswer(question._id, event.target.value)
                }
              />
              <small>Kiểm tra kỹ đáp án trước khi chuyển câu.</small>
            </label>
          ) : (
            <div className="exam-option-list">
              {(question.options || []).map((option, index) => {
                const selected =
                  Array.isArray(currentAnswer) &&
                  currentAnswer.includes(index);

                return (
                  <button
                    key={`${option.text || "option"}-${index}`}
                    className={
                      selected ? "exam-option is-selected" : "exam-option"
                    }
                    type="button"
                    disabled={isLocked}
                    aria-pressed={selected}
                    onClick={() => selectOption(question, index)}
                  >
                    <span className="exam-option-letter">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="exam-option-content">
                      <MathText>{option.text}</MathText>
                      {option.image && (
                        <img src={option.image} alt="" />
                      )}
                    </span>
                    <span className="exam-option-check" aria-hidden="true">
                      {selected ? "✓" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <footer className="exam-question-navigation">
            <button
              className="button secondary"
              type="button"
              disabled={current === 0}
              onClick={() => setCurrent((value) => Math.max(0, value - 1))}
            >
              ← Câu trước
            </button>
            <span className="exam-navigation-hint">
              {current + 1} / {questions.length}
            </span>
            {current < questions.length - 1 ? (
              <button
                className="button primary"
                type="button"
                onClick={() =>
                  setCurrent((value) =>
                    Math.min(questions.length - 1, value + 1),
                  )
                }
              >
                Câu tiếp theo →
              </button>
            ) : (
              <button
                className="button primary"
                type="button"
                disabled={submitting}
                onClick={() => submitExam()}
              >
                {submitting ? "Đang nộp bài..." : "Hoàn thành bài thi"}
              </button>
            )}
          </footer>
        </main>

        <aside className="exam-progress-card">
          <div className="exam-progress-heading">
            <div>
              <h2>Tiến độ làm bài</h2>
              <p>{saveStatus || "Đáp án được lưu tự động"}</p>
            </div>
            <strong>{progress}%</strong>
          </div>

          <div
            className="exam-progress-track"
            role="progressbar"
            aria-label="Tiến độ trả lời"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={answeredCount}
          >
            <span style={{ width: `${progress}%` }} />
          </div>

          <p className="exam-progress-count">
            <strong>{answeredCount}</strong> / {questions.length} câu đã trả lời
          </p>

          <div className="exam-palette-heading">
            <h3>Danh sách câu</h3>
            <span>Chọn câu để chuyển nhanh</span>
          </div>

          <div className="exam-question-palette">
            {questions.map((item, index) => {
              const done = isAnswered(item, answers[item._id]);
              const state = [
                "exam-question-number",
                index === current ? "is-current" : "",
                done ? "is-answered" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <button
                  key={item._id}
                  className={state}
                  type="button"
                  aria-label={`Câu ${index + 1}${done ? ", đã trả lời" : ", chưa trả lời"}${index === current ? ", đang xem" : ""}`}
                  aria-current={index === current ? "step" : undefined}
                  onClick={() => setCurrent(index)}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>

          <div className="exam-palette-legend">
            <span><i className="is-answered" /> Đã trả lời</span>
            <span><i /> Chưa trả lời</span>
          </div>

          <div
            className={`exam-save-status${
              saveStatus.includes("Chưa") || saveStatus.includes("Không")
                ? " is-warning"
                : ""
            }`}
            role="status"
          >
            <span aria-hidden="true">
              {saveStatus.includes("Chưa") || saveStatus.includes("Không")
                ? "!"
                : "✓"}
            </span>
            {saveStatus || "Tự động lưu tiến độ"}
          </div>

          <button
            className="exam-submit-button"
            type="button"
            disabled={submitting}
            onClick={() => submitExam()}
          >
            {submitting ? "Đang nộp bài..." : "Nộp bài thi"}
          </button>
          <p className="exam-submit-hint">
            Bạn có thể xem lại các câu trước khi nộp.
          </p>
        </aside>
      </div>
    </section>
  );
}
