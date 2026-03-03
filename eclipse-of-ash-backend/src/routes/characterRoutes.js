const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { getCharacter, useMedikit } = require("../controllers/characterController");

const router = express.Router();

router.get("/", protect, getCharacter);
router.post("/use-medikit", protect, useMedikit);

module.exports = router;
