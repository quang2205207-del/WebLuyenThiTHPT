
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { apiRequest } from "../api";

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

  // Bắt đầu hoặc tiếp tục bài thi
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

        submission.answers.forEach((item) => {
          saved[item.question] = item.selected;
        });

        const storageKey = `exam-${submission.id}`;

        try {
          const local = localStorage.getItem(storageKey);
          if (local) {
            Object.assign(saved, JSON.parse(local));
          }
        } catch {
          // Tiếp tục sử dụng đáp án từ server
        }

        setExam(data.exam);
        setQuestions(data.questions);
        setSubmissionId(submission.id);

        setAnswers(saved);
        answersRef.current = saved;

        const duration =
          new Date(submission.deadline).getTime() -
          new Date(submission.serverTime).getTime();

        deadlineRef.current = Date.now() + duration;

        setRemaining(
          Math.max(0, Math.ceil(duration / 1000))
        );
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    startExam();

    return () => {
      active = false;
    };
  }, [examId, token]);

  // Đồng hồ đếm ngược
  useEffect(() => {
    if (!submissionId) return;

    const timer = setInterval(() => {
      const seconds = Math.max(
        0,
        Math.ceil((deadlineRef.current - Date.now()) / 1000)
      );

      setRemaining(seconds);
    }, 1000);

    return () => clearInterval(timer);
  }, [submissionId]);

  // Chọn đáp án
  function selectAnswer(question, index) {
    if (submittingRef.current || remaining === 0) return;

    const id = question._id;
    const selected = answersRef.current[id] || [];

    const multiple = [
      "multiple",
      "multiple_choice",
      "multi",
      "multi_choice",
      "multiple_select",
    ].includes(question.type);

    let next;

    if (multiple) {
      next = selected.includes(index)
        ? selected.filter((item) => item !== index)
        : [...selected, index];
    } else {
      next = [index];
    }

    const updated = {
      ...answersRef.current,
      [id]: next,
    };

    answersRef.current = updated;
    setAnswers(updated);

    try {
      localStorage.setItem(
        `exam-${submissionId}`,
        JSON.stringify(updated)
      );

      setSaveStatus("Đã lưu trên thiết bị");
    } catch {
      setSaveStatus("Không thể lưu trên thiết bị");
    }
  }

  // Tự động lưu lên server mỗi 5 giây
  useEffect(() => {
    if (!submissionId) return;

    async function saveProgress() {
      if (
        submittingRef.current ||
        savingRef.current ||
        Date.now() >= deadlineRef.current
      ) return;

      savingRef.current = true;

      try {
        await apiRequest(
          `/submissions/${submissionId}/progress`,
          {
            token,
            method: "PUT",
            body: JSON.stringify({
              answers: answersRef.current,
            }),
          }
        );

        setSaveStatus("Đã lưu lên máy chủ");
      } catch {
        setSaveStatus("Chưa đồng bộ được với máy chủ");
      } finally {
        savingRef.current = false;
      }
    }

    const timer = setInterval(saveProgress, 5000);

    return () => clearInterval(timer);
  }, [submissionId, token]);

  // Nộp bài
  async function submitExam(auto = false) {
    if (!submissionId || submittingRef.current) return;

    if (!auto && !window.confirm("Bạn có chắc muốn nộp bài?")) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setError("");

    try {
      await apiRequest(
        `/submissions/${submissionId}/submit`,
        {
          token,
          method: "POST",
          body: JSON.stringify({
            answers: answersRef.current,
          }),
        }
      );

      localStorage.removeItem(`exam-${submissionId}`);

      navigate(`/exam-result/${submissionId}`);
    } catch (err) {
      if (err.code === "ALREADY_SUBMITTED") {
        navigate(`/exam-result/${submissionId}`);
        return;
      }

      setError(err.message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  // Tự động nộp khi hết giờ
  useEffect(() => {
    if (remaining === 0 && submissionId) {
      submitExam(true);
    }
  }, [remaining, submissionId]);

  function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return [hours, minutes, secs]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  }

  if (loading) return <p>Đang tải đề thi...</p>;

  if (!exam || questions.length === 0) {
    return <p>{error || "Không có câu hỏi."}</p>;
  }

  const question = questions[current];

  const answeredCount = questions.filter(
    (q) => answers[q._id]?.length > 0
  ).length;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2>{exam.title}</h2>

          <p>
            Đã trả lời: {answeredCount}/{questions.length} câu
          </p>

          <small style={{ color: "#16a34a" }}>
            {saveStatus}
          </small>
        </div>

        <div style={styles.timer}>
          {formatTime(remaining || 0)}
        </div>
      </div>

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      <div style={styles.layout}>
        <div style={styles.questionBox}>
          <h3>
            Câu {current + 1}: {question.content}
          </h3>

          {(question.images || []).map((image, index) => (
            <img
              key={index}
              src={image}
              alt="Hình minh họa câu hỏi"
              style={{ maxWidth: "100%", marginBottom: 15 }}
            />
          ))}

          {question.options.map((option, index) => {
            const selected =
              answers[question._id]?.includes(index);

            return (
              <button
                key={index}
                disabled={submitting || remaining === 0}
                onClick={() => selectAnswer(question, index)}
                style={{
                  ...styles.option,
                  background: selected ? "#dbeafe" : "#fff",
                  borderColor: selected ? "#2563eb" : "#ddd",
                  color: selected ? "#1d4ed8" : "#222",
                }}
              >
                {String.fromCharCode(65 + index)}. {option.text}

                {option.image && (
                  <img
                    src={option.image}
                    alt="Hình đáp án"
                    style={{ display: "block", maxWidth: "100%" }}
                  />
                )}
              </button>
            );
          })}

          <div style={styles.navigation}>
            <button
              style={styles.button}
              disabled={current === 0}
              onClick={() => setCurrent(current - 1)}
            >
              Câu trước
            </button>

            <button
              style={styles.button}
              disabled={current === questions.length - 1}
              onClick={() => setCurrent(current + 1)}
            >
              Câu tiếp theo
            </button>
          </div>
        </div>

        <div style={styles.sidebar}>
          <h3>Danh sách câu hỏi</h3>

          <div style={styles.questionGrid}>
            {questions.map((q, index) => (
              <button
                key={q._id}
                onClick={() => setCurrent(index)}
                style={{
                  ...styles.numberButton,
                  background: answers[q._id]?.length
                    ? "#16a34a"
                    : "#e5e7eb",
                  color: answers[q._id]?.length
                    ? "#fff"
                    : "#222",
                  border: current === index
                    ? "2px solid #2563eb"
                    : "2px solid transparent",
                }}
              >
                {index + 1}
              </button>
            ))}
          </div>

          <p style={{ color: "#16a34a" }}>
            ● Đã trả lời
          </p>

          <p style={{ color: "#64748b" }}>
            ● Chưa trả lời
          </p>

          <button
            style={styles.submitButton}
            disabled={submitting}
            onClick={() => submitExam()}
          >
            {submitting ? "Đang nộp bài..." : "Nộp bài thi"}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: 1200,
    margin: "30px auto",
    padding: 20,
    color: "#1e293b",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 15,
    background: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    border: "1px solid #ddd",
  },

  timer: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#dc2626",
    background: "#fee2e2",
    padding: "12px 20px",
    borderRadius: 10,
  },

  layout: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "flex-start",
    gap: 20,
  },

  questionBox: {
    flex: "3 1 320px",
    minWidth: 0,
    background: "#fff",
    border: "1px solid #ddd",
    borderRadius: 12,
    padding: 25,
  },

  sidebar: {
    flex: "1 1 220px",
    background: "#fff",
    border: "1px solid #ddd",
    borderRadius: 12,
    padding: 20,
  },

  option: {
    display: "block",
    width: "100%",
    padding: 15,
    margin: "12px 0",
    textAlign: "left",
    border: "2px solid #ddd",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 16,
  },

  navigation: {
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 25,
  },

  button: {
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "12px 20px",
    cursor: "pointer",
  },

  questionGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(5, 1fr)",
    gap: 8,
  },

  numberButton: {
    padding: 10,
    borderRadius: 6,
    cursor: "pointer",
  },

  submitButton: {
    width: "100%",
    background: "#dc2626",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: 14,
    marginTop: 15,
    fontSize: 16,
    fontWeight: "bold",
    cursor: "pointer",
  },
};
