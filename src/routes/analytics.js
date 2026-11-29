/**
 * Thống kê nâng cao — phần backend của Tuấn (bổ sung cho routes/stats.js của nhóm).
 * Mount cùng tiền tố /api/stats:
 *   GET /api/stats/activity?days=84        chuỗi ngày luyện tập + lịch hoạt động
 *   GET /api/stats/exams/:id               thống kê một đề: phổ điểm, hạng của tôi, (admin) câu hay sai
 *   GET /api/stats/recommendations?limit=  gợi ý đề nên làm dựa trên môn yếu
 *   GET /api/stats/leaderboard/me          hạng của tôi trên bảng xếp hạng
 *   GET /api/stats/history/export          tải lịch sử làm bài dạng CSV
 */
const express = require('express');
const mongoose = require('mongoose');
const Submission = require('../models/Submission');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendOk, round2 } = require('../utils/http');
const { assertObjectId, idParam, queryString } = require('../utils/validators');
const { protect } = require('../middleware/auth');
const { toCsv } = require('../utils/csv');
const { toDayKey, addDays, computeStreaks, buildHistogram, findRank } = require('../utils/statsMath');

const router = express.Router();
router.use(protect);
router.param('id', idParam);

const oid = (id) => new mongoose.Types.ObjectId(id);

// Admin có thể xem của người khác bằng ?userId=; người dùng thường luôn xem của chính mình.
function targetUserId(req) {
  const asked = queryString(req.query.userId);
  if (asked && req.user.role === 'admin') return oid(assertObjectId(asked, 'userId'));
  return req.user._id;
}

/* ------------------------------------------------------------------ */
/* Bảng xếp hạng đầy đủ (không giới hạn) — dùng chung cho "hạng của tôi" */
/* Cách xếp giống hệt GET /api/stats/leaderboard của nhóm.            */
/* ------------------------------------------------------------------ */
function rankingPipeline({ examId, subjectId, minExams = 1 }) {
  const match = { status: 'graded' };
  if (examId) match.exam = oid(examId);
  if (subjectId) match.subject = oid(subjectId);

  const pipeline = [
    { $match: match },
    { $sort: { score: -1, timeSpentSeconds: 1, submittedAt: 1 } },
    {
      $group: {
        _id: { user: '$user', exam: '$exam' },
        score: { $first: '$score' },
        timeSpentSeconds: { $first: '$timeSpentSeconds' },
      },
    },
  ];

  if (examId) {
    pipeline.push(
      { $project: { _id: 0, user: '$_id.user', score: 1, timeSpentSeconds: 1, examsTaken: { $literal: 1 } } },
      { $sort: { score: -1, timeSpentSeconds: 1 } },
    );
  } else {
    pipeline.push(
      {
        $group: {
          _id: '$_id.user',
          score: { $avg: '$score' },
          examsTaken: { $sum: 1 },
          timeSpentSeconds: { $sum: '$timeSpentSeconds' },
        },
      },
      { $match: { examsTaken: { $gte: minExams } } },
      { $project: { _id: 0, user: '$_id', score: 1, examsTaken: 1, timeSpentSeconds: 1 } },
      { $sort: { score: -1, examsTaken: -1, timeSpentSeconds: 1 } },
    );
  }
  return pipeline;
}

const fetchRanking = (options) => Submission.aggregate(rankingPipeline(options)).allowDiskUse(true);

// GET /api/stats/leaderboard/me?exam=&subject=&minExams=
router.get(
  '/leaderboard/me',
  asyncHandler(async (req, res) => {
    const examId = queryString(req.query.exam);
    const subjectId = queryString(req.query.subject);
    if (examId) assertObjectId(examId, 'exam');
    if (subjectId) assertObjectId(subjectId, 'subject');
    const minExams = Math.max(parseInt(req.query.minExams, 10) || 1, 1);

    const rows = await fetchRanking({ examId, subjectId, minExams });
    const rank = findRank(rows, req.user._id);
    const mine = rank ? rows[rank - 1] : null;

    sendOk(res, {
      rank,
      total: rows.length,
      score: mine ? round2(mine.score) : null,
      examsTaken: mine ? mine.examsTaken : 0,
      timeSpentSeconds: mine ? mine.timeSpentSeconds : 0,
    });
  }),
);

/* ------------------------------------------------------------------ */
/* Chuỗi ngày luyện tập                                                */
/* ------------------------------------------------------------------ */
// GET /api/stats/activity?days=84
router.get(
  '/activity',
  asyncHandler(async (req, res) => {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 84, 7), 365);

    const rows = await Submission.aggregate([
      { $match: { user: targetUserId(req), status: 'graded', submittedAt: { $ne: null } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt', timezone: 'Asia/Ho_Chi_Minh' } },
          attempts: { $sum: 1 },
          avgScore: { $avg: '$score' },
          timeSpentSeconds: { $sum: '$timeSpentSeconds' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const today = toDayKey(new Date());
    const { current, longest } = computeStreaks(rows.map((r) => r._id), today);
    const since = addDays(today, -(days - 1));

    sendOk(res, {
      today,
      windowDays: days,
      currentStreak: current,
      longestStreak: longest,
      activeDays: rows.length,
      days: rows
        .filter((r) => r._id >= since)
        .map((r) => ({
          date: r._id,
          attempts: r.attempts,
          avgScore: round2(r.avgScore),
          timeSpentSeconds: r.timeSpentSeconds || 0,
        })),
    });
  }),
);

/* ------------------------------------------------------------------ */
/* Thống kê một đề thi                                                 */
/* ------------------------------------------------------------------ */
// GET /api/stats/exams/:id
router.get(
  '/exams/:id',
  asyncHandler(async (req, res) => {
    const isAdmin = req.user.role === 'admin';
    const exam = await Exam.findById(req.params.id).populate('subject', 'name code').lean();
    if (!exam || (!exam.isPublished && !isAdmin)) throw new AppError('Không tìm thấy đề thi', 404);

    const match = { exam: exam._id, status: 'graded' };
    const [summaryRows, scoreRows, ranking, mineRows] = await Promise.all([
      Submission.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            attempts: { $sum: 1 },
            users: { $addToSet: '$user' },
            avgScore: { $avg: '$score' },
            maxScore: { $max: '$score' },
            minScore: { $min: '$score' },
            avgTime: { $avg: '$timeSpentSeconds' },
            lateCount: { $sum: { $cond: ['$late', 1, 0] } },
          },
        },
      ]),
      Submission.find(match).select('score').lean(),
      fetchRanking({ examId: String(exam._id) }),
      Submission.find({ ...match, user: req.user._id }).select('score').lean(),
    ]);

    const s = summaryRows[0];
    const data = {
      exam: {
        id: exam._id,
        title: exam.title,
        subject: exam.subject,
        year: exam.year,
        difficulty: exam.difficulty,
        durationMinutes: exam.durationMinutes,
        questionCount: exam.questionCount,
      },
      summary: {
        attempts: s ? s.attempts : 0,
        participants: s ? s.users.length : 0,
        avgScore: s ? round2(s.avgScore) : 0,
        maxScore: s ? s.maxScore : 0,
        minScore: s ? s.minScore : 0,
        avgTimeSeconds: s ? Math.round(s.avgTime || 0) : 0,
        lateCount: s ? s.lateCount : 0,
      },
      distribution: buildHistogram(scoreRows.map((r) => r.score)),
      mine: {
        attempts: mineRows.length,
        bestScore: mineRows.length ? Math.max(...mineRows.map((r) => r.score || 0)) : null,
        rank: findRank(ranking, req.user._id),
        participants: ranking.length,
      },
    };

    // Chỉ admin được xem câu nào sai nhiều nhất (để biết câu nào quá khó hoặc đáp án có vấn đề)
    if (isAdmin) {
      const rows = await Submission.aggregate([
        { $match: match },
        { $unwind: '$answers' },
        {
          $group: {
            _id: '$answers.question',
            total: { $sum: 1 },
            correct: { $sum: { $cond: ['$answers.isCorrect', 1, 0] } },
            skipped: {
              $sum: {
                $cond: [
                  { $eq: [{ $cond: [{ $isArray: '$answers.selected' }, { $size: '$answers.selected' }, 0] }, 0] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $addFields: { missRate: { $divide: [{ $subtract: ['$total', '$correct'] }, '$total'] } } },
        { $sort: { missRate: -1, total: -1 } },
        { $limit: 5 },
      ]);
      const questions = await Question.find({ _id: { $in: rows.map((r) => r._id) } })
        .select('content order')
        .lean();
      const byId = new Map(questions.map((q) => [String(q._id), q]));
      data.hardestQuestions = rows
        .filter((r) => byId.has(String(r._id)))
        .map((r) => {
          const q = byId.get(String(r._id));
          return {
            question: q._id,
            number: (q.order ?? 0) + 1,
            content: q.content.length > 140 ? `${q.content.slice(0, 137)}...` : q.content,
            total: r.total,
            correct: r.correct,
            wrong: r.total - r.correct - r.skipped,
            skipped: r.skipped,
            missRate: round2(r.missRate),
          };
        });
    }

    sendOk(res, data);
  }),
);

/* ------------------------------------------------------------------ */
/* Gợi ý đề nên làm                                                    */
/* ------------------------------------------------------------------ */
// GET /api/stats/recommendations?limit=6
router.get(
  '/recommendations',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 6, 1), 20);
    const userId = req.user._id;

    const [perSubject, takenIds, candidates] = await Promise.all([
      Submission.aggregate([
        { $match: { user: userId, status: 'graded', subject: { $ne: null } } },
        { $group: { _id: '$subject', avgScore: { $avg: '$score' }, attempts: { $sum: 1 } } },
        { $sort: { avgScore: 1 } },
      ]),
      Submission.distinct('exam', { user: userId, status: 'graded' }),
      Exam.find({ isPublished: true })
        .sort({ attemptCount: -1, createdAt: -1 })
        .limit(300)
        .populate('subject', 'name code')
        .populate('block', 'name code')
        .lean(),
    ]);

    const taken = new Set(takenIds.map(String));
    const fresh = candidates.filter((e) => !taken.has(String(e._id))); // chỉ gợi ý đề chưa làm

    const bySubject = new Map();
    for (const exam of fresh) {
      const key = String(exam.subject ? exam.subject._id : '');
      if (!bySubject.has(key)) bySubject.set(key, []);
      bySubject.get(key).push(exam);
    }

    // Kế hoạch: môn điểm thấp nhất trước, rồi tới các môn chưa từng thử
    const plan = [];
    const seen = new Set();
    for (const row of perSubject) {
      const key = String(row._id);
      const exams = bySubject.get(key);
      seen.add(key);
      if (!exams || !exams.length) continue;
      const avg = round2(row.avgScore);
      const advice = avg < 5 ? 'cần ưu tiên luyện' : avg < 7.5 ? 'nên luyện thêm' : 'đang tốt, luyện thêm để giữ phong độ';
      plan.push({
        exams,
        reason: `Môn ${exams[0].subject.name}: điểm trung bình ${avg} — ${advice}`,
      });
    }
    for (const [key, exams] of bySubject) {
      if (seen.has(key) || !key) continue;
      plan.push({
        exams,
        reason: perSubject.length ? `Bạn chưa thử môn ${exams[0].subject.name}` : 'Đề được nhiều bạn luyện nhất',
      });
    }

    // Mỗi môn lấy tối đa 2 đề trước cho đa dạng, thiếu thì bù thêm
    const picks = [];
    const used = new Set();
    const take = (group, max) => {
      let left = max;
      for (const exam of group.exams) {
        if (picks.length >= limit || left <= 0) break;
        if (used.has(String(exam._id))) continue;
        used.add(String(exam._id));
        picks.push({ ...exam, reason: group.reason });
        left -= 1;
      }
    };
    plan.forEach((group) => take(group, 2));
    plan.forEach((group) => take(group, limit));

    sendOk(res, picks);
  }),
);

/* ------------------------------------------------------------------ */
/* Xuất lịch sử làm bài ra CSV                                         */
/* ------------------------------------------------------------------ */
function parseDate(value, label) {
  const str = queryString(value);
  if (!str) return undefined;
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) throw new AppError(`${label} không hợp lệ (dùng định dạng YYYY-MM-DD)`, 400);
  return date;
}

// GET /api/stats/history/export?subject=&from=&to=&sort=newest|oldest|score
router.get(
  '/history/export',
  asyncHandler(async (req, res) => {
    const filter = { user: targetUserId(req), status: 'graded' };
    const subject = queryString(req.query.subject);
    if (subject) filter.subject = assertObjectId(subject, 'subject');

    // Cùng cách lọc ngày với GET /api/stats/history để file tải về khớp với trang Lịch sử
    const from = parseDate(req.query.from, 'from');
    const to = parseDate(req.query.to, 'to');
    if (from || to) {
      filter.submittedAt = {};
      if (from) filter.submittedAt.$gte = from;
      if (to) filter.submittedAt.$lte = new Date(to.getTime() + 24 * 60 * 60 * 1000 - 1);
    }

    const sorts = {
      newest: { submittedAt: -1, _id: -1 },
      oldest: { submittedAt: 1, _id: 1 },
      score: { score: -1, submittedAt: -1, _id: -1 },
    };
    const sort = sorts[queryString(req.query.sort)] || sorts.newest;

    const rows = await Submission.find(filter)
      .sort(sort)
      .limit(5000)
      .populate('exam', 'title year')
      .populate('subject', 'name')
      .lean();

    const csv = toCsv(
      ['Đề thi', 'Môn', 'Năm', 'Điểm', 'Số câu đúng', 'Tổng số câu', 'Thời gian làm (giây)', 'Nộp lúc', 'Nộp trễ'],
      rows.map((s) => [
        s.exam ? s.exam.title : '(Đề đã bị xóa)',
        s.subject ? s.subject.name : '',
        s.exam && s.exam.year ? s.exam.year : '',
        s.score,
        s.correctCount,
        s.totalQuestions,
        s.timeSpentSeconds,
        s.submittedAt ? new Date(s.submittedAt).toISOString() : '',
        s.late ? 'Có' : 'Không',
      ]),
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="lich-su-lam-bai.csv"');
    res.send(csv);
  }),
);

module.exports = router;
