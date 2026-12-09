
require("dotenv").config();

const express = require("express");
const app = express();
const data = require("./db/db");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/task");
const userRoutes = require("./routes/user");
const cookieParser = require("cookie-parser");

app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/task", taskRoutes);
app.use("/api/v1/user", userRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "The data is running properly",
  });
});

const port = process.env.PORT || process.env.port || 20000;

data
  .connect()
  .then(() => {
    app.listen(port, () => {
      console.log(`APP is running on port ${port}`);
    });
  })
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
