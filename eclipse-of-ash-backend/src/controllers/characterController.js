const Character = require("../models/Character");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");
const { MEDIKIT_HEAL_RATIO, MAX_MEDIKITS } = require("../utils/constants");
const { clamp } = require("../services/combatService");

const getCharacter = asyncHandler(async (req, res) => {
  const character = await Character.findOne({ userId: req.user.userId });
  if (!character) {
    throw new AppError("Character not found", 404);
  }

  res.status(200).json({ character });
});

const useMedikit = asyncHandler(async (req, res) => {
  const character = await Character.findOne({ userId: req.user.userId });
  if (!character) {
    throw new AppError("Character not found", 404);
  }

  if (character.medikits <= 0) {
    throw new AppError("No medikits available", 400);
  }

  const healAmount = Math.floor(character.maxHp * MEDIKIT_HEAL_RATIO);
  character.hp = clamp(character.hp + healAmount, 0, character.maxHp);
  character.medikits = clamp(character.medikits - 1, 0, MAX_MEDIKITS);
  await character.save();

  res.status(200).json({
    message: "Medikit used",
    character,
  });
});

module.exports = {
  getCharacter,
  useMedikit,
};
