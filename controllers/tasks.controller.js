const db = require("../db/index");

async function getAllTasks(req, res) {
  try {
    const [tasks] = await db.query("SELECT * FROM tasks WHERE userId = ?", [req.userId]);
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function getTaskById(req, res) {
  try {
    const [rows] = await db.query(
      "SELECT * FROM tasks WHERE id = ? AND userId = ?",
      [req.params.id, req.userId]
    );
    if (rows.length === 0) return res.status(404).json({ message: "Task not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function createTask(req, res) {
  try {
    const { title, description, priority, status, dueDate } = req.body;



    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    const [result] = await db.query(
      `INSERT INTO tasks (title, description, priority, status, dueDate, userId)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        title,
        description || null,
        priority || "medium",
        status || "todo",
        dueDate || "",
        req.userId,
      ]
    );

    const [rows] = await db.query("SELECT * FROM tasks WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
  console.error(err);
  res.status(500).json({ message: err.message });
}
}

async function updateTask(req, res) {
  try {
    const [existingRows] = await db.query(
      "SELECT * FROM tasks WHERE id = ? AND userId = ?",
      [req.params.id, req.userId]
    );
    const existing = existingRows[0];
    if (!existing) return res.status(404).json({ message: "Task not found" });

    const { title, description, priority, status, dueDate } = req.body;

    const updatedTitle = title !== undefined ? title : existing.title;
    const updatedDescription = description !== undefined ? description : existing.description;
    const updatedPriority = priority !== undefined ? priority : existing.priority;
    const updatedStatus = status !== undefined ? status : existing.status;
    const updatedDueDate = dueDate === "" ? null : dueDate !== undefined ? dueDate : existing.dueDate;
//  const updatedDueDate = dueDate === "" ? null : 
    await db.query(
      `UPDATE tasks
       SET title = ?, description = ?, priority = ?, status = ?, dueDate = ?
       WHERE id = ? AND userId = ?`,
      [
        updatedTitle,
        updatedDescription, 
        updatedPriority,
        updatedStatus,
        updatedDueDate,
        req.params.id,
        req.userId,
      ]
    );

    const [updatedRows] = await db.query("SELECT * FROM tasks WHERE id = ?", [req.params.id]);
    res.json(updatedRows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
}

async function deleteTask(req, res) {
  try {
    const [result] = await db.query(
      "DELETE FROM tasks WHERE id = ? AND userId = ?",
      [req.params.id, req.userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};
