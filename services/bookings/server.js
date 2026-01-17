const express = require("express");
const app = express();
app.use(express.json());

const AUTH_URL = process.env.AUTH_URL || "http://auth-service:3001";
const CLASS_URL = process.env.CLASS_URL || "http://class-service:3002";
const NOTIF_URL = process.env.NOTIF_URL || "http://notification-service:3004";

let bookings = [];

app.get("/health", (req, res) =>
  res.json({ service: "bookings", status: "ok" })
);

// helper verify token ke auth-service
async function verifyToken(authHeader) {
  const resp = await fetch(`${AUTH_URL}/auth/verify`, {
    headers: { Authorization: authHeader || "" },
  });
  if (!resp.ok) return null;
  const data = await resp.json().catch(() => null);
  return data && data.valid ? data.user : null;
}

// Create booking: butuh JWT
// Header: Authorization: Bearer <token>
// Body: { classId }
app.post("/bookings", async (req, res) => {
  try {
    const user = await verifyToken(req.headers.authorization);
    if (!user) return res.status(401).json({ error: "unauthorized" });

    const { classId } = req.body || {};
    if (!classId) return res.status(400).json({ error: "classId required" });

    // reserve quota ke class-service
    const reserveResp = await fetch(`${CLASS_URL}/classes/${classId}/reserve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: user.username }),
    });

    if (!reserveResp.ok) {
      const err = await reserveResp.json().catch(() => ({}));
      return res.status(reserveResp.status).json({
        error: "reserve failed",
        detail: err,
      });
    }

    const booking = {
      id: `B${bookings.length + 1}`,
      username: user.username,
      classId,
      createdAt: new Date().toISOString(),
    };
    bookings.push(booking);

    // best-effort notify
    fetch(`${NOTIF_URL}/notifications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "BOOKING_CREATED", booking }),
    }).catch(() => {});

    res.status(201).json({ message: "booking created", booking });
  } catch (e) {
    res.status(500).json({ error: "internal error", detail: String(e) });
  }
});

// list bookings (opsional filter username)
app.get("/bookings", (req, res) => {
  const { username } = req.query;
  if (!username) return res.json(bookings);
  res.json(bookings.filter((b) => b.username === username));
});

const port = process.env.PORT || 3003;
app.listen(port, () => console.log(`booking-service running on ${port}`));
