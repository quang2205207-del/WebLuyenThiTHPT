import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../AuthContext";

const emptyExam = () => ({
  title: "",
  subject: "",
  block: "",
  year: new Date().getFullYear(),
  difficulty: "medium",
  durationMinutes: 90,
  description: "",
  questions: [],
});

const newQuestion = () => ({
  type: "single_choice",
  content: "",
  options: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }],
  correctAnswers: [0],
  statements: [
    { label: "a", content: "", answer: true },
    { label: "b", content: "", answer: true },
    { label: "c", content: "", answer: true },
    { label: "d", content: "", answer: true },
  ],
  correctAnswer: "",
  explanation: "",
  weight: 1,
});

function questionFromApi(question) {
  const defaultStatements = [
    { label: "a", content: "", answer: true },
    { label: "b", content: "", answer: true },
    { label: "c", content: "", answer: true },
    { label: "d", content: "", answer: true },
  ];

  return {
    ...question,
    options: (question.options || []).map((option) => ({
      ...option,
      text: option.text || "",
    })),
    correctAnswers: question.correctAnswers || [],
    statements:
      question.statements?.length === 4
        ? question.statements.map((statement, index) => ({
            label: ["a", "b", "c", "d"][index],
            content: statement.content || "",
            answer: statement.answer ?? true,
          }))
        : defaultStatements,
    correctAnswer: question.correctAnswer || "",
  };
}

function normalizeImportedQuestion(question) {
  const type = question.type || "single_choice";

  const base = {
    type,
    content: question.passage
      ? `${question.passage}\n\n${question.content || ""}`
      : question.content || "",
    images: (question.images || []).filter(Boolean),
    explanation: question.explanation || "",
    explanationImages: (question.explanationImages || []).filter(Boolean),
    weight: Number(question.weight ?? 1),
  };

  if (type === "single_choice" || type === "multiple_choice") {
    return {
      ...base,
      options: (question.options || []).map((option) => ({
        text: typeof option === "string" ? option : option.text || "",
        ...(option.image ? { image: option.image } : {}),
      })),
      correctAnswers: Array.isArray(question.correctAnswers)
        ? question.correctAnswers
        : question.correctAnswer !== undefined
          ? [Number(question.correctAnswer)]
          : [],
      statements: [],
      correctAnswer: "",
    };
  }

  if (type === "true_false") {
    return {
      ...base,
      options: [],
      correctAnswers: [],
      statements: (question.statements || []).map((statement, index) => ({
        label: ["a", "b", "c", "d"][index],
        content: statement.content || statement.text || "",
        answer: statement.answer,
      })),
      correctAnswer: "",
    };
  }

  if (type === "short_answer") {
    let answer = String(question.correctAnswer ?? "").trim();

    if (/^[-+]?\d+,\d+$/.test(answer)) {
      answer = answer.replace(",", ".");
    }

    return {
      ...base,
      options: [],
      correctAnswers: [],
      statements: [],
      correctAnswer: answer,
    };
  }

  throw new Error(`Loại câu hỏi không hợp lệ: ${type}`);
}

export default function AdminExamsPage() {
  const { token } = useAuth();
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [form, setForm] = useState(emptyExam);
  const [editingId, setEditingId] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [importWarnings, setImportWarnings] = useState([]);
  const [importFileName, setImportFileName] = useState("");
  const selectedSubject = subjects.find(
    (subject) => subject._id === form.subject,
  );

  const isEnglish = selectedSubject?.name?.trim().toLowerCase() === "tiếng anh";

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "50" });
      if (query) params.set("q", query);
      const [examResponse, subjectResponse, blockResponse] = await Promise.all([
        apiRequest(`/exams?${params.toString()}`, { token }),
        apiRequest("/subjects", { token }),
        apiRequest("/blocks", { token }),
      ]);
      setExams(examResponse.data || []);
      setPagination(examResponse.pagination || null);
      setSubjects(subjectResponse.data || []);
      setBlocks(blockResponse.data || []);
    } catch (requestError) {
      setError(requestError.message || "Không thể tải dữ liệu quản lý đề thi.");
    } finally {
      setLoading(false);
    }
  }, [page, query, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function startCreate() {
    setEditingId("");
    setForm(emptyExam());
    setShowForm(true);
    setError("");
    setNotice("");
    setImportWarnings([]);
    setImportFileName("");
  }

  async function startEdit(exam) {
    setError("");
    setNotice("");
    setImportWarnings([]);
    setImportFileName("");
    try {
      const response = await apiRequest(`/exams/${exam._id}`, { token });
      const item = response.data;
      setEditingId(item._id);
      setForm({
        title: item.title || "",
        subject: item.subject?._id || item.subject || "",
        block: item.block?._id || item.block || "",
        year: item.year || "",
        difficulty: item.difficulty || "medium",
        durationMinutes: item.durationMinutes || 90,
        description: item.description || "",
        questions: (item.questions || []).map(questionFromApi),
      });
      setShowForm(true);
    } catch (requestError) {
      setError(requestError.message || "Không thể tải nội dung đề thi.");
    }
  }

  function updateQuestion(index, updates) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...updates } : question,
      ),
    }));
  }

  function updateQuestionType(index, type) {
    const options = [{ text: "" }, { text: "" }, { text: "" }, { text: "" }];

    const statements = [
      { label: "a", content: "", answer: true },
      { label: "b", content: "", answer: true },
      { label: "c", content: "", answer: true },
      { label: "d", content: "", answer: true },
    ];

    updateQuestion(index, {
      type,
      options,
      correctAnswers: [0],
      statements,
      correctAnswer: "",
    });
  }

  function updateStatement(questionIndex, statementIndex, updates) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, index) => {
        if (index !== questionIndex) return question;

        const statements = question.statements.map((statement, position) =>
          position === statementIndex
            ? { ...statement, ...updates }
            : statement,
        );

        return { ...question, statements };
      }),
    }));
  }

  function updateOption(questionIndex, optionIndex, text) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, index) => {
        if (index !== questionIndex) return question;
        const options = question.options.map((option, position) =>
          position === optionIndex ? { ...option, text } : option,
        );
        return { ...question, options };
      }),
    }));
  }

  function toggleCorrectAnswer(questionIndex, optionIndex, checked) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, index) => {
        if (index !== questionIndex) return question;
        const correctAnswers =
          question.type === "multiple_choice"
            ? checked
              ? [...question.correctAnswers, optionIndex]
              : question.correctAnswers.filter(
                  (answer) => answer !== optionIndex,
                )
            : [optionIndex];
        return { ...question, correctAnswers };
      }),
    }));
  }

  function addOption(questionIndex) {
    const question = form.questions[questionIndex];
    updateQuestion(questionIndex, {
      options: [...question.options, { text: "" }],
    });
  }

  function removeOption(questionIndex, optionIndex) {
    const question = form.questions[questionIndex];
    const options = question.options.filter(
      (_, index) => index !== optionIndex,
    );
    const correctAnswers = question.correctAnswers
      .filter((answer) => answer !== optionIndex)
      .map((answer) => (answer > optionIndex ? answer - 1 : answer));
    updateQuestion(questionIndex, { options, correctAnswers });
  }

  async function handleImportJson(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    event.target.value = "";

    if (
      !window.confirm(
        "Nhập đề từ JSON sẽ thay nội dung biểu mẫu hiện tại. Bạn có muốn tiếp tục?",
      )
    ) {
      return;
    }

    setError("");
    setNotice("");

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      // Chấp nhận JSON là một mảng câu hỏi hoặc object có questions
      const rawQuestions = Array.isArray(parsed) ? parsed : parsed.questions;

      if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
        throw new Error("File JSON không có danh sách câu hỏi hợp lệ.");
      }

      if (rawQuestions.length > 200) {
        throw new Error("Mỗi đề thi chỉ được tối đa 200 câu hỏi.");
      }

      const questions = rawQuestions.map(normalizeImportedQuestion);

      const subjectName = parsed.subject || "Toán";

      const subject = subjects.find(
        (item) =>
          item.name?.trim().toLowerCase() === subjectName.trim().toLowerCase(),
      );

      if (!subject) {
        throw new Error(`Không tìm thấy môn ${subjectName}.`);
      }

      const warnings = [];

      questions.forEach((question, index) => {
        if (
          /cần bổ sung|hình vẽ|công thức bị mất|chưa có hình/i.test(
            question.content,
          )
        ) {
          warnings.push(
            `Câu ${index + 1}: Nội dung có ghi chú cần kiểm tra hình hoặc công thức.`,
          );
        }

        if (
          question.images.length > 0 ||
          question.explanationImages.length > 0
        ) {
          warnings.push(
            `Câu ${index + 1}: Có ảnh đính kèm; cần kiểm tra ảnh hiển thị sau khi lưu.`,
          );
        }
      });

      if (
        !Array.isArray(parsed) &&
        rawQuestions.some((question) => question.passageImages?.length)
      ) {
        warnings.push(
          "File có passageImages. Hệ thống hiện chưa hỗ trợ lưu riêng ảnh của đoạn dẫn.",
        );
      }

      const singleCount = questions.filter(
        (question) => question.type === "single_choice",
      ).length;
      const trueFalseCount = questions.filter(
        (question) => question.type === "true_false",
      ).length;
      const shortCount = questions.filter(
        (question) => question.type === "short_answer",
      ).length;

      setForm({
        ...emptyExam(),
        title:
          (!Array.isArray(parsed) && parsed.title) ||
          "Đề thi thử tốt nghiệp THPT môn Vật lý 2025",
        subject: subject._id,
        block: "",
        year: (!Array.isArray(parsed) && parsed.year) || 2025,
        difficulty: (!Array.isArray(parsed) && parsed.difficulty) || "medium",
        durationMinutes:
          (!Array.isArray(parsed) && parsed.durationMinutes) || 90,
        description: (!Array.isArray(parsed) && parsed.description) || "",
        questions,
      });

      setEditingId("");
      setImportWarnings(warnings);
      setImportFileName(file.name);
      setShowForm(true);

      setNotice(
        `Đã đọc ${questions.length} câu: ${singleCount} trắc nghiệm, ${trueFalseCount} đúng/sai, ${shortCount} trả lời ngắn. Hãy kiểm tra trước khi lưu.`,
      );
    } catch (importError) {
      setError(
        importError.message ||
          "Không thể đọc file JSON. Hãy kiểm tra định dạng file.",
      );
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...form,
        year: form.year === "" ? null : Number(form.year),
        durationMinutes: Number(form.durationMinutes),
        block: form.block || null,
        questions: form.questions.map((question) => ({
          ...question,
          weight: Number(question.weight),
        })),
      };
      if (editingId) {
        await apiRequest(`/exams/${editingId}`, {
          token,
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setNotice("Đã cập nhật đề thi.");
      } else {
        await apiRequest("/exams", {
          token,
          method: "POST",
          body: JSON.stringify(payload),
        });
        setNotice("Đã tạo đề thi.");
      }
      setShowForm(false);
      await loadData();
    } catch (requestError) {
      setError(requestError.message || "Không thể lưu đề thi.");
    } finally {
      setSaving(false);
    }
  }

  async function changePublishState(exam) {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/exams/${exam._id}/publish`, {
        token,
        method: "PATCH",
        body: JSON.stringify({ isPublished: !exam.isPublished }),
      });
      setNotice(
        exam.isPublished ? "Đã gỡ xuất bản đề thi." : "Đã xuất bản đề thi.",
      );
      await loadData();
    } catch (requestError) {
      setError(
        requestError.message || "Không thể cập nhật trạng thái xuất bản.",
      );
    }
  }

  async function deleteExam(exam) {
    if (
      !window.confirm(
        `Xóa đề thi "${exam.title}"? Thao tác này không thể hoàn tác.`,
      )
    )
      return;
    setError("");
    setNotice("");
    try {
      await apiRequest(`/exams/${exam._id}`, { token, method: "DELETE" });
      setNotice("Đã xóa đề thi.");
      if (exams.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadData();
    } catch (requestError) {
      setError(requestError.message || "Không thể xóa đề thi.");
    }
  }

  return (
    <section className="admin-section">
      <div className="admin-section-heading">
        <div>
          <h2>Ngân hàng đề thi</h2>
          <p className="muted">
            Tạo, chỉnh sửa câu hỏi và xuất bản đề cho học sinh.
          </p>
        </div>
        <div className="admin-actions">
          <label className="button secondary">
            Nhập đề từ JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              style={{ display: "none" }}
            />
          </label>

          <button
            className="button primary"
            type="button"
            onClick={startCreate}
          >
            + Tạo đề thi
          </button>
        </div>
      </div>

      <form
        className="admin-search"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setQuery(search.trim());
        }}
      >
        <input
          className="input-control"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm theo tên đề..."
          aria-label="Tìm theo tên đề"
        />
        <button className="button secondary" type="submit">
          Tìm kiếm
        </button>
      </form>

      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="notice success" role="status">
          {notice}
        </div>
      )}

      {showForm && (
        <form className="panel admin-form" onSubmit={handleSubmit}>
          <div className="admin-form-heading">
            {importFileName && (
              <div className="notice success">
                Đã nhập từ file: {importFileName}
              </div>
            )}

            {importWarnings.length > 0 && (
              <div className="notice error">
                <strong>Cần kiểm tra trước khi lưu:</strong>
                <ul>
                  {importWarnings.map((warning, index) => (
                    <li key={index}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}
            <h3>{editingId ? "Chỉnh sửa đề thi" : "Tạo đề thi mới"}</h3>
            <button
              className="button quiet"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Đóng
            </button>
          </div>
          <div className="admin-form-grid">
            <label className="admin-field admin-field-wide">
              <span>Tên đề thi</span>
              <input
                className="input-control"
                required
                maxLength={200}
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
              />
            </label>
            <label className="admin-field">
              <span>Môn học</span>
              <select
                className="input-control"
                required
                value={form.subject}
                onChange={(event) =>
                  setForm({ ...form, subject: event.target.value })
                }
              >
                <option value="">Chọn môn học</option>
                {subjects.map((subject) => (
                  <option key={subject._id} value={subject._id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Khối thi</span>
              <select
                className="input-control"
                value={form.block}
                onChange={(event) =>
                  setForm({ ...form, block: event.target.value })
                }
              >
                <option value="">Không chọn</option>
                {blocks.map((block) => (
                  <option key={block._id} value={block._id}>
                    {block.code} — {block.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Năm thi</span>
              <input
                className="input-control"
                type="number"
                min="2000"
                max="2100"
                value={form.year}
                onChange={(event) =>
                  setForm({ ...form, year: event.target.value })
                }
              />
            </label>
            <label className="admin-field">
              <span>Thời lượng (phút)</span>
              <input
                className="input-control"
                type="number"
                min="1"
                max="600"
                required
                value={form.durationMinutes}
                onChange={(event) =>
                  setForm({ ...form, durationMinutes: event.target.value })
                }
              />
            </label>
            <label className="admin-field">
              <span>Độ khó</span>
              <select
                className="input-control"
                value={form.difficulty}
                onChange={(event) =>
                  setForm({ ...form, difficulty: event.target.value })
                }
              >
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Nâng cao</option>
              </select>
            </label>
            <label className="admin-field admin-field-wide">
              <span>Mô tả</span>
              <textarea
                className="input-control admin-textarea"
                maxLength={2000}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
              />
            </label>
          </div>

          <div className="admin-questions-heading">
            <div>
              <h3>Câu hỏi ({form.questions.length})</h3>
              <p className="muted">
                Cần có ít nhất một câu hỏi để xuất bản đề.
              </p>
            </div>
            <button
              className="button secondary small"
              type="button"
              disabled={form.questions.length >= 200}
              onClick={() =>
                setForm({
                  ...form,
                  questions: [...form.questions, newQuestion()],
                })
              }
            >
              + Thêm câu hỏi
            </button>
          </div>

          {form.questions.map((question, questionIndex) => (
            <fieldset
              className="admin-question"
              key={question._id || questionIndex}
            >
              <div className="admin-question-heading">
                <strong>Câu {questionIndex + 1}</strong>
                <label className="admin-field">
                  <span>Dạng câu hỏi</span>
                  <select
                    className="input-control"
                    value={question.type}
                    onChange={(event) =>
                      updateQuestionType(questionIndex, event.target.value)
                    }
                  >
                    <option value="single_choice">Trắc nghiệm ABCD</option>

                    {!isEnglish && (
                      <>
                        <option value="true_false">Đúng / Sai (4 ý)</option>
                        <option value="short_answer">Trả lời ngắn</option>
                      </>
                    )}

                    {question.type === "multiple_choice" && (
                      <option value="multiple_choice">
                        Chọn nhiều đáp án (dữ liệu cũ)
                      </option>
                    )}
                  </select>
                </label>
                <button
                  className="button quiet"
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      questions: form.questions.filter(
                        (_, index) => index !== questionIndex,
                      ),
                    })
                  }
                >
                  Xóa câu
                </button>
              </div>
              <label className="admin-field">
                <span>Nội dung</span>
                <textarea
                  className="input-control admin-textarea"
                  required
                  maxLength={5000}
                  value={question.content}
                  onChange={(event) =>
                    updateQuestion(questionIndex, {
                      content: event.target.value,
                    })
                  }
                />
              </label>
              <div className="admin-options">
                {question.type === "true_false" ? (
                  <div className="admin-options">
                    <strong>Các ý Đúng / Sai</strong>

                    {question.statements.map((statement, statementIndex) => (
                      <div className="admin-option" key={statement.label}>
                        <span className="admin-option-letter">
                          {statement.label.toUpperCase()}.
                        </span>

                        <input
                          className="input-control"
                          required
                          maxLength={1000}
                          value={statement.content}
                          placeholder={`Nhập nội dung ý ${statement.label}`}
                          onChange={(event) =>
                            updateStatement(questionIndex, statementIndex, {
                              content: event.target.value,
                            })
                          }
                        />

                        <select
                          className="input-control"
                          value={String(statement.answer)}
                          onChange={(event) =>
                            updateStatement(questionIndex, statementIndex, {
                              answer: event.target.value === "true",
                            })
                          }
                        >
                          <option value="true">Đúng</option>
                          <option value="false">Sai</option>
                        </select>
                      </div>
                    ))}
                  </div>
                ) : question.type === "short_answer" ? (
                  <div className="admin-field">
                    <span>Đáp án chính xác (dạng số)</span>
                    <input
                      className="input-control"
                      type="text"
                      inputMode="decimal"
                      required
                      maxLength={100}
                      value={question.correctAnswer}
                      placeholder="Nhập đáp số"
                      onChange={(event) =>
                        updateQuestion(questionIndex, {
                          correctAnswer: event.target.value,
                        })
                      }
                    />
                  </div>
                ) : (
                  <div className="admin-options">
                    {question.options.map((option, optionIndex) => (
                      <div className="admin-option" key={optionIndex}>
                        <input
                          type={
                            question.type === "multiple_choice"
                              ? "checkbox"
                              : "radio"
                          }
                          name={`correct-${questionIndex}`}
                          checked={question.correctAnswers.includes(
                            optionIndex,
                          )}
                          onChange={(event) =>
                            toggleCorrectAnswer(
                              questionIndex,
                              optionIndex,
                              event.target.checked,
                            )
                          }
                          aria-label={`Đánh dấu đáp án ${String.fromCharCode(65 + optionIndex)} là đúng`}
                        />

                        <span className="admin-option-letter">
                          {String.fromCharCode(65 + optionIndex)}
                        </span>

                        <input
                          className="input-control"
                          required
                          maxLength={1000}
                          value={option.text}
                          onChange={(event) =>
                            updateOption(
                              questionIndex,
                              optionIndex,
                              event.target.value,
                            )
                          }
                          aria-label={`Đáp án ${String.fromCharCode(65 + optionIndex)}`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {question.type !== "true_false" &&
                question.options.length < 8 && (
                  <button
                    className="button quiet"
                    type="button"
                    onClick={() => addOption(questionIndex)}
                  >
                    + Thêm đáp án
                  </button>
                )}
              <div className="admin-question-meta">
                <label className="admin-field">
                  <span>Hệ số điểm</span>
                  <input
                    className="input-control"
                    type="number"
                    min="0.01"
                    max="100"
                    step="0.01"
                    value={question.weight}
                    onChange={(event) =>
                      updateQuestion(questionIndex, {
                        weight: event.target.value,
                      })
                    }
                  />
                </label>
                <label className="admin-field admin-field-wide">
                  <span>Lời giải</span>
                  <textarea
                    className="input-control admin-textarea"
                    maxLength={5000}
                    value={question.explanation || ""}
                    onChange={(event) =>
                      updateQuestion(questionIndex, {
                        explanation: event.target.value,
                      })
                    }
                  />
                </label>
              </div>
            </fieldset>
          ))}
          <div className="admin-form-actions">
            <button className="button primary" type="submit" disabled={saving}>
              {saving ? "Đang lưu..." : "Lưu đề thi"}
            </button>
            <button
              className="button secondary"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="exam-state" role="status">
          Đang tải đề thi...
        </div>
      ) : exams.length === 0 ? (
        <div className="exam-state">Chưa có đề thi phù hợp.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Đề thi</th>
                <th>Môn học</th>
                <th>Khối thi</th>
                <th>Năm</th>
                <th>Câu hỏi</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {exams.map((exam) => (
                <tr key={exam._id}>
                  <td>
                    <Link
                      to={`/admin/exams/${exam._id}`}
                      className="admin-exam-link"
                    >
                      {exam.title}
                    </Link>
                  </td>
                  <td>{exam.subject?.name || "—"}</td>
                  <td>{exam.block?.code || "—"}</td>
                  <td>{exam.year || "—"}</td>
                  <td>{exam.questionCount || 0}</td>
                  <td>
                    <span
                      className={`admin-status ${exam.isPublished ? "published" : ""}`}
                    >
                      {exam.isPublished ? "Đã xuất bản" : "Bản nháp"}
                    </span>
                  </td>
                  <td>
                    <div className="admin-actions">
                      <button
                        className="button secondary small"
                        type="button"
                        onClick={() => startEdit(exam)}
                      >
                        Sửa
                      </button>
                      <button
                        className="button secondary small"
                        type="button"
                        onClick={() => changePublishState(exam)}
                      >
                        {exam.isPublished ? "Gỡ" : "Xuất bản"}
                      </button>
                      <button
                        className="button danger small"
                        type="button"
                        onClick={() => deleteExam(exam)}
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && pagination && pagination.totalPages > 1 && (
        <nav
          className="exam-pagination"
          aria-label="Phân trang ngân hàng đề thi"
        >
          <button
            className="button secondary small"
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={!pagination.hasPrev}
          >
            ← Trước
          </button>
          <span>
            Trang {pagination.page} / {pagination.totalPages} ·{" "}
            {pagination.total} đề
          </span>
          <button
            className="button secondary small"
            type="button"
            onClick={() => setPage((current) => current + 1)}
            disabled={!pagination.hasNext}
          >
            Tiếp →
          </button>
        </nav>
      )}
    </section>
  );
}
