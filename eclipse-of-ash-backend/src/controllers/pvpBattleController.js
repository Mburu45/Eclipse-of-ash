const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");
const { ensureObjectIdParam, isNonEmptyString } = require("../utils/validators");
const {
  createPvpMatch,
  acceptPvpMatch,
  getPvpMatch,
  processPvpMove,
} = require("../services/pvpService");

const createMatch = asyncHandler(async (req, res) => {
  const { opponentCharacterId } = req.body;
  ensureObjectIdParam(opponentCharacterId, "opponentCharacterId");

  const match = await createPvpMatch(req.user.userId, opponentCharacterId);
  res.status(201).json({ match });
});

const move = asyncHandler(async (req, res) => {
  const { matchId, skillName } = req.body;
  ensureObjectIdParam(matchId, "matchId");
  if (!isNonEmptyString(skillName)) {
    throw new AppError("skillName is required", 400);
  }

  const match = await processPvpMove(matchId, req.user.userId, skillName.trim());
  res.status(200).json({ match });
});

const acceptMatch = asyncHandler(async (req, res) => {
  const { matchId } = req.body;
  ensureObjectIdParam(matchId, "matchId");

  const match = await acceptPvpMatch(matchId, req.user.userId);
  res.status(200).json({ match });
});

const getMatch = asyncHandler(async (req, res) => {
  const { matchId } = req.params;
  ensureObjectIdParam(matchId, "matchId");

  const match = await getPvpMatch(matchId, req.user.userId);
  res.status(200).json({ match });
});

module.exports = {
  createMatch,
  acceptMatch,
  move,
  getMatch,
};
