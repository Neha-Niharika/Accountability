# Claude Code setup

Run `claude` from the project root. `CLAUDE.md`, the skills and the agents load automatically.

## Skills

| Command               | Use it to                                                    |
| --------------------- | ------------------------------------------------------------ |
| `/acc-what-changes`   | See the app now beside the app with a change, and approve it |
| `/acc-design`         | Settle a bigger change first: design, data, rules, files     |
| `/acc-build`          | Branch from `main` and build the approved change             |
| `/acc-ship`           | Commit, push and raise the PR, once you say yes              |
| `/acc-pr-review`      | Review a pull request                                        |
| `/acc-review`         | Review uncommitted changes, a commit or a branch             |
| `/acc-firebase-rules` | Get the complete Firestore rules to publish                  |
| `/acc-walkthrough`    | Have the app tried as a user would, rated, with improvements |

Usual order: `/acc-what-changes` → `/acc-build` → `/acc-ship` → `/acc-pr-review`.

## Agents

| Agent                | Does                                                  |
| -------------------- | ----------------------------------------------------- |
| `acc-explorer`       | Read-only answers about the code, with `file:line`    |
| `acc-test-writer`    | Unit tests and Firestore rules tests                  |
| `acc-rules-reviewer` | Security review of `firestore.rules` against services |

The skills call the agents when needed; you can also ask for one by name.
