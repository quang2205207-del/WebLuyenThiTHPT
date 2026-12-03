import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { apiRequest } from "../api";
import MathText from "../components/MathText";

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function TakeExamPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let active = true;

    apiRequest("/submissions/start", {
      method: "POST",
      token,
      body: JSON.stringify({ examId: id }),
    })
      .then((res) => {
        if (!active) return;

        const result = res.data;
        setData(result);

        const saved = {};
        (result.submission.answers || []).forEach((item) => {
          saved[item.question] = item.selected;
        });

        setAnswers(saved);
        setRemaining(result.submission.remainingSeconds || 0);
      })
      .catch((err) => {
        if (active) setError(err.message || "Không thể bắt đầu bài thi.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, token]);

  useEffect(() => {
    if (!data) return;

    const timer = setInterval(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [data]);

  // Tự động lưu đáp án lên máy chủ
  useEffect(() => {
    if (!data) return;

    const timeout = setTimeout(() => {
      setSaving(true);

      apiRequest(`/submissions/${data.submission.id}/progress`, {
        method: "PUT",
        token,
        body: JSON.stringify({ answers }),
      })
        .catch((err) => console.error("Không thể lưu đáp án:", err))
        .finally(() => setSaving(false));
    }, 700);

    return () => clearTimeout(timeout);
  }, [answers, data, token]);

  function updateAnswer(questionId, value) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  }

  if (loading) {
    return <div className="take-state">Đang chuẩn bị phòng thi...</div>;
  }

  if (error) {
    return (
      <div className="take-state">
        <h2>Không thể vào phòng thi</h2>
        <p>{error}</p>
        <button onClick={() => navigate("/exams")}>
          Quay lại danh sách đề
        </button>
      </div>
    );
  }

  async function handleSubmit() {
    const confirmed = window.confirm(
      `Bạn đã trả lời ${answeredCount}/${questions.length} câu hỏi.\nBạn có chắc chắn muốn nộp bài không?`,
    );

    if (!confirmed) return;

    setSubmitting(true);
    setSubmitError("");

    try {
      await apiRequest(`/submissions/${data.submission.id}/submit`, {
        method: "POST",
        token,
        body: JSON.stringify({ answers }),
      });

      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message || "Không thể nộp bài. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!data) return null;

  if (submitted) {
    return (
      <div className="take-state">
        <h2>Đã nộp bài thành công!</h2>
        <p>Bài làm của bạn đã được gửi lên hệ thống.</p>
        <button className="take-primary" onClick={() => navigate("/exams")}>
          Quay lại danh sách đề thi
        </button>
      </div>
    );
  }

  const { exam, questions } = data;
  const question = questions[current];
  const selected = answers[question._id];
  const answeredCount = questions.filter((q) => {
    const value = answers[q._id];

    if (q.type === "true_false") {
      return (
        Array.isArray(value) &&
        value.length === 4 &&
        value.every((v) => typeof v === "boolean")
      );
    }

    if (q.type === "short_answer") {
      return typeof value === "string" && value.trim() !== "";
    }

    return Array.isArray(value) && value.length > 0;
  }).length;

  return (
    <div className="take-page">
      <style>{`
        .take-page {
          max-width: 1200px;
          margin: 25px auto;
          color: var(--text, #243047);
        }
        .take-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
          padding: 22px 26px;
          border-radius: 18px;
          background: var(--card, #fff);
          border: 1px solid var(--border, #e5e9f0);
          margin-bottom: 20px;
        }
        .take-header h1 { margin: 0 0 6px; font-size: 22px; }
        .take-header p { margin: 0; opacity: .7; }
        .take-clock {
          padding: 12px 20px;
          border-radius: 12px;
          background: #fff2e9;
          color: #d65b24;
          font-size: 23px;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
        }
        .take-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 260px;
          gap: 20px;
        }
        .take-panel, .take-sidebar {
          background: var(--card, #fff);
          border: 1px solid var(--border, #e5e9f0);
          border-radius: 18px;
          padding: 24px;
        }
        .take-question-top {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: #64748b;
          margin-bottom: 20px;
        }
        .take-question {
          font-size: 19px;
          line-height: 1.7;
          white-space: pre-wrap;
          margin-bottom: 22px;
        }
        .take-options { display: grid; gap: 12px; }
        .take-option {
          display: flex;
          align-items: center;
          gap: 13px;
          text-align: left;
          padding: 15px;
          border: 1px solid var(--border, #dce2eb);
          border-radius: 12px;
          background: transparent;
          color: inherit;
          cursor: pointer;
          transition: .15s;
        }
        .take-option:hover { border-color: #6488e8; }
        .take-option.active {
          border: 2px solid #5478df;
          background: #edf2ff;
          color: #244aaf;
        }
        .take-option-letter {
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 9px;
          background: #edf0f5;
          font-weight: 700;
        }
        .take-option.active .take-option-letter {
          background: #5478df;
          color: white;
        }
        .take-statements { display: grid; gap: 14px; }
        .take-statement {
          padding: 16px;
          border: 1px solid var(--border, #e5e9f0);
          border-radius: 12px;
        }
        .take-statement p { margin: 0 0 12px; line-height: 1.6; }
        .take-boolean { display: flex; gap: 10px; }
        .take-boolean button {
          padding: 9px 18px;
          border: 1px solid var(--border, #dce2eb);
          border-radius: 9px;
          background: transparent;
          color: inherit;
          cursor: pointer;
        }
        .take-boolean button.active {
          background: #edf2ff;
          border-color: #5478df;
          color: #244aaf;
        }
        .take-short-input {
          width: 100%;
          max-width: 360px;
          padding: 14px;
          border: 1px solid var(--border, #dce2eb);
          border-radius: 10px;
          font-size: 17px;
          background: transparent;
          color: inherit;
        }
        .take-navigation {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-top: 28px;
        }
        .take-navigation button, .take-back {
          border: 0;
          border-radius: 10px;
          padding: 12px 20px;
          cursor: pointer;
          font-weight: 650;
        }
        .take-primary { background: #5478df; color: white; }
        .take-secondary { background: #edf0f5; color: #344054; }
        .take-sidebar h3 { margin-top: 0; }
        .take-progress {
          height: 8px;
          border-radius: 10px;
          background: #e9edf4;
          overflow: hidden;
          margin: 12px 0 8px;
        }
        .take-progress div {
          height: 100%;
          background: #5478df;
        }
        .take-number-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 9px;
          margin-top: 18px;
        }
        .take-number-grid button {
          aspect-ratio: 1;
          border: 1px solid var(--border, #dce2eb);
          border-radius: 9px;
          background: transparent;
          color: inherit;
          cursor: pointer;
        }
        .take-number-grid button.active {
          background: #5478df;
          color: white;
          border-color: #5478df;
        }
        .take-number-grid button.done {
          background: #e4f5eb;
          border-color: #8bc9a5;
          color: #237447;
        }
        .take-state {
          text-align: center;
          padding: 70px 20px;
        }
        @media(max-width: 760px) {
          .take-layout { grid-template-columns: 1fr; }
          .take-sidebar { order: -1; }
          .take-panel, .take-sidebar { padding: 17px; }
        }
          .take-submit {
  width: 100%;
  margin-top: 14px;
  padding: 13px 18px;
  border: none;
  border-radius: 10px;
  background: #16a34a;
  color: white;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
}

.take-submit:hover {
  background: #15803d;
}

.take-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
      `}</style>

      <header className="take-header">
        <div>
          <h1>{exam.title}</h1>
          <p>
            {exam.questionCount} câu hỏi · {exam.durationMinutes} phút
          </p>
        </div>
        <div className="take-clock">{formatTime(remaining)}</div>
      </header>

      <div className="take-layout">
        <main className="take-panel">
          <div className="take-question-top">
            <strong>
              Câu {current + 1} / {questions.length}
            </strong>
            <span>
              {question.type === "true_false"
                ? "Đúng / Sai"
                : question.type === "short_answer"
                  ? "Trả lời ngắn"
                  : "Trắc nghiệm"}
            </span>
          </div>

          <div className="take-question">
            <MathText>{question.content}</MathText>
          </div>

          {question.images?.map((url, index) => (
            <img
              key={index}
              src={url}
              alt={`Hình câu hỏi ${current + 1}`}
              style={{ maxWidth: "100%", borderRadius: 12, marginBottom: 16 }}
            />
          ))}

          {question.type === "true_false" ? (
            <div className="take-statements">
              {(question.statements || []).map((statement, index) => (
                <div className="take-statement" key={statement.label}>
                  <p>
                    <strong>{statement.label.toUpperCase()}.</strong>{" "}
                    <MathText>{statement.content}</MathText>
                  </p>
                  <div className="take-boolean">
                    {[true, false].map((value) => (
                      <button
                        key={String(value)}
                        type="button"
                        className={selected?.[index] === value ? "active" : ""}
                        onClick={() => {
                          const next = Array.isArray(selected)
                            ? [...selected]
                            : [null, null, null, null];
                          next[index] = value;
                          updateAnswer(question._id, next);
                        }}
                      >
                        {value ? "Đúng" : "Sai"}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : question.type === "short_answer" ? (
            <input
              className="take-short-input"
              type="text"
              inputMode="decimal"
              placeholder="Nhập đáp án của bạn..."
              value={selected || ""}
              onChange={(event) =>
                updateAnswer(question._id, event.target.value)
              }
            />
          ) : (
            <div className="take-options">
              {(question.options || []).map((option, index) => (
                <button
                  type="button"
                  key={index}
                  className={`take-option ${selected?.includes(index) ? "active" : ""}`}
                  onClick={() => updateAnswer(question._id, [index])}
                >
                  <span className="take-option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span>
                    <MathText>{option.text}</MathText>
                    {option.image && (
                      <img
                        src={option.image}
                        alt=""
                        style={{
                          display: "block",
                          maxWidth: 180,
                          marginTop: 8,
                        }}
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="take-navigation">
            <button
              className="take-secondary"
              disabled={current === 0}
              onClick={() => setCurrent((v) => v - 1)}
            >
              ← Câu trước
            </button>
            <button
              className="take-primary"
              onClick={() =>
                setCurrent((v) => Math.min(questions.length - 1, v + 1))
              }
              disabled={current === questions.length - 1}
            >
              Câu tiếp theo →
            </button>
          </div>
        </main>

        <aside className="take-sidebar">
          <h3>Danh sách câu hỏi</h3>
          <p>
            Đã trả lời:{" "}
            <strong>
              {answeredCount}/{questions.length}
            </strong>
          </p>
          <div className="take-progress">
            <div
              style={{
                width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%`,
              }}
            />
          </div>
          <small>
            {saving ? "Đang lưu đáp án..." : "Đáp án được tự động lưu"}
          </small>

          <div className="take-number-grid">
            {questions.map((q, index) => {
              const value = answers[q._id];

              const done =
                q.type === "true_false"
                  ? Array.isArray(value) &&
                    value.length === 4 &&
                    value.every((v) => typeof v === "boolean")
                  : q.type === "short_answer"
                    ? typeof value === "string" && value.trim() !== ""
                    : Array.isArray(value) && value.length > 0;

              return (
                <button
                  key={q._id}
                  className={`${current === index ? "active" : ""} ${done ? "done" : ""}`}
                  onClick={() => setCurrent(index)}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>

          {submitError && (
            <p style={{ color: "#dc2626", marginTop: 15 }}>{submitError}</p>
          )}

          <button
            type="button"
            className="take-submit"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? "Đang nộp bài..." : "Nộp bài thi"}
          </button>
          <button
            className="take-back"
            style={{ width: "100%", marginTop: 22 }}
            onClick={() => navigate("/exams")}
          >
            ← Rời phòng thi
          </button>
        </aside>
      </div>
    </div>
  );
}
