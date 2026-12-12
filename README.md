# Shower Meter 🚿

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/yotam1001)

How many showers has your AI coding used? A tiny, silly skill for **T3 Code** that reads T3's own history
and converts your AI usage into the only unit that matters: showers.

```
🚿 Shower Meter (from T3 Code's history)

All time: ~47,781 requests ≈ 571.9 L ≈ 9.53 showers
  → Several full showers. Somewhere a rubber duck is proud of you.
     Claude: 1,949 turns, 29,972 tool calls ≈ 6.37 showers
     Codex: 333 turns, 4,967 tool calls ≈ 1.06 showers
     Antigravity: 290 turns, 10,270 tool calls ≈ 2.11 showers
Last 7 days: ~13,518 requests ≈ 161.8 L ≈ 2.70 showers
Today: ~1,049 requests ≈ 12.6 L ≈ 0.21 showers
  → Enough to rinse the shampoo out. Barely.
```

## Install

Copy the `showers` folder into your Claude skills folder, then type `/showers` in T3 Code.

```
git clone https://github.com/yotam1001/shower-meter
cp -r shower-meter/showers ~/.claude/skills/
```

Needs Python 3. Or run the script directly: `python shower-meter/showers/t3_showers.py`.

It costs nothing until you ask: nothing runs in the background and nothing is sent to the model until you type `/showers`.
The script opens T3's database (`~/.t3/userdata/statev2.sqlite`) read-only.

## The math

- T3 records turns and tool calls, not raw model requests, so **requests ≈ tool calls + one final answer per turn**.
- Each request ≈ **12 ml** of water: 0.97 ml for data-center cooling + 11 ml to generate the electricity, from
  OpenAI's figures for an average query: https://openai.com/index/how-much-water-and-electricity-does-ai-use/
- A shower ≈ **60 L**, so one shower ≈ 5,000 requests.

Subagents' own steps aren't counted, and an agent request is bigger than an average chat query. A vibe, not an audit.
