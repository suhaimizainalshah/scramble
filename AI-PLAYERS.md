# AI players

Run The Scramble with local AI role-players through Ollama. The deterministic game engine in `game.js` still applies meter effects. Models only argue from roles and the President model chooses an option.

## Quick start on Windows

```powershell
cd C:\Users\suhai\Repos\scramble
ollama serve
node tools/ai-players.mjs --mock --runs 1
node tools/ai-players.mjs --models qwen3.5:9b,gemma4:e4b --agents-per-role 2 --runs 3 --seed 1000
```

If Ollama is already running, skip `ollama serve`.

## Options

- `--runs 10` repeats the simulation.
- `--seed 1000` sets the starting seed. Each run increments it.
- `--temperature 0.7` controls variation.
- `--roles "President,Intelligence Director,Frontier Lab CEO,Verification Lead,China Envoy"` changes the cast.
- `--role-models "President=qwen3.5:9b,China Envoy=gemma4:e4b"` mixes local models by role.
- `--out runs` changes the log folder.
- `--agents-per-role 2` gives every role two agents. Advisers both speak. Both President agents vote; Agent A breaks disagreement and the split is logged.
- `--models qwen3.5:9b,gemma4:e4b` cycles models across agents, so Agent A and B differ.
- `--mock` tests plumbing without calling a model.

## Outputs

Each run writes JSON and Markdown logs with injects, role statements, President choice, reason and meters. `runs/summary.csv` collects picks and final meters across runs.

## Interpretation

AI-player results are rehearsal and stress-testing data, not evidence about real governments or labs. Compare distributions across seeds, temperatures and model casts. Watch for repeated failure modes: invented certainty, ignoring verification limits, treating fictional injects as facts, or always choosing the same option regardless of debate.


## If Ollama times out

Warm one model first, then run one game with one model before mixing models. Two models can swap in and out of memory on a laptop and time out.

```powershell
ollama run qwen3.5:9b "Say ready"
node tools/ai-players.mjs --model qwen3.5:9b --agents-per-role 2 --runs 1 --seed 1000
```

Only after that works, try mixed models. The runner waits up to 10 minutes per agent by default and retries once. Use `--timeout 900000` for 15 minutes.
