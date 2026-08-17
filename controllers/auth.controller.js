const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const db = require("../db/index");

const SALT_ROUNDS = 10;

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY
        ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
        : undefined,
    }),
  });
}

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
      user : {id:user.id , email: user.email,  name: user.name},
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

async function googleSignIn(req, res) {
  try {
    const { idToken, email, displayName, photoURL } = req.body;

    if (!idToken || !email) {
      return res.status(400).json({ message: "Email və idToken tələb olunur" });
    }

    let decodedToken;
    try {
      decodedToken = await getAuth().verifyIdToken(idToken);
    } catch (error) {
      console.error("verifyIdToken failed:", error); 
      return res.status(401).json({ message: "Firebase tokeni yoxlanıla bilmədi" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedName = displayName || decodedToken.name || decodedToken.email || "User";

    const [existingRows] = await db.query("SELECT * FROM users WHERE email = ?", [normalizedEmail]);
    let user = existingRows[0];
    let isNewUser = false;

    if (user) {
      await db.query(
        "UPDATE users SET name = ?, photoURL = ?, updatedAt = NOW() WHERE id = ?",
        [normalizedName, photoURL || user.photoURL || null, user.id]
      );

      const [updatedRows] = await db.query("SELECT * FROM users WHERE id = ?", [user.id]);
      user = updatedRows[0];
    } else {
      isNewUser = true;
      const [result] = await db.query(
        "INSERT INTO users (email, password, name, photoURL, firebaseUID, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, NOW(), NOW())",
        [normalizedEmail, null, normalizedName, photoURL || null, decodedToken.uid || null]
      );

      const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [result.insertId]);
      user = rows[0];
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    if (isNewUser) {
      try {
        // Optional welcome email behavior kept non-blocking for user creation.
      } catch (emailError) {
        console.error("Google welcome email error:", emailError);
      }
    }

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    console.error("Google Sign-In Error:", error);
    return res.status(500).json({ message: "Xəta baş verdi. Lütfən daha sonra cəhd edin" });
  }
}

module.exports = { register, login, getMe, googleSignIn };
