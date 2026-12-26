# Claude Code setup

Run `claude` from the project root. `CLAUDE.md`, the skills and the agents load automatically.

## Skills

| Command       | Use it to                                                   |
| ------------- | ----------------------------------------------------------- |
| `/acc-design` | Plan a change before writing code                           |
| `/acc-build`  | Implement and verify a change (no push, no deploy)          |
| `/acc-review` | Review uncommitted changes, a commit or a branch            |

Usual order: `/acc-design` → `/acc-build` → `/acc-review`.

## Agents

| Agent                | Does                                                  |
| -------------------- | ----------------------------------------------------- |
| `acc-explorer`       | Read-only answers about the code, with `file:line`    |
| `acc-test-writer`    | Unit tests and Firestore rules tests                  |
| `acc-rules-reviewer` | Security review of `firestore.rules` against services |

The skills call the agents when needed; you can also ask for one by name.
