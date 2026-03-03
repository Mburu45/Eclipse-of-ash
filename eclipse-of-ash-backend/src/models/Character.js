const mongoose = require("mongoose");
const {
  MAX_LEVEL,
  MAX_SKILL_MASTERY,
  MAX_MEDIKITS,
  SKILL_DEFINITIONS,
} = require("../utils/constants");

const skillSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      enum: Object.keys(SKILL_DEFINITIONS),
    },
    masteryLevel: { type: Number, default: 1, min: 1, max: MAX_SKILL_MASTERY },
    usageCount: { type: Number, default: 0, min: 0 },
    cooldownRemaining: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const characterSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    level: { type: Number, default: 1, min: 1, max: MAX_LEVEL },
    xp: { type: Number, default: 0, min: 0 },
    gold: { type: Number, default: 0, min: 0 },
    hp: { type: Number, default: 120, min: 0 },
    maxHp: { type: Number, default: 120, min: 1 },
    mana: { type: Number, default: 100, min: 0 },
    maxMana: { type: Number, default: 100, min: 1 },
    attack: { type: Number, default: 18, min: 1 },
    defense: { type: Number, default: 12, min: 0 },
    medikits: { type: Number, default: 2, min: 0, max: MAX_MEDIKITS },
    skills: {
      type: [skillSchema],
      default: () =>
        Object.keys(SKILL_DEFINITIONS).map((name) => ({
          name,
          masteryLevel: 1,
          usageCount: 0,
          cooldownRemaining: 0,
        })),
    },
    cosmetics: {
      titles: { type: [String], default: [] },
      skins: { type: [String], default: [] },
      effects: { type: [String], default: [] },
      cosmeticPoints: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

module.exports = mongoose.model("Character", characterSchema);
