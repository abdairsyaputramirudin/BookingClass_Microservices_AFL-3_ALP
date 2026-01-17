const express = require("express");
const app = express();
app.use(express.json());

let classes = [
  { id: "C1", title: "Algoritma", quota: 3 },
  { id: "C2", title: "Microservices", quota: 2 },
];

app.get("/health", (req, res) =>
  res.json({ service: "classes", status: "ok" })
);

// list kelas
app.get("/classes", (req, res) => res.json(classes));

// detail kelas
app.get("/classes/:id", (req, res) => {
  const c = classes.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: "class not found" });
  res.json(c);
});

// reserve quota (dipanggil booking-service)
app.post("/classes/:id/reserve", (req, res) => {
  const c = classes.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: "class not found" });
  if (c.quota <= 0) return res.status(409).json({ error: "quota full" });
  c.quota -= 1;
  res.json({ message: "reserved", class: c });
});

const port = process.env.PORT || 3002;
app.listen(port, () => console.log(`class-service running on ${port}`));
