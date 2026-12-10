"""Shower Meter for T3 Code: estimates AI water use from T3's own history.

Reads ~/.t3/userdata/statev2.sqlite read-only. T3 records turns and tool calls,
not raw model requests, so: requests ~= tool calls + one final answer per turn.
Water per request: 0.97 ml data-center cooling + 11 ml for the power (OpenAI,
Dec 2026, average query). A shower is 60 L. A vibe, not an audit.
"""
import os, sqlite3, sys

ML_PER_REQUEST = 0.97 + 11
ML_PER_SHOWER = 60_000
TOOL_TYPES = ("command_execution", "dynamic_tool", "file_change", "file_search", "web_search", "subagent")
NAMES = {"claudeAgent": "Claude", "codex": "Codex", "antigravity": "Antigravity"}

def verdict(ml):
    if ml < 5: return "Less than a teaspoon. A sneeze is wetter."
    if ml < 50: return f"{ml / 4.93:.1f} teaspoons. Your houseplant is unimpressed."
    if ml < 250: return "About an espresso. Not even a rinse."
    if ml < 500: return "One glass of water. Stay hydrated, data center."
    if ml < 6_000: return "A few seconds under the shower head. Hair still dry."
    if ml < 30_000: return "Enough to rinse the shampoo out. Barely."
    if ml < ML_PER_SHOWER: return "Most of a shower. Conditioner is pending."
    if ml < 10 * ML_PER_SHOWER: return "Several full showers. Somewhere a rubber duck is proud of you."
    if ml < 100 * ML_PER_SHOWER: return "A shower a day for weeks. Your code is clean, at least spiritually."
    return "That's a lot of showers. Still less than one hamburger. Carry on."

def showers(ml):
    s = ml / ML_PER_SHOWER
    return f"{s:.2f}" if s >= 0.01 else f"{s:.4f}"

def main():
    db = os.path.join(os.path.expanduser("~"), ".t3", "userdata", "statev2.sqlite")
    c = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
    marks = ",".join("?" * len(TOOL_TYPES))
    q = f"""
      select r.provider,
             count(distinct r.run_id) as turns,
             (select count(*) from orchestration_v2_projection_turn_items i
                join orchestration_v2_projection_runs r2 on r2.run_id = i.run_id
               where r2.provider = r.provider and i.type in ({marks}) {{since_i}}) as tools
        from orchestration_v2_projection_runs r
       where 1 = 1 {{since_r}}
       group by r.provider order by turns desc"""
    rows = []
    for label, cut in (("All time", None), ("Last 7 days", "-7 days"), ("Today", "start of day")):
        si = sr = ""
        args = list(TOOL_TYPES)
        if cut:
            si = "and r2.requested_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)"
            sr = "and r.requested_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)"
            args = list(TOOL_TYPES) + [cut, cut]
        data = c.execute(q.format(since_i=si, since_r=sr), args).fetchall()
        rows.append((label, data))

    first = c.execute("select min(requested_at) from orchestration_v2_projection_runs").fetchone()[0] or "?"
    out = ["🚿 Shower Meter (from T3 Code's history)", ""]
    for label, data in rows:
        req = sum(t + n for _, n, t in data)
        ml = req * ML_PER_REQUEST
        out.append(f"{label}: ~{req:,} requests ≈ {ml / 1000:,.1f} L ≈ {showers(ml)} showers")
        out.append(f"  → {verdict(ml)}")
        if label == "All time":
            for p, n, t in data:
                pml = (n + t) * ML_PER_REQUEST
                out.append(f"     {NAMES.get(p, p)}: {n:,} turns, {t:,} tool calls ≈ {showers(pml)} showers")
    out += ["", f"Since {first[:10]}. One shower ≈ {round(ML_PER_SHOWER / ML_PER_REQUEST):,} requests.",
            "Requests ≈ tool calls + one answer per turn; ~12 ml each (OpenAI, Dec 2026 average query), 60 L shower.",
            "Subagents' own steps aren't counted, and agent requests are bigger than chat queries. A vibe, not an audit."]
    sys.stdout.reconfigure(encoding="utf-8")
    print("\n".join(out))

main()
