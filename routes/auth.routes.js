const express = require("express");
const router = express.Router();
const { register, login, getMe, googleSignIn } = require("../controllers/auth.controller.js");
const verifyToken = require("../middleware/auth.middleware.js");

router.post("/register", register);
router.post("/login", login);
router.post("/google-signin", googleSignIn);
router.get("/me", verifyToken, getMe);

module.exports = router;
