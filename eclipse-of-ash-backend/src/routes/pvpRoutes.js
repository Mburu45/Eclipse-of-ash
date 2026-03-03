const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
  createMatch,
  acceptMatch,
  move,
  getMatch,
} = require("../controllers/pvpBattleController");

const router = express.Router();

router.post("/create", protect, createMatch);
router.post("/accept", protect, acceptMatch);
router.post("/move", protect, move);
router.get("/:matchId", protect, getMatch);

module.exports = router;
