const { getClient } = require("../db/supabase");
const { serializeTask } = require("../db/serializers");

const taskFields =
  "*,assignedToUser:users!tasks_assigned_to_fkey(name,email),assignedByUser:users!tasks_assigned_by_fkey(name,email)";

exports.createTask = async (req, res) => {
  try {
    const { taskName, taskDescription, priority, assignTo } = req.body;

    if (!taskName || !taskDescription || !priority || !assignTo) {
      return res.status(400).json({
        success: false,
        message: "Please provide all the required fields",
      });
    }

    const supabase = getClient();
    const { data: assignedUser, error: userError } = await supabase
      .from("users")
      .select("id,status")
      .eq("id", assignTo)
      .maybeSingle();

    if (userError) {
      throw userError;
    }

    if (!assignedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!assignedUser.status) {
      return res.status(400).json({
        success: false,
        message: "User is inactive",
      });
    }

    const { data: task, error } = await supabase
      .from("tasks")
      .insert({
        title: taskName,
        description: taskDescription,
        priority,
        assigned_to: assignTo,
        assigned_by: req.user._id,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23514") {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority",
        });
      }
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: "Task created successfully",
      data: serializeTask(task),
    });
  } catch (err) {
    console.error("Create task failed:", err.message);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getTask = async (req, res) => {
  try {
    let query = getClient().from("tasks").select(taskFields);

    if (req.user.role !== "admin") {
      query = query.eq("assigned_to", req.user._id);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(serializeTask),
      message: "Tasks fetched successfully",
    });
  } catch (err) {
    console.error("Fetch tasks failed:", err.message);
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

    const { data: task, error: lookupError } = await getClient()
      .from("tasks")
      .select("id,assigned_to")
      .eq("id", taskId)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      task.assigned_to !== req.user._id
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this task",
      });
    }

    const { error } = await getClient().from("tasks").delete().eq("id", taskId);

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (err) {
    console.error("Delete task failed:", err.message);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getAllTaskStats = async (req, res) => {
  try {
    const supabase = getClient();
    const buildCountQuery = (status) => {
      let query = supabase
        .from("tasks")
        .select("id", { count: "exact", head: true });

      if (req.user.role !== "admin") {
        query = query.eq("assigned_to", req.user._id);
      }

      if (status) {
        query = query.eq("status", status);
      }

      return query;
    };

    const results = await Promise.all([
      buildCountQuery(),
      buildCountQuery("pending"),
      buildCountQuery("in-progress"),
      buildCountQuery("completed"),
    ]);

    const failedResult = results.find((result) => result.error);
    if (failedResult) {
      throw failedResult.error;
    }

    return res.status(200).json({
      success: true,
      data: {
        totalTasks: results[0].count,
        totalPendingTasks: results[1].count,
        totalInProgressTasks: results[2].count,
        totalCompletedTasks: results[3].count,
      },
      message: "Task stats fetched successfully",
    });
  } catch (err) {
    console.error("Fetch task stats failed:", err.message);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getRecentTasks = async (req, res) => {
  try {
    let query = getClient()
      .from("tasks")
      .select(taskFields)
      .order("created_at", { ascending: false })
      .limit(5);

    if (req.user.role !== "admin") {
      query = query.eq("assigned_to", req.user._id);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(serializeTask),
      message: "Recent 5 tasks fetched successfully",
    });
  } catch (err) {
    console.error("Fetch recent tasks failed:", err.message);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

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

    let query = getClient()
      .from("tasks")
      .select(taskFields)
      .eq("status", status);

    if (req.user.role !== "admin") {
      query = query.eq("assigned_to", req.user._id);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(serializeTask),
      message: "Tasks fetched successfully",
    });
  } catch (err) {
    console.error("Fetch tasks by status failed:", err.message);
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
      return res.status(400).json({
        success: false,
        message: "Invalid task status",
      });
    }

    const supabase = getClient();
    const { data: task, error: lookupError } = await supabase
      .from("tasks")
      .select("id,assigned_to")
      .eq("id", id)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    if (req.user.role !== "admin" && task.assigned_to !== req.user._id) {
      return res.status(403).json({
        success: false,
        message: "You cannot update this task",
      });
    }

    const { data: updatedTask, error } = await supabase
      .from("tasks")
      .update({ status })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: "Task status updated successfully",
      data: serializeTask(updatedTask),
    });
  } catch (err) {
    console.error("Update task status failed:", err.message);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
