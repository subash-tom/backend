
const express = require("express");

const {
  createTask,
  getTask,
  deleteTask,
  getAllTaskStats,
  getRecentTasks,
  getTasksByStatus,
  updateTaskStatus,
} = require("../controller/taskController");

const { auth, authAdmin } = require("../middlewares/auth");

const router = express.Router();

router.post("/createTask", auth, authAdmin, createTask);

router.get("/getAllTasks", auth, getTask);

router.delete("/deleteTask", auth, authAdmin, deleteTask);

router.get("/getAllTaskStats", auth, getAllTaskStats);

router.get("/getRecentTasks", auth, getRecentTasks);

router.get("/status/:status", auth, getTasksByStatus);

router.patch("/updateStatus/:id", auth, updateTaskStatus);

module.exports = router;
