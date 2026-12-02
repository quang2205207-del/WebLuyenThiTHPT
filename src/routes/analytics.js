// Backend phần của Tuấn: xếp hạng, streak, thống kê 1 đề, gợi ý đề, xuất CSV (gắn vào /api/stats)
const express = require('express');
const mongoose = require('mongoose');
const Submission = require('../models/Submission');
const Exam = require('../models/Exam');
const asyncHandler = require('../utils/asyncHandler');
const { sendOk, round2 } = require('../utils/http');
const { protect } = require('../middleware/auth');
const { toDayKey, computeStreaks, buildHistogram, findRank } = require('../utils/statsMath');

const router = express.Router();
router.use(protect); // mọi route bên dưới đều cần đăng nhập

const oid = (id) => new mongoose.Types.ObjectId(id); // aggregate không tự ép string -> ObjectId

// Bảng xếp hạng: mỗi người lấy bài tốt nhất của từng đề; có exam thì xếp theo đề, không thì theo điểm TB
function ranking(exam, subject) {
  const match = { status: 'graded' };
  if (exam) match.exam = oid(exam);
  if (subject) match.subject = oid(subject);
  const pipeline = [
    { $match: match },
    { $sort: { score: -1, timeSpentSeconds: 1 } },
    { $group: { _id: { user: '$user', exam: '$exam' }, score: { $first: '$score' }, timeSpentSeconds: { $first: '$timeSpentSeconds' } } },
  ];
  if (exam) pipeline.push({ $project: { _id: 0, user: '$_id.user', score: 1, examsTaken: { $literal: 1 } } });
  else pipeline.push({ $group: { _id: '$_id.user', score: { $avg: '$score' }, examsTaken: { $sum: 1 } } }, { $project: { _id: 0, user: '$_id', score: 1, examsTaken: 1 } });
  pipeline.push({ $sort: { score: -1, examsTaken: -1 } });
  return Submission.aggregate(pipeline);
}

// GET /api/stats/leaderboard/me?exam=&subject= -> hạng của tôi
router.get('/leaderboard/me', asyncHandler(async (req, res) => {
  const rows = await ranking(req.query.exam, req.query.subject);
  const rank = findRank(rows, req.user._id);
  const mine = rank && rows[rank - 1];
  sendOk(res, { rank, total: rows.length, score: mine ? round2(mine.score) : null, examsTaken: mine ? mine.examsTaken : 0 });
}));

// GET /api/stats/activity -> chuỗi ngày luyện tập liên tiếp
router.get('/activity', asyncHandler(async (req, res) => {
  const rows = await Submission.aggregate([
    { $match: { user: req.user._id, status: 'graded', submittedAt: { $ne: null } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt', timezone: 'Asia/Ho_Chi_Minh' } } } },
  ]);
  const { current, longest } = computeStreaks(rows.map((r) => r._id), toDayKey(new Date()));
  sendOk(res, { currentStreak: current, longestStreak: longest, activeDays: rows.length });
}));

// GET /api/stats/exams/:id -> thống kê 1 đề: tổng quan, phổ điểm, hạng của tôi
router.get('/exams/:id', asyncHandler(async (req, res) => {
  const exam = await Exam.findOne({ _id: req.params.id, isPublished: true }).populate('subject', 'name').lean();
  if (!exam) return res.status(404).json({ success: false, message: 'Không tìm thấy đề thi' });
  const match = { exam: exam._id, status: 'graded' };
  const [subs, rows] = await Promise.all([Submission.find(match).select('user score timeSpentSeconds').lean(), ranking(String(exam._id))]);
  const scores = subs.map((s) => s.score);
  const mine = subs.filter((s) => String(s.user) === String(req.user._id));
  sendOk(res, {
    exam: { id: exam._id, title: exam.title, subject: exam.subject, questionCount: exam.questionCount },
    summary: {
      attempts: subs.length,
      participants: rows.length,
      avgScore: round2(scores.reduce((a, b) => a + b, 0) / (scores.length || 1)),
      maxScore: Math.max(0, ...scores),
    },
    distribution: buildHistogram(scores),
    mine: { attempts: mine.length, bestScore: mine.length ? Math.max(...mine.map((s) => s.score)) : null, rank: findRank(rows, req.user._id) },
  });
}));

// GET /api/stats/recommendations -> đề chưa làm, ưu tiên môn có điểm TB thấp nhất
router.get('/recommendations', asyncHandler(async (req, res) => {
  const [perSubject, taken, exams] = await Promise.all([
    Submission.aggregate([
      { $match: { user: req.user._id, status: 'graded', subject: { $ne: null } } },
      { $group: { _id: '$subject', avg: { $avg: '$score' } } },
    ]),
    Submission.distinct('exam', { user: req.user._id, status: 'graded' }),
    Exam.find({ isPublished: true }).populate('subject', 'name').lean(),
  ]);
  const avg = new Map(perSubject.map((r) => [String(r._id), r.avg]));
  const done = new Set(taken.map(String));
  const list = exams
    .filter((e) => !done.has(String(e._id)))
    .sort((a, b) => (avg.get(String(a.subject?._id)) ?? 11) - (avg.get(String(b.subject?._id)) ?? 11))
    .slice(0, 6)
    .map((e) => {
      const a = avg.get(String(e.subject?._id));
      return { ...e, reason: a === undefined ? 'Bạn chưa thử môn này' : `Môn ${e.subject.name}: điểm trung bình ${round2(a)}` };
    });
  sendOk(res, list);
}));

// GET /api/stats/history/export -> tải lịch sử làm bài dạng CSV (BOM để Excel đọc đúng tiếng Việt)
router.get('/history/export', asyncHandler(async (req, res) => {
  const rows = await Submission.find({ user: req.user._id, status: 'graded' }).sort({ submittedAt: -1 }).populate('exam', 'title').populate('subject', 'name').lean();
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Đề thi', 'Môn', 'Điểm', 'Số câu đúng', 'Thời gian (giây)', 'Nộp lúc']].concat(
    rows.map((s) => [s.exam?.title, s.subject?.name, s.score, s.correctCount, s.timeSpentSeconds, s.submittedAt?.toISOString()]),
  );
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="lich-su.csv"' });
  res.send(`﻿${lines.map((l) => l.map(cell).join(',')).join('\r\n')}`);
}));

module.exports = router;
