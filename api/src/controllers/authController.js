'use strict';
const Parent = require('../models/Parent');
const ApiError = require('../utils/ApiError');

function createAuthController(auth) {
  return {
    async register(req, res) {
      res.status(201).json(await auth.register(req.body));
    },
    async login(req, res) {
      res.json(await auth.login(req.body));
    },
    async refresh(req, res) {
      res.json(await auth.refresh(req.body.refreshToken));
    },
    async logout(req, res) {
      await auth.logout(req.parentId, req.body.refreshToken);
      res.status(204).end();
    },
    async updateMe(req, res) {
      res.json(await auth.updateName(req.parentId, req.body.name));
    },
    async changePassword(req, res) {
      res.json(await auth.changePassword(req.parentId, req.body));
    },
    async me(req, res) {
      const parent = await Parent.findOne({ _id: req.parentId, deletedAt: null });
      if (!parent) throw ApiError.unauthenticated();
      res.json({ parent: parent.toPublic() });
    },
  };
}

module.exports = { createAuthController };
