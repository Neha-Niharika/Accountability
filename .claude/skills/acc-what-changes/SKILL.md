---
name: acc-what-changes
description: Use whenever the user asks for a change they will see in the Accountability app (a feature, a fix, a new look, other words) and hasn't approved it yet, or invokes /acc-what-changes. Makes docs/mockups/what-changes.html, a page with the app now beside the app with the change, to try and approve. Changes no app code.
---

# Show what changes

Task: $ARGUMENTS

If the task is empty or could mean different things, ask with AskUserQuestion and wait. If it leaves
design choices open, settle them with `/acc-design` first. Skip this for a change nobody sees.

The page lists the changes. For each one it shows the app now beside the app with the change, both
built from the app's own code with made-up data, so the user can click, type and tick in them.

## Steps

1. Copy `src/` to a folder outside the project, such as the scratchpad, and make the change in the
   copy. The project's own `src/` stays as it is until the user approves. Change only what was asked;
   other ideas go in your reply.
2. Build both versions from the project's folder (takes seconds):

   ```bash
   node .claude/skills/acc-what-changes/build.mjs <copy>/src
   ```

   It writes `now.html`, `new.html` and `what-changes.html` to `docs/mockups/`, which git ignores.
3. Write `docs/mockups/changes.js`, with one entry for each thing the user will notice, the most
   important first:

   ```js
   window.CHANGES = [
     {
       title: 'Edit steps later',
       text: 'A saved big goal could not be changed. Now you can add, reword or take out steps.',
       how: 'Press Edit steps, under the steps.',
       page: '/plans/run5k',
     },
   ]
   ```

   - `title`: a few words. `text`: how it is now, then what is different, in plain words.
   - `how`: what to press or look for. Leave it out if there is nothing to do.
   - `page`: a page of the app that opens in both versions.
   - `options`: another day or account, see below.
   - `size: 'computer'`: for a change that only shows on a computer. Others open at phone size.
4. Check it with `npm run dev` running, before showing it:
   - every entry opens in both versions, at phone and computer size, without console errors
   - each `text` and `how` is true: do what it says, in both versions
   - on a computer the app doesn't scroll as a page; on a phone it doesn't scroll sideways
   - pop-ups stay open when clicked inside: no replayed animation, scroll jump or lost typing
5. Reply with http://localhost:5173/docs/mockups/what-changes.html and, briefly: one line for each
   change, whether `firestore.rules` has to change, and what you could not check. Ask whether to
   build it, and wait. Requests for something different go into the copy; then build again.
6. Once approved, `/acc-build` takes the code from the copy (`git diff --no-index src <copy>/src`),
   so the app gets exactly what was approved.

## Another day or account

| `options`             | What opens                                                              |
| --------------------- | ----------------------------------------------------------------------- |
| none                  | A week of goals, rewards, two big goals and a group, on Saturday morning |
| `at=2026-12-27T19:30` | The same on Sunday evening: any day and time works                      |
| `new`                 | An account without goals                                                |
| `starter`             | A first visit: one goal, nothing answered yet                           |
| `plain`               | Ordinary goals, no big goal                                             |
| `old`                 | A big goal saved by an older version                                    |
| `first`               | Signed out                                                              |

Join two with `&`, as in `new&at=2026-12-27T10:00`. The data covers 20 to 31 December 2026.

## The made-up data

It is in `fake/seed.js`. The repo is public: never real names, goals or groups. If a change needs
other data, add it there. If only the changed app can read it, put it under
`if (__VERSION__ === 'new')`, and take that condition away once the change is built.

`fake/` stands in for Firebase and keeps everything in memory. It has no rules, so a write that
`firestore.rules` would refuse works here. Read the rules to know what has to change.

## The README's demo

`public/demo.html` is built the same way, from the project's `src/`:

```bash
node .claude/skills/acc-what-changes/build.mjs --demo
```

Rebuild it when a built change alters how the app looks. Then try the six tips in `README.md`, and
take the pictures in `docs/images/` that changed again.
