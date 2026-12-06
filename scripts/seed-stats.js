// Tạo dữ liệu mẫu để thử Lịch sử/Thống kê/Xếp hạng. Chạy sau `npm run seed`: node scripts/seed-stats.js
// Tạo: 2 đề demo mỗi môn (5 câu), 4 học sinh (mật khẩu Student12345), 8 bài đã chấm mỗi học sinh.
const mongoose = require('mongoose');
const config = require('../src/config/env');
const User = require('../src/models/User');
const Subject = require('../src/models/Subject');
const Exam = require('../src/models/Exam');
const Question = require('../src/models/Question');
const Submission = require('../src/models/Submission');
const { syncExamStats } = require('../src/services/examService');
const { createPracticeQuestions } = require('./practice-question-bank');

const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

async function main() {
  await mongoose.connect(config.mongoUri);
  const subjects = await Subject.find({ isActive: true });
  if (!subjects.length) return console.log('Chưa có môn học, hãy chạy `npm run seed` trước.');

  const supportedCodes = ['TOAN', 'LY', 'HOA', 'SINH', 'ANH'];
  const supportedSubjects = subjects.filter((subject) => supportedCodes.includes(subject.code));
  const skippedSubjects = subjects.filter((subject) => !supportedCodes.includes(subject.code));
  if (skippedSubjects.length) {
    console.log(`Bỏ qua môn chưa có ngân hàng câu hỏi mẫu: ${skippedSubjects.map((subject) => subject.name).join(', ')}`);
  }

  for (const subject of supportedSubjects) {
    for (const n of [1, 2]) {
      const title = `Đề thi thử ${subject.name} 2025 - Đề ${n}`;
      if (await Exam.exists({ title })) continue;
      const exam = await Exam.create({ title, subject: subject._id, year: 2025, difficulty: 'medium', durationMinutes: 30, isPublished: true });
      const questions = createPracticeQuestions(subject.code, n - 1).slice(0, 5);
      await Question.insertMany(questions.map((question, i) => ({
        ...question, exam: exam._id, order: i,
      })));
      await syncExamStats(exam._id);
    }
  }

  const exams = await Exam.find({ isPublished: true, title: /Đề \d$/ }).lean();
  for (const [name, email] of [['Nguyễn Văn An', 'an'], ['Trần Thị Bình', 'binh'], ['Lê Minh Châu', 'chau'], ['Phạm Quốc Dũng', 'dung']]) {
    const user = (await User.findOne({ email: `${email}@example.com` })) || (await User.create({ name, email: `${email}@example.com`, password: 'Student12345', role: 'student' }));
    if (await Submission.exists({ user: user._id })) continue;
    const docs = Array.from({ length: 8 }, (_, k) => {
      const exam = exams[rand(0, exams.length - 1)];
      const correct = rand(1, 5);
      const submittedAt = new Date(Date.now() - k * 24 * 3600 * 1000 - rand(0, 3600000)); // 8 ngày liên tiếp để có streak
      return {
        user: user._id, exam: exam._id, subject: exam.subject, status: 'graded', startedAt: submittedAt, deadline: submittedAt, submittedAt,
        timeSpentSeconds: rand(300, 1800), score: correct * 2, correctCount: correct, totalQuestions: 5,
      };
    });
    await Submission.insertMany(docs);
  }
  for (const e of await Exam.find()) await Exam.updateOne({ _id: e._id }, { attemptCount: await Submission.countDocuments({ exam: e._id, status: 'graded' }) });
  console.log('Xong. Đăng nhập thử: an@example.com / Student12345');
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.connection.close());
