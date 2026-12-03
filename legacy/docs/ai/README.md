# docs/ai - index

Everything an AI (or a new human) needs to work here without guessing. Read in
this order:

| #   | File                                 | Read it when                                     |
| --- | ------------------------------------ | ------------------------------------------------ |
| 0   | `../../AGENTS.md`                    | always, first                                    |
| 1   | [PROJECT.md](PROJECT.md)             | you need the goal and what is out of scope       |
| 2   | [ARCHITECTURE.md](ARCHITECTURE.md)   | you touch the data flow or the trust boundary    |
| 3   | [CONTRACT.md](CONTRACT.md)           | you change a trace, a step or a plan             |
| 4   | [COMPONENTS.md](COMPONENTS.md)       | you touch a view, the player, or add a view kind |
| 5   | [UI-GUIDELINES.md](UI-GUIDELINES.md) | you change anything visual or animated           |
| 6   | [CONVENTIONS.md](CONVENTIONS.md)     | you add files, name things, or bump a version    |
| 7   | [DECISIONS.md](DECISIONS.md)         | you wonder why something is the way it is        |
| 8   | [ROADMAP.md](ROADMAP.md)             | you pick the next piece of work                  |
| 9   | [TESTING.md](TESTING.md)             | you add or run tests                             |
| 10  | [GLOSSARY.md](GLOSSARY.md)           | a word in the code or docs is unclear            |
| 11  | [LOG.md](LOG.md)                     | you want to know what the last session did       |

## Ground rules in one paragraph

The renderer draws what it is told and never invents state. A plan carries the
code, the measured steps and the view list; it is the only place a problem's
names appear. Notes are templates filled from measured values. Object ids come
from the recorder so the same array keeps its identity across steps. Nothing
executes foreign code yet, and when that lands it goes in a Worker.

## Keeping these docs true

Docs describe what exists today, not what is planned. When behaviour changes,
the matching file changes in the same commit (rule 2 in `AGENTS.md`). Each
session appends to `LOG.md` (rule 4).
