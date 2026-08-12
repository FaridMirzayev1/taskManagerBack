require("dotenv").config();
const express = require("express");
const cors = require("cors");
const tasksRouter = require("./routes/tasks.routes");
const authRouter = require("./routes/auth.routes");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/tasks", tasksRouter);

app.get("/", (req, res) => {
  res.send("It was joined backend");
});

app.listen(PORT, () => {
  console.log(`Server http://localhost:${PORT} ünvanında işləyir`);
});
