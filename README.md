# ExamGuard — Smart Exam Seating Analyzer

> Detect exam malpractice risks using **Dijkstra's Shortest Path Algorithm** on a seating grid.

---

## 🧠 How Dijkstra's Algorithm Is Used

The exam hall is modelled as a **weighted graph**:

- Every seat `(row, col)` is a **node**
- Adjacent seats (up, down, left, right, and all 4 diagonals) are connected by **edges with weight = 1**
- For any two students in the **same Subject Group**, Dijkstra's algorithm is run from seat A to find the minimum hop-distance to seat B

```
Graph Example (4×4 grid — partial view):

  (0,0) — (0,1) — (0,2)
    |  ╲  |  ╲  |
  (1,0) — (1,1) — (1,2)
    |  ╲  |  ╲  |
  (2,0) — (2,1) — (2,2)

Edge weight = 1 for all connections
```

**Risk Rule:**
- If `shortest_distance < threshold` AND students share the same `Subject Group` → **HIGH RISK**
- Otherwise → LOW risk or no comparison

---

## 👥 Why Subject Group Is Required

**Subject Group** is the central comparison key. Two students are only compared if they belong to the **exact same group**.

| Student | Subject       | Subject Group |
|---------|--------------|---------------|
| Alice   | Data Structures | CS-CORE     |
| Bob     | Algorithms      | CS-CORE     | ← Same group → COMPARED
| Carol   | Digital Circuits | ECE-CORE   | ← Different group → IGNORED

This avoids false positives. A CS student next to a Mechanical student is **not a risk**, even if they're physically adjacent.

**Subject Group examples:**
- `CS-CORE` — Core CS subjects (DSA, OS, etc.)
- `CS-ELEC` — CS elective subjects
- `ECE-CORE` — Core ECE subjects
- `MECH-CORE` — Core Mechanical subjects

You define the groups. The system compares only within groups.

---

## 🗺️ Seating as a Graph Model

```
Rows × Cols  →  Grid of nodes
Each node    →  One seat position (r, c)
Each edge    →  Physical adjacency (weight = 1)
Algorithm    →  Dijkstra's shortest path
Comparison   →  Only same Subject Group pairs
Output       →  Distance < threshold = HIGH RISK
```

The graph is built dynamically based on your chosen grid size. Diagonal adjacency is included because students can easily see answers diagonally in real exams.

---

## 📁 Project Structure

```
smart-exam-seating/
├── app.py                  # Flask backend + Dijkstra logic
├── templates/
│   └── index.html          # Dashboard UI (Tailwind CDN)
├── static/
│   ├── script.js           # Frontend logic
│   └── style.css           # Custom dark theme styles
├── requirements.txt        # Python dependencies
├── Procfile                # Gunicorn deployment config
├── runtime.txt             # Python version
└── README.md               # This file
```

---

## 🚀 Deployment Guide

### Option 1: Local Development (Fastest)

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Run the app
python app.py

# 3. Open in browser
http://localhost:5000
```

---

### Option 2: Replit (Recommended for Instant Deploy)

1. Go to [replit.com](https://replit.com) → **Create Repl** → **Import from GitHub** (or upload files manually)
2. Upload all files preserving the folder structure
3. In Replit Shell, run:
   ```bash
   pip install -r requirements.txt
   ```
4. In `.replit` config file, set:
   ```
   run = "gunicorn app:app --bind 0.0.0.0:8080"
   ```
5. Click **Run** — Replit assigns a public URL automatically

**Or use the Shell tab directly:**
```bash
gunicorn app:app --bind 0.0.0.0:8080
```

---

### Option 3: Render.com (Free Tier — Persistent)

1. Push your project to GitHub
2. Go to [render.com](https://render.com) → **New Web Service**
3. Connect your GitHub repo
4. Fill in settings:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app`
   - **Environment:** Python 3
5. Click **Deploy** — Render auto-detects `Procfile`

Render reads `runtime.txt` for Python version and `Procfile` for the start command.

---

### Option 4: Railway.app

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
2. Connect your repo
3. Railway auto-detects `Procfile` and `requirements.txt`
4. Set environment variables if needed:
   ```
   PORT=8000
   ```
5. Railway provides a public URL on deploy

**Manual deploy via Railway CLI:**
```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

---

## ⚙️ API Reference

### POST `/analyze`

**Request Body (JSON):**
```json
{
  "rows": 4,
  "cols": 5,
  "threshold": 3,
  "students": [
    {
      "name": "Alice",
      "dept": "CS",
      "subject": "Data Structures",
      "subject_group": "CS-CORE"
    }
  ]
}
```

**Response:**
```json
{
  "grid": [[...seat objects...]],
  "risk_pairs": [
    {
      "student_a": "Alice",
      "student_b": "Bob",
      "group": "CS-CORE",
      "distance": 2,
      "risk": "HIGH"
    }
  ],
  "stats": {
    "total_students": 20,
    "high_risk_pairs": 3,
    "total_pairs_checked": 8,
    "groups_analyzed": 4
  }
}
```

---

## 🎨 UI Features

- **Dark theme** with animated gradient background
- **Glassmorphism** card components
- **Colour-coded seats:** Green (Safe) · Yellow (Warning) · Red (High Risk)
- **Hover tooltips** with full student details
- **Animated grid** appearance with staggered delays
- **Live stats panel** after analysis
- **Risk pair list** sorted by severity

---

## 📋 Threshold Guide

| Threshold | Meaning |
|-----------|---------|
| 1 | Only direct neighbours (very strict) |
| 2 | Up to 2 seats away |
| 3 | Default — 3-seat radius |
| 5+ | Lenient — large hall zones |

Increase threshold for smaller halls; decrease for large lecture theatres.

---

## 🛠️ Built With

- **Python Flask** — Backend REST API
- **Dijkstra's Algorithm** — Shortest path computation
- **Tailwind CSS (CDN)** — Utility-first styling
- **Vanilla JavaScript** — Zero-dependency frontend
- **Gunicorn** — Production WSGI server
