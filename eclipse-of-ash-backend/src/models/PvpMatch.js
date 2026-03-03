const mongoose = require("mongoose");

const battleLogSchema = new mongoose.Schema(
  {
    turn: { type: Number, required: true },
    actor: { type: String, required: true },
    action: { type: String, required: true },
    damage: { type: Number, default: 0 },
    targetHp: { type: Number, default: 0 },
  },
  { _id: false, timestamps: true }
);

const fighterStateSchema = new mongoose.Schema(
  {
    hp: { type: Number, required: true, min: 0 },
    mana: { type: Number, required: true, min: 0 },
    skillCooldowns: { type: Map, of: Number, default: {} },
  },
  { _id: false }
);

const pvpMatchSchema = new mongoose.Schema(
  {
    player1: { type: mongoose.Schema.Types.ObjectId, ref: "Character", required: true },
    player2: { type: mongoose.Schema.Types.ObjectId, ref: "Character", required: true },
    player1State: { type: fighterStateSchema, required: true },
    player2State: { type: fighterStateSchema, required: true },
    currentTurn: { type: String, enum: ["player1", "player2"], default: "player1" },
    turnCount: { type: Number, default: 1, min: 1 },
    battleLog: { type: [battleLogSchema], default: [] },
    status: { type: String, enum: ["pending", "active", "finished"], default: "pending" },
    winner: { type: mongoose.Schema.Types.ObjectId, ref: "Character", default: null },
    acceptedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

module.exports = mongoose.model("PvpMatch", pvpMatchSchema);
