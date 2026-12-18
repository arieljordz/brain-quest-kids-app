'use strict';
const progress = require('../services/progressService');
const report = require('../services/reportService');

module.exports = {
  async get(req, res) {
    res.json(await progress.getProgress(req.parentId, req.params.id));
  },
  async report(req, res) {
    res.json(await report.getReport(req.parentId, req.params.id, req.query));
  },
  async addLessonResult(req, res) {
    res.json(await progress.addLessonResult(req.parentId, req.params.id, req.body));
  },
};
