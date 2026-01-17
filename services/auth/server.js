const express = require("express");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || "supersecret123";

app.get("/health", (req, res) => {
  res.json({ service: "auth", status: "ok" });
});

// dummy register
app.post("/auth/register", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: "username & password required" });
  }
  res.status(201).json({ message: "registered (dummy)", username });
});

// login -> keluarkan JWT
app.post("/auth/login", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: "username & password required" });
  }

  // untuk prakter : semua user diterima
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: "1h" });
  res.json({ message: "login ok", token });
});

// verify token (dipakai booking-service)
app.get("/auth/verify", (req, res) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : "";

  if (!token) return res.status(401).json({ error: "missing token" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ valid: true, user: decoded });
  } catch (e) {
    res.status(401).json({ valid: false, error: "invalid token" });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`auth-service running on ${port}`));

// alias login supaya tidak 404 kalau path beda
app.post("/login", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: "username & password required" });
  }
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: "1h" });
  res.json({ message: "login ok", token });
});
