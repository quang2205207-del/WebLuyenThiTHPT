import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { apiRequest } from "../api";
import MathText from "../components/MathText";

const QUESTION_TYPES = {
  single_choice: "Trắc nghiệm ABCD",
  multiple_choice: "Chọn nhiều đáp án",
  true_false: "Đúng / Sai",
  short_answer: "Trả lời ngắn",
};

function formatDuration(minutes) {
  if (!Number.isFinite(Number(minutes)) || Number(minutes) < 1) {
    return "Chưa có thời lượng";
  }

  const value = Number(minutes);

  return value >= 60
    ? `${Math.floor(value / 60)} giờ${value % 60 ? ` ${value % 60} phút` : ""}`
    : `${value} phút`;
}

export default function ExamDetailPage() {
  const { id } = useParams();
  const { token } = useAuth();

  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadExam() {
      setLoading(true);
      setError("");

      try {
        const response = await apiRequest(`/exams/${id}`, { token });

        if (active) {
          setExam(response.data || null);
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message || "Không thể tải nội dung đề thi.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadExam();

    return () => {
      active = false;
    };
  }, [id, token]);

  if (loading) {
    return (
      <div className="exam-state" role="status">
        Đang tải nội dung đề thi...
      </div>
    );
  }

  if (error || !exam) {
    return (
      <section className="exam-list-page">
        <div className="exam-state">
          <h2>Không tìm thấy đề thi</h2>
          <p>{error || "Đề thi không tồn tại hoặc đã bị gỡ."}</p>
          <Link className="button primary" to="/exams">
            Quay lại danh sách đề
          </Link>
        </div>
      </section>
    );
  }

  if (exam.isPublished === false) {
    return (
      <section className="exam-list-page">
        <div className="exam-state">
          <h2>Đề thi chưa được xuất bản</h2>
          <p>Đề thi này hiện chưa thể xem.</p>
          <Link className="button primary" to="/exams">
            Quay lại danh sách đề
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="exam-list-page">
      <div className="exam-list-heading">
        <div>
          <div className="eyebrow">Chi tiết đề thi</div>
          <h1>{exam.title}</h1>
          <p className="muted">
            {exam.subject?.name || "Môn học"}
            {exam.year ? ` • Năm ${exam.year}` : ""}
            {" • "}
            {formatDuration(exam.durationMinutes)}
          </p>
        </div>

        <Link className="button secondary" to="/exams">
          ← Quay lại
        </Link>
      </div>

      {exam.description && (
        <div
          className="panel"
          style={{ padding: "20px", marginBottom: "20px" }}
        >
          <h2>Giới thiệu đề thi</h2>
          <p style={{ whiteSpace: "pre-wrap" }}>{exam.description}</p>
        </div>
      )}

      <div className="exam-results-heading">
        <h2>Danh sách câu hỏi</h2>
        <span>{exam.questions?.length || 0} câu hỏi</span>
      </div>

      {!exam.questions?.length ? (
        <div className="exam-state">Đề thi chưa có câu hỏi.</div>
      ) : (
        <div className="exam-detail-questions">
          {exam.questions.map((question, index) => (
            <article
              className="panel"
              key={question._id || index}
              style={{ padding: "24px", marginBottom: "16px" }}
            >
              <h3>Câu {index + 1}</h3>

              <p className="muted">
                Dạng câu hỏi: {QUESTION_TYPES[question.type] || "Câu hỏi"}
              </p>

              <div>
                <MathText>{question.content}</MathText>
              </div>

              {(question.type === "single_choice" ||
                question.type === "multiple_choice") && (
                <div className="exam-detail-options">
                  {(question.options || []).map((option, optionIndex) => (
                    <div className="exam-detail-option" key={optionIndex}>
                      <strong>{String.fromCharCode(65 + optionIndex)}.</strong>
                      <span>
                        <MathText>
                          {typeof option === "string" ? option : option.text}
                        </MathText>
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {question.type === "true_false" && (
                <div className="exam-detail-options">
                  {(question.statements || []).map(
                    (statement, statementIndex) => (
                      <div className="exam-detail-option" key={statementIndex}>
                        <strong>
                          {statement.label ||
                            String.fromCharCode(97 + statementIndex)}
                          .
                        </strong>
                        <span>
                          <MathText>{statement.content}</MathText>
                        </span>
                      </div>
                    ),
                  )}
                </div>
              )}

              {question.type === "short_answer" && (
                <p className="muted">Câu hỏi yêu cầu nhập đáp án ngắn.</p>
              )}
            </article>
          ))}
        </div>
      )}

      <div style={{ marginTop: "24px" }}>
        <Link className="button secondary" to="/exams">
          ← Quay lại danh sách đề
        </Link>
      </div>
    </section>
  );
}
