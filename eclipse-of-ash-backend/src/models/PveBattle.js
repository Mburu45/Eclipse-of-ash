const mongoose = require("mongoose");

const pveBattleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    enemy: {
      name: { type: String, required: true },
      level: { type: Number, required: true },
      hp: { type: Number, required: true, min: 0 },
      maxHp: { type: Number, required: true, min: 1 },
      mana: { type: Number, default: 0, min: 0 },
      maxMana: { type: Number, default: 0, min: 0 },
      attack: { type: Number, required: true, min: 1 },
      defense: { type: Number, required: true, min: 0 },
    },
    battleLog: { type: [String], default: [] },
    status: { type: String, enum: ["active", "finished"], default: "active" },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

module.exports = mongoose.model("PveBattle", pveBattleSchema);
