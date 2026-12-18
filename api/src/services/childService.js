'use strict';
/**
 * Child profiles, always scoped to the logged-in parent (SRS §2, §7.1).
 * A child that isn't the parent's — or doesn't exist, or has a malformed ID — is a 404.
 */
const mongoose = require('mongoose');
const ChildProfile = require('../models/ChildProfile');
const PlayerStats = require('../models/PlayerStats');
const Inventory = require('../models/Inventory');
const Attempt = require('../models/Attempt');
const LearningProgress = require('../models/LearningProgress');
const QuestProgress = require('../models/QuestProgress');
const Achievement = require('../models/Achievement');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { MAX_CHILDREN } = require('../validators/children');

const notFound = () => ApiError.notFound('Child not found.');

async function findOwnChild(parentId, childId) {
  if (!mongoose.isValidObjectId(childId)) throw notFound();
  const child = await ChildProfile.findOne({ _id: childId, parentId });
  if (!child) throw notFound();
  return child;
}

async function withStats(child) {
  const stats = await PlayerStats.findOne({ childId: child._id });
  return { ...child.toPublic(), stats: stats ? stats.toSummary() : null };
}

async function list(parentId) {
  const children = await ChildProfile.find({ parentId }).sort({ createdAt: 1 });
  const stats = await PlayerStats.find({ childId: { $in: children.map((c) => c._id) } });
  const byChild = new Map(stats.map((s) => [s.childId.toString(), s.toSummary()]));
  return children.map((c) => ({ ...c.toPublic(), stats: byChild.get(c._id.toString()) ?? null }));
}

async function create(parentId, { displayName, avatarId, grade }) {
  const count = await ChildProfile.countDocuments({ parentId });
  if (count >= MAX_CHILDREN) {
    throw new ApiError(
      409,
      'LIMIT_REACHED',
      `You can have up to ${MAX_CHILDREN} children on one account.`,
    );
  }

  const child = await ChildProfile.create({ parentId, displayName, avatarId, grade });
  try {
    await PlayerStats.create({ childId: child._id });
    await Inventory.create({ childId: child._id });
  } catch (err) {
    // Don't leave a half-made child behind.
    await removeChildData(child._id);
    throw err;
  }
  return withStats(child);
}

async function update(parentId, childId, changes) {
  const child = await findOwnChild(parentId, childId);
  Object.assign(child, changes);
  await child.save();
  return withStats(child);
}

async function removeChildData(childId) {
  await Promise.all([
    PlayerStats.deleteMany({ childId }),
    Inventory.deleteMany({ childId }),
    Attempt.deleteMany({ childId }),
    LearningProgress.deleteMany({ childId }),
    QuestProgress.deleteMany({ childId }),
    Achievement.deleteMany({ childId }),
  ]);
  await ChildProfile.deleteOne({ _id: childId });
}

/** Deletes the child and all their data for good (SRS §7.2). */
async function remove(parentId, childId) {
  const child = await findOwnChild(parentId, childId);
  await removeChildData(child._id);
  logger.info('child.deleted', { childId: child._id.toString() });
}

module.exports = { list, create, update, remove, findOwnChild };
