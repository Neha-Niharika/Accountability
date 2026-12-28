---
name: acc-walkthrough
description: Use when the user invokes /acc-walkthrough or asks to run, try, test or rate the Accountability app or a sample as a new user, an established user or a UI/UX designer. Goes through every page at desktop and phone size, then rates it and lists improvements. Changes no app code.
---

# Walk through the app

Task: $ARGUMENTS (empty means the whole app, as both a new and an established user)

## Steps

1. Choose where to run it. Anything that saves data runs in the demo (`public/demo.html`) or in a
   page made by `/acc-what-changes`. In the user's own account only look, unless they say otherwise,
   and never change their real goals or groups.
2. Go through it as a **new user** (sign up, tutorial, pages without data) and as an
   **established user** (a week of goals, rewards, a big goal and a group).
3. Use every feature once, at 1536×730 and at 390×844.
4. On each page look for:
   - page scroll on the desktop, sideways scroll on the phone
   - text or buttons that are cut off, overlap or are hard to tell apart
   - more than one red button
   - pop-ups that reopen, reset or cover something
   - error messages and console errors
5. Judge it as a UI/UX designer would: is the next step obvious, is anything asked twice, does it
   help the user reach their goals?
6. Report, in this order:
   - a rating out of 10, with the main reason
   - what does not work: where, what happens, how to see it again
   - improvements, most useful first, each with its reason and one suggested fix
   - what was not tried
7. Change nothing. Fixes that alter the look go through `/acc-what-changes` first.
