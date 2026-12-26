---
name: acc-firebase-rules
description: Use when the user asks for the Firebase or Firestore rules of the Accountability app ("give me the rules", "send the complete rules"), or after a change to firestore.rules that they need to publish.
---

# Hand over the Firestore rules

The user publishes rules themselves. Never run `firebase deploy` or `npm run deploy`, and never
edit rules in the Firebase console for them.

## Steps

1. Read the whole `firestore.rules` from disk now. Do not paste from memory or an earlier message.
2. Reply with the **complete** file in one code block, so it can replace what is in the console.
   No excerpts, no "rest unchanged".
3. Before the block, say in a line or two:
   - what is new since the version they last published
   - whether `npm run test:rules` was run on this version, and its result
4. After the block: paste into Firebase console, Firestore Database, Rules, then Publish.
5. Ask them to say when it is published, then check the app screens that depend on it.
