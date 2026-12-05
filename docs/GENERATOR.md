# The generator

```bash
npm run generate -- propose  --number 191 --title "Number of 1 Bits"
npm run generate -- scaffold --number 191 --title "Number of 1 Bits" --approaches clear-lowest,shift
npm run generate -- run --number N --title T --proposal p.json --pick a,b --examples e.json [--pattern "Bit Manipulation"]
npm run llm:smoke
```

`run` writes the folder, runs the gates in a child process, retries at most twice, and enters the registry only on a pass and only when `--pattern` names where it goes.

## Spending

Provider credit is spent only with `--live-go-ahead`, which is for after the owner has said go. `--replay <file>` answers from a recording and spends nothing. With neither flag the command prints what it would do and exits 3.

Keys come from `OPENCODE_API_KEY`, `GEMINI_API_KEY` and `GROQ_API_KEY`, read from the environment, never from a file the generator writes and never from a request body. `chainFromEnv` builds the tiers in order: Gemini, then Groq's two models, then OpenCode (Haiku). A tier without a key is left out.

Each call has a token cap by mode (`scripts/llm/modes.ts`): propose 2000, draft 3000, repair 3000. A reply records the model the provider reports, not the configured name.

## From the site

The admin's AI panel calls `/api/ai` for a proposal and `/api/ai/apply` to save it. `apply` checks the number, title, approach ids and pattern, then dispatches `.github/workflows/ai-generate.yml`, which runs `npm run generate -- run`, the same tests CI runs, and pushes. The title, approaches and pattern reach the shell only as environment variables.

## The sandbox

Model-written code is never imported into the process that holds the keys. `scripts/generate/isolated.ts` starts `scripts/gate-folder.ts` as a child process with an empty environment (no keys, no tokens), a wall clock, and a bounded output. The folder's modules run there, and the gates come back as data.

A folder that throws is reported with the file and line inside the folder that threw, plus a hint about the usual cause: a typed field arriving as a plain string.

## Files the generator owns

- `src/demos/<folder>/` — the problem's own files.
- `src/demos/index.ts` — the registry, edited by `register.ts` and `unregister.ts`.
- `src/demos/__golden__/` — the trace each approach is checked against.
- `gate_runs` in the database is where a run's result belongs; the local `.generate-debug` folder is a working copy, not a record.
