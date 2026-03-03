const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");
const { isNonEmptyString } = require("../utils/validators");
const { startPveBattle, executePveTurn } = require("../services/pveService");

const startBattle = asyncHandler(async (req, res) => {
  const battle = await startPveBattle(req.user.userId);
  res.status(201).json({ battle });
});

const move = asyncHandler(async (req, res) => {
  const { skillName } = req.body;
  if (!isNonEmptyString(skillName)) {
    throw new AppError("skillName is required", 400);
  }

  const result = await executePveTurn(req.user.userId, skillName.trim());
  res.status(200).json(result);
});

module.exports = {
  startBattle,
  move,
};
