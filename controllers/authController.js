// controllers/authController.js — Handles user registration, login, logout, and email verification

const User = require("../models/User");
const jwt = require("jsonwebtoken");
const { sendVerificationEmail } = require("../services/emailService");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// Cookie options — secure + sameSite='none' required in production for cross-origin cookies
const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
});

const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const registerUser = async (req, res) => {
  const name = req.body.name || req.query.name;
  const email = req.body.email || req.query.email;
  const password = req.body.password || req.query.password;

  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ message: "Please provide name, email, and password" });
  }

  // TESTING MODE: Skip database operations
  if (process.env.NODE_ENV === 'development' && !process.env.MONGO_URI) {
    console.log(`TESTING MODE: Would register user ${name} with email ${email}`);
    console.log(`TESTING MODE: Generated verification code: 123456`);
    return res.status(201).json({
      message: "User registered successfully. Please check your email for verification code.",
      email: email,
      testing: true
    });
  }

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    const verificationCode = generateVerificationCode();
    const verificationCodeExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const user = await User.create({
      name,
      email,
      password,
      verificationCode,
      verificationCodeExpiry,
      isEmailVerified: false,
    });

    const emailResult = await sendVerificationEmail(email, verificationCode);

    if (!emailResult.success) {
      return res.status(500).json({
        message: "Account created but verification email could not be sent",
        error: emailResult.error,
      });
    }

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      message: "Account created. Verification code sent to your email.",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Server error during registration", error: error.message });
  }
};

const verifyEmail = async (req, res) => {
  const { email, code } = req.body;

  if (!email || !code) {
    return res.status(400).json({ message: "Please provide email and verification code" });
  }

  // TESTING MODE: Skip database operations
  if (process.env.NODE_ENV === 'development' && !process.env.MONGO_URI) {
    console.log(`TESTING MODE: Would verify email ${email} with code ${code}`);
    if (code === '123456') {
      const token = generateToken('test-user-id');
      res.cookie("token", token, getCookieOptions());
      return res.json({
        _id: 'test-user-id',
        name: 'Test User',
        email: email,
        isEmailVerified: true,
        token: token,
        testing: true
      });
    } else {
      return res.status(400).json({ message: "Invalid verification code (use 123456 for testing)" });
    }
  }

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: "Email is already verified" });
    }

    if (user.verificationCode !== code) {
      return res.status(400).json({ message: "Invalid verification code" });
    }

    if (new Date() > user.verificationCodeExpiry) {
      return res.status(400).json({ message: "Verification code has expired" });
    }

    user.isEmailVerified = true;
    user.verificationCode = null;
    user.verificationCodeExpiry = null;
    await user.save();

    const token = generateToken(user._id);
    res.cookie("token", token, getCookieOptions());

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      token,
      message: "Email verified successfully",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Server error during verification", error: error.message });
  }
};

const resendVerificationCode = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Please provide email" });
  }

  // TESTING MODE: Skip database operations
  if (process.env.NODE_ENV === 'development' && !process.env.MONGO_URI) {
    console.log(`TESTING MODE: Would resend verification code to ${email}`);
    console.log(`TESTING MODE: New verification code: 123456`);
    return res.json({
      message: "Verification code resent successfully",
      testing: true
    });
  }

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: "Email is already verified" });
    }

    const verificationCode = generateVerificationCode();
    const verificationCodeExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    user.verificationCode = verificationCode;
    user.verificationCodeExpiry = verificationCodeExpiry;
    await user.save();

    const emailResult = await sendVerificationEmail(email, verificationCode);

    if (!emailResult.success) {
      return res.status(500).json({
        message: "Could not send verification email",
        error: emailResult.error,
      });
    }

    return res.json({ message: "Verification code resent to your email" });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

const loginUser = async (req, res) => {
  const email = req.body.email || req.query.email;
  const password = req.body.password || req.query.password;

  if (!email || !password) {
    return res.status(400).json({ message: "Please provide email and password" });
  }

  try {
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      const token = generateToken(user._id);

      res.cookie("token", token, getCookieOptions());

      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        token,
      });
    } else {
      return res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Server error during login", error: error.message });
  }
};

const logoutUser = (req, res) => {
  res.cookie("token", "", {
    httpOnly: true,
    expires: new Date(0),
  });
  return res.json({ message: "Logged out successfully" });
};

module.exports = { registerUser, loginUser, logoutUser, verifyEmail, resendVerificationCode };
