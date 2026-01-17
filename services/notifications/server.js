const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
app.use(express.json());

let received = [];

app.get("/health", (req, res) =>
  res.json({ service: "notifications", status: "ok" })
);

// Terima notifikasi dari booking-service
app.post("/notifications", (req, res) => {
  const payload = { ...req.body, at: new Date().toISOString() };
  received.push(payload);

  // broadcast ke semua websocket client
  broadcast(JSON.stringify(payload));

  res.json({ message: "notification received", total: received.length });
});

// Lihat list notifikasi
app.get("/notifications", (req, res) => res.json(received));

const server = http.createServer(app);

// WebSocket endpoint: /ws
const wss = new WebSocket.Server({ server, path: "/ws" });

function broadcast(message) {
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "CONNECTED", at: new Date().toISOString() }));
});

const port = process.env.PORT || 3004;
server.listen(port, () =>
  console.log(`notification-service running on ${port}`)
);
