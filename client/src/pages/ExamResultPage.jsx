
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { apiRequest } from "../api";
import MathText from "../components/MathText";

export default function ExamResultPage() {
  const { submissionId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  // Lấy kết quả bài thi từ Backend
  useEffect(() => {
    let active = true;

    async function loadResult() {
      try {
        const response = await apiRequest(
          `/submissions/${submissionId}`,
          { token }
        );

        if (!active) return;

        if (response.data.status !== "graded") {
          setError("Bài thi chưa được chấm điểm.");
          return;
        }

        setData(response.data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadResult();

    return () => {
      active = false;
    };
  }, [submissionId, token]);

  // Chuyển thời gian sang phút và giây
  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${minutes} phút ${secs} giây`;
  }

  // Chuyển đáp án từ số sang chữ A, B, C, D
  function hasAnswer(answer) {
    if (typeof answer === "string") return answer.trim().length > 0;
    if (Array.isArray(answer)) {
      return answer.some((value) => value !== null && value !== undefined);
    }
    return false;
  }

  function formatChoiceAnswers(answers) {
    if (!Array.isArray(answers) || answers.length === 0) {
      return "Chưa trả lời";
    }

    return answers
      .map((index) => String.fromCharCode(65 + index))
      .join(", ");
  }

  if (loading) {
    return <p>Đang tải kết quả bài thi...</p>;
  }

  if (error || !data) {
    return (
      <div style={styles.container}>
        <p style={{ color: "red" }}>
          {error || "Không tìm thấy kết quả."}
        </p>

        <button
          style={styles.button}
          onClick={() => navigate("/exams")}
        >
          Quay về danh sách đề thi
        </button>
      </div>
    );
  }

  const { exam, submission, result, details } = data;

  // Lọc câu hỏi theo kết quả
  const filteredDetails = details.filter((item) => {
    if (filter === "correct") {
      return item.isCorrect;
    }

    if (filter === "wrong") {
      return !item.isCorrect && hasAnswer(item.selected);
    }

    if (filter === "unanswered") {
      return !hasAnswer(item.selected);
    }

    return true;
  });

  return (
    <div style={styles.container}>
      {/* Tổng quan kết quả */}
      <div style={styles.summary}>
        <div style={{ fontSize: 50 }}>🏆</div>

        <h1>KẾT QUẢ BÀI THI</h1>

        <h3>{exam?.title}</h3>

        <div style={styles.score}>
          {Number(result.score).toFixed(2)} / {result.scale}
        </div>

        <p style={{ color: "#16a34a", fontWeight: "bold" }}>
          Bài thi đã được chấm điểm
        </p>

        {submission.late && (
          <p style={{ color: "#dc2626" }}>
            Bài thi quá hạn, hệ thống chấm theo đáp án đã lưu.
          </p>
        )}

        <div style={styles.stats}>
          <div style={styles.statCard}>
            <h2 style={{ color: "#16a34a" }}>
              {result.correctCount}
            </h2>
            <p>Câu đúng</p>
          </div>

          <div style={styles.statCard}>
            <h2 style={{ color: "#dc2626" }}>
              {result.wrongCount}
            </h2>
            <p>Câu sai</p>
          </div>

          <div style={styles.statCard}>
            <h2 style={{ color: "#d97706" }}>
              {result.unansweredCount}
            </h2>
            <p>Bỏ trống</p>
          </div>

          <div style={styles.statCard}>
            <h2 style={{ color: "#2563eb" }}>
              {result.totalQuestions}
            </h2>
            <p>Tổng số câu</p>
          </div>
        </div>

        <p>
          Thời gian làm bài:{" "}
          <strong>
            {formatTime(submission.timeSpentSeconds)}
          </strong>
        </p>

        <p>
          Hệ số đạt được:{" "}
          <strong>
            {result.earnedWeight}/{result.totalWeight}
          </strong>
        </p>

        <div style={styles.progress}>
          <div
            style={{
              height: "100%",
              background: "#16a34a",
              width: `${
                result.totalQuestions
                  ? (result.correctCount / result.totalQuestions) * 100
                  : 0
              }%`,
            }}
          />
        </div>
      </div>

      {/* Bộ lọc câu hỏi */}
      <div style={styles.filterBox}>
        <h2>Chi tiết bài làm</h2>

        <div style={styles.filters}>
          {[
            ["all", "Tất cả"],
            ["correct", "Câu đúng"],
            ["wrong", "Câu sai"],
            ["unanswered", "Bỏ trống"],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              style={{
                ...styles.filterButton,
                background:
                  filter === value ? "#2563eb" : "#e5e7eb",
                color:
                  filter === value ? "#fff" : "#222",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Hiển thị từng câu hỏi */}
      {filteredDetails.length === 0 && (
        <p>Không có câu hỏi phù hợp.</p>
      )}

      {filteredDetails.map((item) => {
        const question = item.question;

        const unanswered = !hasAnswer(item.selected);

        const status = unanswered
          ? "Chưa trả lời"
          : item.isCorrect
            ? "Chính xác"
            : "Sai";

        const statusColor = unanswered
          ? "#d97706"
          : item.isCorrect
            ? "#16a34a"
            : "#dc2626";

        return (
          <div
            key={question._id}
            style={{
              ...styles.questionCard,
              borderLeft: `5px solid ${statusColor}`,
            }}
          >
            <div style={styles.questionHeader}>
              <h3>Câu {question.order}</h3>

              <strong style={{ color: statusColor }}>
                {status}
              </strong>
            </div>

            <h4><MathText>{question.content}</MathText></h4>

            {(question.images || []).map((image, index) => (
              <img
                key={index}
                src={image}
                alt="Hình câu hỏi"
                style={styles.image}
              />
            ))}

            {question.type === "true_false" ? (
              <div>
                {(question.statements || []).map((statement, index) => (
                  <div key={`${statement.label}-${index}`} style={styles.option}>
                    <strong>{statement.label?.toUpperCase() || String.fromCharCode(65 + index)}. </strong>
                    <MathText>{statement.content}</MathText>
                    <p>
                      Bạn chọn:{" "}
                      <strong style={{ color: statusColor }}>
                        {typeof item.selected?.[index] === "boolean"
                          ? item.selected[index] ? "Đúng" : "Sai"
                          : "Chưa trả lời"}
                      </strong>
                      {" · "}Đáp án đúng:{" "}
                      <strong style={{ color: "#16a34a" }}>
                        {item.correctAnswers[index] ? "Đúng" : "Sai"}
                      </strong>
                    </p>
                  </div>
                ))}
              </div>
            ) : question.type === "short_answer" ? (
              <div>
                <p>
                  Bạn trả lời:{" "}
                  <strong style={{ color: statusColor }}>
                    {hasAnswer(item.selected) ? item.selected : "Chưa trả lời"}
                  </strong>
                </p>
                <p>
                  Đáp án đúng:{" "}
                  <strong style={{ color: "#16a34a" }}>
                    {item.correctAnswers}
                  </strong>
                </p>
              </div>
            ) : (
              <div>
                {(question.options || []).map((option, index) => {
                  const isCorrect = item.correctAnswers.includes(index);
                  const isSelected = item.selected?.includes(index);
                  const background = isCorrect
                    ? "#dcfce7"
                    : isSelected
                      ? "#fee2e2"
                      : "#f8fafc";
                  const borderColor = isCorrect
                    ? "#16a34a"
                    : isSelected
                      ? "#dc2626"
                      : "#e2e8f0";

                  return (
                    <div
                      key={index}
                      style={{ ...styles.option, background, borderColor }}
                    >
                      {String.fromCharCode(65 + index)}.{" "}
                      <MathText>{option.text}</MathText>
                      {isCorrect && " ✓"}
                      {isSelected && " (Bạn chọn)"}
                      {option.image && (
                        <img
                          src={option.image}
                          alt="Hình đáp án"
                          style={styles.image}
                        />
                      )}
                    </div>
                  );
                })}
                <p>
                  Bạn chọn:{" "}
                  <strong style={{ color: statusColor }}>
                    {formatChoiceAnswers(item.selected)}
                  </strong>
                </p>
                <p>
                  Đáp án đúng:{" "}
                  <strong style={{ color: "#16a34a" }}>
                    {formatChoiceAnswers(item.correctAnswers)}
                  </strong>
                </p>
              </div>
            )}

            <p>
              Hệ số đạt được: {item.earned}/{item.weight}
            </p>

            <div style={styles.explanation}>
              <strong>💡 Lời giải chi tiết</strong>

              <p>
                {item.explanation || "Chưa có lời giải."}
              </p>

              {(item.explanationImages || []).map(
                (image, index) => (
                  <img
                    key={index}
                    src={image}
                    alt="Hình lời giải"
                    style={styles.image}
                  />
                )
              )}
            </div>
          </div>
        );
      })}

      <div style={styles.actions}>
        <button
          style={styles.button}
          onClick={() => navigate("/exams")}
        >
          Quay về danh sách đề thi
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: 1100,
    margin: "30px auto",
    padding: 20,
    color: "#1e293b",
  },

  summary: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 16,
    padding: 30,
    textAlign: "center",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },

  score: {
    fontSize: 52,
    fontWeight: "bold",
    color: "#2563eb",
    margin: "20px 0",
  },

  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
    gap: 15,
    margin: "25px 0",
  },

  statCard: {
    background: "#f1f5f9",
    borderRadius: 12,
    padding: 15,
  },

  progress: {
    height: 12,
    background: "#e5e7eb",
    borderRadius: 20,
    overflow: "hidden",
    marginTop: 20,
  },

  filterBox: {
    margin: "30px 0 20px",
  },

  filters: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
  },

  filterButton: {
    padding: "10px 18px",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: "bold",
  },

  questionCard: {
    background: "#fff",
    padding: 25,
    marginBottom: 20,
    borderRadius: 12,
    border: "1px solid #e2e8f0",
  },

  questionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },

  option: {
    padding: 12,
    border: "1px solid",
    borderRadius: 8,
    margin: "10px 0",
  },

  explanation: {
    background: "#eff6ff",
    borderRadius: 10,
    padding: 15,
    marginTop: 20,
    whiteSpace: "pre-wrap",
  },

  image: {
    display: "block",
    maxWidth: "100%",
    margin: "12px 0",
    borderRadius: 8,
  },

  actions: {
    textAlign: "center",
    marginTop: 30,
  },

  button: {
    background: "#2563eb",
    color: "#fff",
    padding: "14px 24px",
    border: "none",
    borderRadius: 8,
    fontSize: 16,
    cursor: "pointer",
  },
};
