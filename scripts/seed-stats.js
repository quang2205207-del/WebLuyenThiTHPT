/**
 * Tạo dữ liệu mẫu để thử Lịch sử / Thống kê / Xếp hạng khi chưa có trang làm bài:
 *   - 12 đề demo (mỗi môn 2 đề, mỗi đề 8 câu) đã xuất bản
 *   - 5 học sinh mẫu (mật khẩu Student12345)
 *   - Vài chục bài làm đã chấm trải trong 60 ngày gần đây
 * Chạy lại nhiều lần vẫn an toàn (không tạo trùng). Cần chạy `npm run seed` trước.
 * Chạy: node scripts/seed-stats.js
 */
const mongoose = require('mongoose');
const config = require('../src/config/env');
const User = require('../src/models/User');
const Subject = require('../src/models/Subject');
const Block = require('../src/models/Block');
const Exam = require('../src/models/Exam');
const Question = require('../src/models/Question');
const Submission = require('../src/models/Submission');
const { syncExamStats } = require('../src/services/examService');

const STUDENTS = [
  { name: 'Nguyễn Văn An', email: 'an@example.com', skill: 0.8 },
  { name: 'Trần Thị Bình', email: 'binh@example.com', skill: 0.65 },
  { name: 'Lê Minh Châu', email: 'chau@example.com', skill: 0.9 },
  { name: 'Phạm Quốc Dũng', email: 'dung@example.com', skill: 0.5 },
  { name: 'Hoàng Thu Em', email: 'em@example.com', skill: 0.72 },
];
const PASSWORD = 'Student12345';
const DIFFICULTIES = ['easy', 'medium', 'hard'];
const DAY = 24 * 60 * 60 * 1000;

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const round2 = (n) => Math.round(n * 100) / 100;

function makeQuestions(subjectName) {
  return Array.from({ length: 8 }, (_, i) => ({
    type: 'single_choice',
    content: `Câu ${i + 1} (${subjectName}): ${i + 2} + ${i + 3} bằng bao nhiêu?`,
    options: [{ text: String(2 * i + 5) }, { text: String(2 * i + 6) }, { text: String(2 * i + 4) }, { text: String(2 * i + 7) }],
    correctAnswers: [0],
    explanation: `${i + 2} + ${i + 3} = ${2 * i + 5}.`,
  }));
}

async function main() {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });

  // Hệ thống chỉ cho phép các môn này (xem routes/exams.js); bỏ qua môn khác nếu DB có
  const ALLOWED_CODES = ['TOAN', 'LY', 'HOA', 'SINH', 'ANH'];
  const allSubjects = await Subject.find({ isActive: true }).sort({ code: 1 });
  const allowed = allSubjects.filter((s) => ALLOWED_CODES.includes(s.code));
  const subjects = allowed.length ? allowed : allSubjects;
  if (!subjects.length) {
    console.log('Chưa có môn học. Hãy chạy `npm run seed` trước rồi chạy lại file này.');
    return;
  }
  const admin = await User.findOne({ role: 'admin' });
  const blocks = await Block.find();

  // 1) Đề demo
  let createdExams = 0;
  let index = 0;
  for (const subject of subjects) {
    for (const [i, year] of [2024, 2025].entries()) {
      const title = `Đề thi thử ${subject.name} ${year} - Đề ${i + 1}`;
      index += 1;
      if (await Exam.exists({ title })) continue;
      const block = blocks.find((b) => b.subjects.some((id) => String(id) === String(subject._id)));
      const exam = await Exam.create({
        title,
        subject: subject._id,
        block: block ? block._id : null,
        year,
        difficulty: DIFFICULTIES[index % 3],
        durationMinutes: [15, 30, 45][index % 3],
        description: 'Đề demo do seed-stats tạo để thử thống kê.',
        isPublished: true,
        createdBy: admin ? admin._id : undefined,
      });
      await Question.insertMany(makeQuestions(subject.name).map((q, order) => ({ ...q, exam: exam._id, order })));
      await syncExamStats(exam._id);
      createdExams += 1;
    }
  }
  console.log(`✔ Đề demo mới: ${createdExams}`);

  // 2) Học sinh mẫu
  const students = [];
  for (const s of STUDENTS) {
    let user = await User.findOne({ email: s.email });
    if (!user) user = await User.create({ name: s.name, email: s.email, password: PASSWORD, role: 'student' });
    students.push({ user, skill: s.skill });
  }

  // 3) Bài làm đã chấm (kèm đáp án từng câu để thống kê "câu sai nhiều nhất" có dữ liệu)
  const publishedExams = await Exam.find({ isPublished: true, questionCount: { $gt: 0 } });
  const questionsByExam = new Map();
  for (const q of await Question.find({ exam: { $in: publishedExams.map((e) => e._id) } }).sort({ order: 1 }).lean()) {
    const key = String(q.exam);
    if (!questionsByExam.has(key)) questionsByExam.set(key, []);
    questionsByExam.get(key).push(q);
  }
  // Chỉ tạo bài làm mẫu cho đề mà MỌI câu đều là dạng chọn đáp án (có options + đáp án đúng).
  // Các dạng câu hỏi khác (đúng/sai 4 ý, trả lời ngắn) do phần chấm điểm của nhóm xử lý riêng.
  const exams = publishedExams.filter((e) =>
    (questionsByExam.get(String(e._id)) || []).every(
      (q) => Array.isArray(q.options) && q.options.length >= 2 && Array.isArray(q.correctAnswers) && q.correctAnswers.length > 0,
    ),
  );

  let createdSubmissions = 0;
  for (const { user, skill } of students) {
    if (await Submission.exists({ user: user._id, status: 'graded' })) continue;
    const attempts = rand(8, 14);
    const docs = [];
    for (let k = 0; k < attempts; k += 1) {
      const exam = exams[rand(0, exams.length - 1)];
      const questions = questionsByExam.get(String(exam._id)) || [];
      if (!questions.length) continue;
      const total = questions.length;

      // Câu càng về cuối càng khó hơn một chút
      let earned = 0;
      let totalWeight = 0;
      let correctCount = 0;
      let answeredCount = 0;
      const answers = questions.map((q, i) => {
        const weight = q.weight || 1;
        const chance = Math.min(0.97, Math.max(0.05, skill * (1.25 - 0.5 * (i / Math.max(total - 1, 1)))));
        const isCorrect = Math.random() < chance;
        const skipped = !isCorrect && Math.random() < 0.15;
        const selected = skipped ? [] : isCorrect ? q.correctAnswers : [(q.correctAnswers[0] + 1) % q.options.length];
        totalWeight += weight;
        if (!skipped) answeredCount += 1;
        if (isCorrect) {
          earned += weight;
          correctCount += 1;
        }
        return { question: q._id, selected, isCorrect, earned: isCorrect ? weight : 0, weight };
      });

      const durationSeconds = exam.durationMinutes * 60;
      const spent = rand(Math.floor(durationSeconds * 0.3), durationSeconds);
      const submittedAt = new Date(Date.now() - rand(0, 60 * DAY));
      const startedAt = new Date(submittedAt.getTime() - spent * 1000);
      docs.push({
        user: user._id,
        exam: exam._id,
        subject: exam.subject,
        status: 'graded',
        startedAt,
        deadline: new Date(startedAt.getTime() + durationSeconds * 1000),
        submittedAt,
        timeSpentSeconds: spent,
        late: false,
        answers,
        score: round2((earned / totalWeight) * 10),
        earnedWeight: round2(earned),
        totalWeight: round2(totalWeight),
        correctCount,
        answeredCount,
        totalQuestions: total,
      });
    }
    if (docs.length) await Submission.insertMany(docs);
    createdSubmissions += docs.length;
  }
  console.log(`✔ Bài làm mẫu mới: ${createdSubmissions}`);

  // 4) Cập nhật số lượt làm của từng đề cho khớp
  for (const exam of await Exam.find()) {
    exam.attemptCount = await Submission.countDocuments({ exam: exam._id, status: 'graded' });
    await exam.save();
  }

  console.log(`\nXong. Đăng nhập thử: an@example.com / ${PASSWORD} (hoặc binh@, chau@, dung@, em@example.com)`);
}

main()
  .catch((err) => {
    console.error('❌ seed-stats thất bại:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());
