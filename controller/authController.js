const { getClient } = require("../db/supabase");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { serializeUser } = require("../db/serializers");

exports.loginFunction = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all the details",
      });
    }

    const { data: row, error } = await getClient()
      .from("users")
      .select("id,name,email,password,status,role")
      .eq("email", email)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!row) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!row.status) {
      return res.status(403).json({
        success: false,
        message: "Your account is blocked",
      });
    }

    if (!(await bcrypt.compare(password, row.password))) {
      return res.status(401).json({
        success: false,
        message: "Password is wrong",
      });
    }

    const user = serializeUser(row);
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.cookie("pulseworks_token", token, {
      httpOnly: true,
      maxAge: 3600000,
      secure: false,
      sameSite: "lax",
    });

    return res.status(200).json({
      success: true,
      message: "User logged in successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (err) {
    console.error("Login failed:", err.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.logoutFunction = async (req, res) => {
  try {
    res.clearCookie("pulseworks_token", {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
    });

    return res.status(200).json({
      success: true,
      message: "User logged out successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
