import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../AuthContext";
import MathText from "../components/MathText";

export default function AdminExamDetailPage() {
  const { id } = useParams();
  const { token } = useAuth();

  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadExam() {
      setLoading(true);
      setError("");

      try {
        const response = await apiRequest(`/exams/${id}`, { token });
        setExam(response.data);
      } catch (requestError) {
        setError(requestError.message || "Không thể tải chi tiết đề thi.");
      } finally {
        setLoading(false);
      }
    }

    loadExam();
  }, [id, token]);

  function getQuestionType(type) {
    if (type === "single_choice") return "Trắc nghiệm ABCD";
    if (type === "multiple_choice") return "Chọn nhiều đáp án";
    if (type === "true_false") return "Đúng / Sai";
    if (type === "short_answer") return "Trả lời ngắn";
    return "Không xác định";
  }

  if (loading) {
    return <div className="exam-state">Đang tải chi tiết đề thi...</div>;
  }

  if (error) {
    return (
      <section className="admin-section">
        <div className="notice error">{error}</div>
        <Link className="button secondary" to="/admin/exams">
          ← Quay lại danh sách
        </Link>
      </section>
    );
  }

  if (!exam) {
    return <div className="exam-state">Không tìm thấy đề thi.</div>;
  }

  return (
    <section className="admin-section">
      <div className="admin-section-heading">
        <div>
          <h2>Chi tiết đề thi</h2>
          <p className="muted">{exam.title}</p>
        </div>

        <Link className="button secondary" to="/admin/exams">
          ← Quay lại danh sách
        </Link>
      </div>

      <div className="panel">
        <h3>Thông tin đề thi</h3>

        <p>
          <strong>Tên đề:</strong> {exam.title}
        </p>
        <p>
          <strong>Môn học:</strong> {exam.subject?.name || "—"}
        </p>
        <p>
          <strong>Khối thi:</strong> {exam.block?.code || "—"}
        </p>
        <p>
          <strong>Năm thi:</strong> {exam.year || "—"}
        </p>
        <p>
          <strong>Thời gian:</strong> {exam.durationMinutes || 90} phút
        </p>
        <p>
          <strong>Độ khó:</strong>{" "}
          {exam.difficulty === "easy"
            ? "Dễ"
            : exam.difficulty === "hard"
              ? "Nâng cao"
              : "Trung bình"}
        </p>
        <p>
          <strong>Trạng thái:</strong>{" "}
          {exam.isPublished ? "Đã xuất bản" : "Bản nháp"}
        </p>
        <p>
          <strong>Mô tả:</strong> {exam.description || "Không có mô tả"}
        </p>
        <p>
          <strong>Tổng số câu:</strong> {exam.questions?.length || 0}
        </p>
      </div>

      <div className="admin-questions-heading">
        <h3>Danh sách câu hỏi</h3>
      </div>

      {!exam.questions || exam.questions.length === 0 ? (
        <div className="exam-state">Đề thi chưa có câu hỏi.</div>
      ) : (
        exam.questions.map((question, index) => (
          <div className="panel admin-question" key={question._id || index}>
            <h3>Câu {index + 1}</h3>

            <p className="muted">
              Dạng câu hỏi: {getQuestionType(question.type)}
            </p>

            <MathText>{question.content}</MathText>

            {question.type === "true_false" && (
              <div className="admin-options">
                {question.statements?.map((statement, i) => (
                  <div className="admin-option" key={i}>
                    <strong>{statement.label || "abcd"[i]}.</strong>
                    <span><MathText>{statement.content}</MathText></span>
                    <strong>
                      {statement.answer === true ? "Đúng" : "Sai"}
                    </strong>
                  </div>
                ))}
              </div>
            )}

            {(question.type === "single_choice" ||
              question.type === "multiple_choice") && (
              <div className="admin-options">
                {question.options?.map((option, i) => (
                  <div className="admin-option" key={i}>
                    <strong>{String.fromCharCode(65 + i)}.</strong>
                    <span><MathText>{option.text || option}</MathText></span>
                    {question.correctAnswers?.includes(i) && (
                      <strong>✓ Đáp án đúng</strong>
                    )}
                  </div>
                ))}
              </div>
            )}

            {question.type === "short_answer" && (
              <p>
                <strong>Đáp án:</strong>{" "}
                {question.correctAnswer || "Chưa có đáp án"}
              </p>
            )}

            {question.explanation && (
              <div>
                <strong>Lời giải:</strong>
                <MathText>{question.explanation}</MathText>
              </div>
            )}
          </div>
        ))
      )}
    </section>
  );
}
