// Stands in for firebase/firestore in the sample. Everything is kept in this
// page's memory: nothing is sent anywhere, and a reload starts over.
const store = new Map() // 'users/demo/goals/run' -> data

export class Timestamp {
  constructor(ms) {
    this.ms = ms
  }
  toMillis() {
    return this.ms
  }
  toDate() {
    return new Date(this.ms)
  }
}

const NOW = Symbol('serverTimestamp')
let lastTime = 0
export const serverTimestamp = () => NOW

const isMap = (value) => value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Timestamp)

function copy(value) {
  // The real server gives every write a later time than the one before it.
  if (value === NOW) return new Timestamp((lastTime = Math.max(Date.now(), lastTime + 1)))
  if (Array.isArray(value)) return value.map(copy)
  if (isMap(value)) return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, copy(inner)]))
  return value
}

function merge(target, source) {
  const result = { ...target }
  for (const [key, value] of Object.entries(source)) {
    result[key] = isMap(value) && isMap(result[key]) ? merge(result[key], value) : value
  }
  return result
}

const newId = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12)

export const getFirestore = () => ({ type: 'db' })

export function collection(parent, ...segments) {
  return { type: 'collection', path: [parent.path, ...segments].filter(Boolean).join('/') }
}

export function doc(parent, ...segments) {
  const path = [parent.path, ...(segments.length ? segments : [newId()])].filter(Boolean).join('/')
  return { type: 'doc', path, id: path.split('/').at(-1) }
}

function snapshotOf(path) {
  const data = store.get(path)
  return {
    id: path.split('/').at(-1),
    ref: { type: 'doc', path, id: path.split('/').at(-1) },
    exists: () => data !== undefined,
    data: () => (data === undefined ? undefined : copy(data)),
  }
}

export async function getDoc(ref) {
  return snapshotOf(ref.path)
}

export const where = (field, op, value) => ({ field, op, value })
export const orderBy = (field, direction = 'asc') => ({ field, direction })
export const query = (ref, ...rules) => ({ ...ref, rules: [...(ref.rules ?? []), ...rules] })

const TESTS = {
  '==': (a, b) => a === b,
  '>=': (a, b) => a >= b,
  '<=': (a, b) => a <= b,
  '<': (a, b) => a < b,
  '>': (a, b) => a > b,
}

const sortable = (value) => (value instanceof Timestamp ? value.toMillis() : value)

export async function getDocs(ref) {
  const prefix = `${ref.path}/`
  let docs = [...store.keys()]
    .filter((path) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
    .sort()
    .map(snapshotOf)
  for (const rule of ref.rules ?? []) {
    if (rule.op) docs = docs.filter((item) => TESTS[rule.op](item.data()[rule.field], rule.value))
    else {
      const sign = rule.direction === 'desc' ? -1 : 1
      docs = docs.sort((a, b) => {
        const [x, y] = [sortable(a.data()[rule.field]), sortable(b.data()[rule.field])]
        return x < y ? -sign : x > y ? sign : 0
      })
    }
  }
  return { docs, size: docs.length, empty: docs.length === 0 }
}

export async function setDoc(ref, data, options = {}) {
  const next = copy(data)
  store.set(ref.path, options.merge ? merge(store.get(ref.path) ?? {}, next) : next)
}

export async function addDoc(ref, data) {
  const created = doc(ref)
  await setDoc(created, data)
  return created
}

export async function updateDoc(ref, data) {
  if (!store.has(ref.path)) throw Object.assign(new Error('Missing document.'), { code: 'not-found' })
  store.set(ref.path, { ...store.get(ref.path), ...copy(data) })
}

export async function deleteDoc(ref) {
  store.delete(ref.path)
}

export function writeBatch() {
  const steps = []
  return {
    set: (ref, data, options) => steps.push(() => setDoc(ref, data, options)),
    update: (ref, data) => steps.push(() => updateDoc(ref, data)),
    delete: (ref) => steps.push(() => deleteDoc(ref)),
    commit: async () => {
      for (const step of steps) await step()
    },
  }
}

// For the made-up data in seed.js.
export const put = (path, data) => store.set(path, copy(data))
