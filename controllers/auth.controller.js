const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db/index");

const SALT_ROUNDS = 10;

async function register(req, res) {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email və şifrə tələb olunur" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Şifrə ən azı 6 simvol olmalıdır" });
    }
    const [existingRows] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existingRows.length > 0) {
      return res.status(409).json({ message: "Bu email artıq qeydiyyatdan keçib" });
    }
    const hashedPassword  = await bcrypt.hash(password, SALT_ROUNDS);

    const [result] = await db.query(
      "INSERT INTO users (email, password, name) VALUES (?, ?, ?)",
      [email, hashedPassword, name || null]
    );

    const token = jwt.sign(
      { userId: result.insertId, email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      token,
      user: { id: result.insertId, email, name: name || null },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email və şifrə tələb olunur" });
    }

    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: "Email və ya şifrə yanlışdır" });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ message: "Email və ya şifrə yanlışdır" });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function getMe(req, res) {
  try {
    const [rows] = await db.query(
      "SELECT id, email, name FROM users WHERE id = ?",
      [req.userId]
    );
    const user = rows[0];
    if (!user) {
      return res.status(404).json({ message: "İstifadəçi tapılmadı" });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { register, login, getMe };
