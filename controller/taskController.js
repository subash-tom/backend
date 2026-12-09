const User = require("../models/user");
const Task = require("../models/tasks");
exports.createTask = async (req, res) => {
  try {
    let checkUserDetails = req.user;
    const { taskName, taskDescription, priority, assignTo } = req.body;
    if (!taskName || !taskDescription || !priority || !assignTo) {
      return res.status(400).json({
        success: false,
        message: "Please provide all the required fields",
      });
    }
    const checkUser = await User.findOne({ _id: assignTo });
    if (!checkUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (checkUser.status === false) {
      return res.status(400).json({
        success: false,
        message: "User is inactive",
      });
    }
    const createTask = await Task.create({
      title: taskName,
      description: taskDescription,
      priority: priority,
      assignedTo: assignTo,
      assignedBy: checkUserDetails._id,
    });
    return res.status(200).json({
      success: true,
      message: "Task created successfully",
      data: createTask,
    });
  } catch (err) {
    return res.status(404).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getTask = async (req, res) => {
  try {
    let getAllTasks;

    if (req.user.role === "admin") {
      getAllTasks = await Task.find({})
        .populate("assignedTo", "name email")
        .populate("assignedBy", "name email");
    } else {
      getAllTasks = await Task.find({
        assignedTo: req.user._id,
      })
        .populate("assignedTo", "name email")
        .populate("assignedBy", "name email");
    }

    return res.status(200).json({
      success: true,
      data: getAllTasks,
      message: "Tasks fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { taskId } = req.body;

    if (!taskId) {
      return res.status(400).json({
        success: false,
        message: "Please provide taskId",
      });
    }

    // Find the task
    const checkTask = await Task.findById(taskId);

    if (!checkTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    // Allow admin to delete any task
    if (
      req.user.role !== "admin" &&
      checkTask.assignedTo.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this task",
      });
    }

    // Delete the task
    await Task.findByIdAndDelete(taskId);

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getAllTaskStats = async (req, res) => {
  try {
    // Check the logged-in user's role
    let filter = {};

    if (req.user.role !== "admin") {
      filter = {
        assignedTo: req.user.id,
      };
    }

    // Calculate task statistics
    const totalTasks = await Task.countDocuments(filter);

    const totalPendingTasks = await Task.countDocuments({
      ...filter,
      status: "pending",
    });

    const totalInProgressTasks = await Task.countDocuments({
      ...filter,
      status: "in-progress",
    });

    const totalCompletedTasks = await Task.countDocuments({
      ...filter,
      status: "completed",
    });

    return res.status(200).json({
      success: true,
      data: {
        totalTasks,
        totalPendingTasks,
        totalInProgressTasks,
        totalCompletedTasks,
      },
      message: "Task stats fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};


exports.getRecentTasks = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { assignedTo: req.user._id };

    const tasks = await Task.find(filter)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email");

    return res.status(200).json({
      success: true,
      data: tasks,
      message: "Recent 5 tasks fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};


// Filter Tasks Based on Status
exports.getTasksByStatus = async (req, res) => {
  try {
    const { status } = req.params;

    const allowedStatus = ["pending", "in-progress", "completed"];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task status",
      });
    }

    const filter =
      req.user.role === "admin"
        ? { status: status }
        : {
            status: status,
            assignedTo: req.user._id,
          };

    const tasks = await Task.find(filter)
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email");

    return res.status(200).json({
      success: true,
      data: tasks,
      message: "Tasks fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.updateTaskStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowedStatus = ["pending", "in-progress", "completed"];

    if (!allowedStatus.includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid task status" });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    if (
      req.user.role !== "admin" &&
      task.assignedTo.toString() !== req.user._id.toString()
    ) {
      return res
        .status(403)
        .json({ success: false, message: "You cannot update this task" });
    }

    task.status = status;
    await task.save();

    return res.status(200).json({
      success: true,
      message: "Task status updated successfully",
      data: task,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
