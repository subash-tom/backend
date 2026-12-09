const express = require("express");
const {
  createUser,
  getAllUsers,
  blockUser,
  unblockUser,
  deleteUsers,
  updateProfile,
} = require("../controller/userController");
const { auth, authAdmin } = require("../middlewares/auth");
const router = express.Router();

router.post("/createUser", auth, authAdmin, createUser);
router.get("/getAllUsers", auth, getAllUsers);
router.patch("/blockUser/:id", auth, authAdmin, blockUser);
router.patch("/unblockUser/:id", auth, authAdmin, unblockUser);
router.delete("/deleteUser", auth, authAdmin, deleteUsers);
router.patch("/updateProfile", auth, updateProfile);
module.exports = router;
