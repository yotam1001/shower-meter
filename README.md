# Shower Meter 🚿

A tiny, silly plugin that turns your AI coding requests into the only unit that matters: **showers**.

Every model request your agent makes counts as one "query". Using OpenAI's December 2026 numbers for an
average query (0.97 ml of water at the data center + 11 ml to generate its electricity) and a 60-liter
shower, it shows:

- a status line: `🚿 0.004 showers this session · 0.31 lifetime`
- a line above the prompt with a verdict ("Less than a teaspoon. A sneeze is wetter.")
- toasts at milestones (1% of a shower, half a shower, ONE FULL SHOWER…)
- `/showers` for the full report

One shower ≈ 5,000 requests. Agent requests are usually bigger than a chat query, so treat this as a vibe, not an audit.

Source: https://openai.com/index/how-much-water-and-electricity-does-ai-use/

## Install

Works in T3 Code and anywhere else Claude Code runs. At the prompt of a Claude Code session:

```
/plugin install shower-meter --marketplace yotam1001/shower-meter
```

Answer `y` to add the marketplace, then pick a scope. Type `/showers` for your report.
