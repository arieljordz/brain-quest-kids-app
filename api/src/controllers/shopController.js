'use strict';
const shop = require('../services/shopService');

module.exports = {
  async buy(req, res) {
    res.status(201).json(await shop.buyItem(req.parentId, req.params.id, req.body.itemId));
  },
  async setEquipped(req, res) {
    res.json(await shop.setEquipped(req.parentId, req.params.id, req.body));
  },
};
