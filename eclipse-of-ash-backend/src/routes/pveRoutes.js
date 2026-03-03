const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { startBattle, move } = require("../controllers/pveBattleController");

const router = express.Router();

router.post("/start", protect, startBattle);
router.post("/move", protect, move);

module.exports = router;
