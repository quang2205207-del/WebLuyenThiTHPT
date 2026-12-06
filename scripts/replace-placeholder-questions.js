const mongoose = require('mongoose');
const config = require('../src/config/env');
const Exam = require('../src/models/Exam');
const Question = require('../src/models/Question');
require('../src/models/Subject');
const { validateQuestion } = require('../src/utils/questionValidator');
const { syncExamStats } = require('../src/services/examService');
const { createPracticeQuestions } = require('./practice-question-bank');

const targets = {
  TOAN: ['Đề thi thử Toán 2024 - Đề 1', 'Đề thi thử Toán 2025 - Đề 2'],
  LY: ['Đề thi thử Vật lý 2024 - Đề 1', 'Đề thi thử Vật lý 2025 - Đề 2'],
  HOA: ['Đề thi thử Hóa học 2024 - Đề 1', 'Đề thi thử Hóa học 2025 - Đề 2'],
  SINH: ['Đề thi thử Sinh học 2024 - Đề 1', 'Đề thi thử Sinh học 2025 - Đề 2'],
  ANH: ['Đề thi thử Tiếng Anh 2024 - Đề 1', 'Đề thi thử Tiếng Anh 2025 - Đề 2'],
};

async function main() {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });

  const titles = Object.values(targets).flat();
  const exams = await Exam.find({ title: { $in: titles } }).populate('subject', 'code').lean();
  const examByTitle = new Map(exams.map((exam) => [exam.title, exam]));
  const missing = titles.filter((title) => !examByTitle.has(title));
  if (missing.length) {
    throw new Error(`Không tìm thấy đủ 10 đề; thiếu: ${missing.join(', ')}`);
  }

  const changes = [];
  for (const [subjectCode, subjectTitles] of Object.entries(targets)) {
    for (const title of subjectTitles) {
      const exam = examByTitle.get(title);
      if (exam.subject.code !== subjectCode) {
        throw new Error(`Môn học của đề "${title}" không khớp (${exam.subject.code})`);
      }

      const existing = await Question.find({ exam: exam._id }).sort({ order: 1, _id: 1 }).lean();
      const replacement = createPracticeQuestions(subjectCode, title.includes('2025') ? 1 : 0);
      if (existing.length !== 8 || replacement.length !== 8) {
        throw new Error(`Đề "${title}" cần có đúng 8 câu (đang có ${existing.length})`);
      }

      const operations = replacement.map((raw, index) => {
        const { value, errors } = validateQuestion(raw);
        if (errors.length) {
          throw new Error(`${title}, câu ${index + 1}: ${errors.join('; ')}`);
        }
        return {
          updateOne: {
            filter: { _id: existing[index]._id, exam: exam._id },
            update: { $set: { ...value, order: index } },
          },
        };
      });
      changes.push({ exam, operations });
    }
  }

  for (const { exam, operations } of changes) {
    await Question.bulkWrite(operations);
    await syncExamStats(exam._id);
    console.log(`Đã thay 8 câu: ${exam.title}`);
  }
  console.log(`Hoàn tất: ${changes.length} đề trong database "${mongoose.connection.name}".`);
}

main()
  .catch((error) => {
    console.error('Không thể thay câu hỏi:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());
