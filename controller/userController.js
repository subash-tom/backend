const { getClient } = require("../db/supabase");
const { serializeUser } = require("../db/serializers");
const bcrypt = require("bcrypt");

const userFields = "id,name,email,role,status";

exports.createUser = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin can create users",
      });
    }

    const { email, name, password } = req.body;

    if (!email || !name || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all the required fields",
      });
    }

    const supabase = getClient();
    const { data: existingUser, error: lookupError } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const { data: createdUser, error } = await supabase
      .from("users")
      .insert({
        email,
        name,
        password: hashedPassword,
        status: true,
        role: "user",
      })
      .select(userFields)
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "Email already exists",
        });
      }
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: serializeUser(createdUser),
    });
  } catch (err) {
    console.error("Create user failed:", err.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const { data, error } = await getClient()
      .from("users")
      .select(userFields);

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(serializeUser),
      message: "Users fetched successfully",
    });
  } catch (err) {
    console.error("Fetch users failed:", err.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const setUserStatus = async (req, res, status) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: `Only admin can ${status ? "unblock" : "block"} users`,
    });
  }

  const { id } = req.params;
  const supabase = getClient();
  const { data: existingUser, error: lookupError } = await supabase
    .from("users")
    .select("id,role")
    .eq("id", id)
    .maybeSingle();

  if (lookupError) {
    throw lookupError;
  }

  if (!existingUser) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  if (existingUser.role === "admin") {
    return res.status(403).json({
      success: false,
      message: status
        ? "Admin accounts cannot be modified"
        : "Admin accounts cannot be blocked",
    });
  }

  const { data: updatedUser, error } = await supabase
    .from("users")
    .update({ status })
    .eq("id", id)
    .select(userFields)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!updatedUser) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: status ? "User unblocked successfully" : "User blocked successfully",
    data: serializeUser(updatedUser),
  });
};

exports.blockUser = async (req, res) => {
  try {
    return await setUserStatus(req, res, false);
  } catch (err) {
    console.error("Block user failed:", err.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.unblockUser = async (req, res) => {
  try {
    return await setUserStatus(req, res, true);
  } catch (err) {
    console.error("Unblock user failed:", err.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.deleteUsers = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin can delete users",
      });
    }

    const { id } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Please provide id",
      });
    }

    const supabase = getClient();
    const { data: existingUser, error: lookupError } = await supabase
      .from("users")
      .select("id,role")
      .eq("id", id)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (existingUser.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin accounts cannot be deleted",
      });
    }

    const { error } = await supabase.from("users").delete().eq("id", id);

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (err) {
    console.error("Delete user failed:", err.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Please provide name",
      });
    }

    const { data: updatedUser, error } = await getClient()
      .from("users")
      .update({ name })
      .eq("id", req.user._id)
      .select(userFields)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: serializeUser(updatedUser),
    });
  } catch (err) {
    console.error("Update profile failed:", err.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
