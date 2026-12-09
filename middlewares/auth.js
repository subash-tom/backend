
const jwt = require("jsonwebtoken");
const User = require("../models/user");

exports.auth = async (req, res, next) => {
  try {
    const token = req.cookies?.pulseworks_token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      });
    }

    const p = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(p.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "No user found",
      });
    }

    if (!user.status) {
      return res.status(403).json({
        success: false,
        message: "Your account is blocked",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

exports.authAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "This route is only for admin users",
    });
  }

  next();
};

exports.authUsers = (req, res, next) => {
  if (req.user.role !== "user") {
    return res.status(403).json({
      success: false,
      message: "This route is only for users",
    });
  }

  next();
};
