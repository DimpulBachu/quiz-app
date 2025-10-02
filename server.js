const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

const db = new sqlite3.Database(":memory:"); // in-memory DB, no install needed

// Create questions table and sample data
db.serialize(() => {
  db.run(`CREATE TABLE questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT,
    options TEXT,
    correct_option INTEGER
  )`);

  const stmt = db.prepare("INSERT INTO questions (text, options, correct_option) VALUES (?, ?, ?)");
  stmt.run("What is 2 + 2?", JSON.stringify(["2", "3", "4", "5"]), 2);
  stmt.run("What is the capital of India?", JSON.stringify(["Delhi", "Mumbai", "Bangalore", "Chennai"]), 0);
  stmt.run("What color is the sky?", JSON.stringify(["Blue", "Green", "Red", "Yellow"]), 0);
  stmt.finalize();
});

// GET all questions
app.get("/api/quiz", (req, res) => {
  db.all("SELECT id, text, options FROM questions", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const questions = rows.map(q => ({ ...q, options: JSON.parse(q.options) }));
    res.json(questions);
  });
});

// POST submit answers
app.post("/api/quiz/submit", (req, res) => {
  const userAnswers = req.body.answers;
  db.all("SELECT id, correct_option FROM questions", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    let score = 0;
    const details = rows.map((q, idx) => {
      const correct = q.correct_option === userAnswers[idx];
      if (correct) score++;
      return { questionId: q.id, correct };
    });
    res.json({ score, total: rows.length, details });
  });
});

app.listen(5000, () => console.log("Backend running on http://localhost:5000"));
