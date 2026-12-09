// const express = require("express");
// const { createUser } = require("../controller/authController");
// const router = express.Router();
// router.post("/createUser", createUser);

// module.exports = router;
const express = require("express");
const {
  loginFunction,
  logoutFunction,
} = require("../controller/authController");

const router = express.Router();
router.post("/login", loginFunction);
router.post("/logout", logoutFunction);
module.exports = router;
