'use strict';
const children = require('../services/childService');

module.exports = {
  async list(req, res) {
    res.json({ children: await children.list(req.parentId) });
  },
  async create(req, res) {
    res.status(201).json({ child: await children.create(req.parentId, req.body) });
  },
  async update(req, res) {
    res.json({ child: await children.update(req.parentId, req.params.id, req.body) });
  },
  async remove(req, res) {
    await children.remove(req.parentId, req.params.id);
    res.status(204).end();
  },
};
