// Stands in for firebase/auth. Any email and password sign you in to the demo account;
// signing up gives an empty one.
const DEMO = { uid: 'demo', email: 'demo@example.com', displayName: 'Demo User' }
// Other accounts, opened by a word in the page's address, such as "?new".
const OTHERS = {
  first: null, // signed out
  new: { uid: 'newcomer', email: 'new@example.com', displayName: 'New User' },
  starter: { uid: 'starter', email: 'starter@example.com', displayName: 'New User' },
  plain: { uid: 'plain', email: 'plain@example.com', displayName: 'Demo User' },
  old: { uid: 'older', email: 'older@example.com', displayName: 'Older User' },
}

const asked = Object.keys(OTHERS).find((name) => new URLSearchParams(location.search).has(name))
const auth = { currentUser: asked ? OTHERS[asked] : DEMO }
const listeners = new Set()

function setUser(user) {
  auth.currentUser = user
  listeners.forEach((listener) => listener(user))
}

export const getAuth = () => auth

export function onAuthStateChanged(_auth, listener) {
  listeners.add(listener)
  Promise.resolve().then(() => listeners.has(listener) && listener(auth.currentUser))
  return () => listeners.delete(listener)
}

export async function signInWithEmailAndPassword() {
  setUser(DEMO)
  return { user: DEMO }
}

export async function createUserWithEmailAndPassword(_auth, email) {
  const user = { uid: 'first', email, displayName: '' }
  setUser(user)
  return { user }
}

export async function updateProfile(user, changes) {
  Object.assign(user, changes)
}

export async function signOut() {
  setUser(null)
}

export async function sendPasswordResetEmail() {}
