const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Character = require("../models/Character");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");
const { requireBodyFields } = require("../utils/validators");

const generateToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

const register = asyncHandler(async (req, res) => {
  requireBodyFields(req.body, ["username", "email", "password"]);
  const { username, email, password } = req.body;

  if (password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }

  const exists = await User.findOne({
    $or: [{ username: username.trim() }, { email: email.toLowerCase().trim() }],
  });

  if (exists) {
    throw new AppError("Username or email already in use", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({
    username: username.trim(),
    email: email.toLowerCase().trim(),
    password: hashedPassword,
  });

  await Character.create({ userId: user._id });

  res.status(201).json({
    message: "User registered successfully",
    token: generateToken(user._id),
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  requireBodyFields(req.body, ["email", "password"]);
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  res.status(200).json({
    message: "Login successful",
    token: generateToken(user._id),
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
    },
  });
});

module.exports = {
  register,
  login,
};
