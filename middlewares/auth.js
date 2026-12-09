
const jwt = require("jsonwebtoken");
const { getClient } = require("../db/supabase");
const { serializeUser } = require("../db/serializers");

exports.auth = async (req, res, next) => {
  try {
    const token = req.cookies?.pulseworks_token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    const { data: row, error } = await getClient()
      .from("users")
      .select("id,name,email,status,role")
      .eq("id", payload.id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    const user = serializeUser(row);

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
    console.error("Authentication lookup failed:", err.message);
    return res.status(500).json({
      success: false,
      message: "Unable to verify user",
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
