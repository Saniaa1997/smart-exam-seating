"""
Smart Exam Seating Analyzer - Flask Backend
Uses Dijkstra's Algorithm to detect students with same Subject Group
seated too close to each other.
"""

from flask import Flask, render_template, request, jsonify
import heapq
import math

app = Flask(__name__)


# ─────────────────────────────────────────
#  GRAPH MODEL
#  Seats are nodes in a 2D grid.
#  Adjacent seats (up/down/left/right + diagonals) are edges with weight 1.
#  Dijkstra finds the shortest hop-distance between any two seats.
# ─────────────────────────────────────────

def build_graph(rows, cols):
    """
    Build adjacency list for a rows×cols seating grid.
    Each seat (r, c) connects to all 8 neighbours with edge weight 1.
    """
    graph = {}
    for r in range(rows):
        for c in range(cols):
            node = (r, c)
            neighbours = []
            for dr in [-1, 0, 1]:
                for dc in [-1, 0, 1]:
                    if dr == 0 and dc == 0:
                        continue
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < rows and 0 <= nc < cols:
                        neighbours.append(((nr, nc), 1))   # weight = 1
            graph[node] = neighbours
    return graph


def dijkstra(graph, source):
    """
    Standard Dijkstra's algorithm.
    Returns a dict {node: shortest_distance_from_source}.
    Priority queue: (distance, node)
    """
    dist = {node: math.inf for node in graph}
    dist[source] = 0
    heap = [(0, source)]

    while heap:
        current_dist, u = heapq.heappop(heap)

        # Skip stale entries (already found shorter path)
        if current_dist > dist[u]:
            continue

        for v, weight in graph[u]:
            new_dist = current_dist + weight
            if new_dist < dist[v]:
                dist[v] = new_dist
                heapq.heappush(heap, (new_dist, v))

    return dist


def allocate_seats(students, rows, cols):
    """
    Sequentially assign students to seats row by row, left to right.
    Returns list of seat assignments: [{student, row, col}, ...]
    """
    assignments = []
    idx = 0
    for r in range(rows):
        for c in range(cols):
            if idx < len(students):
                assignments.append({
                    "student": students[idx],
                    "row": r,
                    "col": c
                })
                idx += 1
    return assignments


def analyze_seating(rows, cols, students, threshold):
    """
    Core analysis function:
    1. Allocate seats
    2. Build graph
    3. For every pair of students sharing the SAME subject_group,
       run Dijkstra from seat A and read distance to seat B.
    4. If distance < threshold → HIGH RISK
    Returns grid state + list of risky pairs.
    """
    assignments = allocate_seats(students, rows, cols)
    graph = build_graph(rows, cols)

    # Map seat position → student info
    seat_map = {}
    for a in assignments:
        seat_map[(a["row"], a["col"])] = a["student"]

    # Build a list of (seat_pos, student) for grouping
    seat_list = [(a["row"], a["col"], a["student"]) for a in assignments]

    # Group seats by subject_group (ONLY compare same group)
    group_seats = {}
    for r, c, stu in seat_list:
        g = stu.get("subject_group", "").strip()
        if g not in group_seats:
            group_seats[g] = []
        group_seats[g].append((r, c, stu))

    risk_pairs = []
    risky_seats = set()   # seats that appear in at least one risky pair

    # For each subject group, compare all pairs
    for group, members in group_seats.items():
        if not group or len(members) < 2:
            continue

        for i in range(len(members)):
            r1, c1, stu1 = members[i]
            # Run Dijkstra once from seat i for this group
            dist_from_i = dijkstra(graph, (r1, c1))

            for j in range(i + 1, len(members)):
                r2, c2, stu2 = members[j]
                distance = dist_from_i.get((r2, c2), math.inf)

                risk_level = "HIGH" if distance < threshold else "LOW"

                pair = {
                    "student_a": stu1["name"],
                    "dept_a": stu1["dept"],
                    "subject_a": stu1["subject"],
                    "group": group,
                    "seat_a": f"({r1+1},{c1+1})",
                    "student_b": stu2["name"],
                    "dept_b": stu2["dept"],
                    "subject_b": stu2["subject"],
                    "seat_b": f"({r2+1},{c2+1})",
                    "distance": distance,
                    "risk": risk_level
                }
                risk_pairs.append(pair)

                if risk_level == "HIGH":
                    risky_seats.add((r1, c1))
                    risky_seats.add((r2, c2))

    # Build grid payload for frontend
    grid = []
    for r in range(rows):
        row_data = []
        for c in range(cols):
            stu = seat_map.get((r, c))
            if stu:
                # Determine color status
                if (r, c) in risky_seats:
                    status = "high"
                else:
                    # Check if this seat has any LOW-risk same-group neighbour
                    same_group_present = any(
                        p["risk"] == "LOW" and (
                            p["seat_a"] == f"({r+1},{c+1})" or
                            p["seat_b"] == f"({r+1},{c+1})"
                        )
                        for p in risk_pairs
                    )
                    status = "warning" if same_group_present else "safe"

                row_data.append({
                    "occupied": True,
                    "name": stu["name"],
                    "dept": stu["dept"],
                    "subject": stu["subject"],
                    "subject_group": stu.get("subject_group", ""),
                    "status": status,
                    "row": r,
                    "col": c
                })
            else:
                row_data.append({"occupied": False, "row": r, "col": c})
        grid.append(row_data)

    # Sort risk_pairs: HIGH first, then by distance
    risk_pairs.sort(key=lambda x: (0 if x["risk"] == "HIGH" else 1, x["distance"]))

    stats = {
        "total_students": len(students),
        "total_seats": rows * cols,
        "high_risk_pairs": sum(1 for p in risk_pairs if p["risk"] == "HIGH"),
        "total_pairs_checked": len(risk_pairs),
        "groups_analyzed": len([g for g in group_seats if g and len(group_seats[g]) >= 2])
    }

    return {"grid": grid, "risk_pairs": risk_pairs, "stats": stats}


# ─────────────────────────────────────────
#  ROUTES
# ─────────────────────────────────────────

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/analyze", methods=["POST"])
def analyze():
    """
    POST /analyze
    Body (JSON):
    {
      "rows": int,
      "cols": int,
      "threshold": int,      # distance below which → HIGH RISK
      "students": [
        {
          "name": str,
          "dept": str,
          "subject": str,
          "subject_group": str   # REQUIRED – drives comparison logic
        }, ...
      ]
    }
    """
    data = request.get_json()

    rows = int(data.get("rows", 4))
    cols = int(data.get("cols", 5))
    threshold = int(data.get("threshold", 3))
    students = data.get("students", [])

    # Validation
    if rows < 1 or cols < 1:
        return jsonify({"error": "Rows and columns must be at least 1"}), 400
    if rows > 15 or cols > 15:
        return jsonify({"error": "Maximum grid size is 15×15"}), 400
    if not students:
        return jsonify({"error": "No students provided"}), 400

    # Validate each student has subject_group
    for s in students:
        if not s.get("subject_group", "").strip():
            return jsonify({
                "error": f"Student '{s.get('name', 'Unknown')}' is missing Subject Group"
            }), 400

    result = analyze_seating(rows, cols, students, threshold)
    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
