// ============================================================================
// fake-mongo.js - a tiny in-memory stand-in for MongoDB, used ONLY by tests.
// It supports just the parts of the MongoDB driver that api.js uses, so the
// tests (and the CI pipeline) never touch the real Atlas database.
// ============================================================================
const { ObjectId } = require('mongodb');

// read / write / delete a nested field like 'Stats.GamesPlayed'
const getPath = (obj, path) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), obj);
function setPath(obj, path, value) {
  const keys = path.split('.');
  let cur = obj;
  for (const k of keys.slice(0, -1)) {
    if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  }
  cur[keys.at(-1)] = value;
}
function unsetPath(obj, path) {
  const keys = path.split('.');
  const parent = keys.length > 1 ? getPath(obj, keys.slice(0, -1).join('.')) : obj;
  if (parent) delete parent[keys.at(-1)];
}

// make Dates and ObjectIds comparable with === and < >
const plain = (v) => (v instanceof Date ? v.getTime() : v instanceof ObjectId ? v.toHexString() : v);
const isOperator = (v) => v && typeof v === 'object' && !(v instanceof Date) && !(v instanceof ObjectId)
  && Object.keys(v).some((k) => k.startsWith('$'));

// does a document match a query like { Login: 'tomas' } or { $or: [...] } ?
function matches(doc, query) {
  return Object.entries(query).every(([key, want]) => {
    if (key === '$or') return want.some((q) => matches(doc, q));
    const have = getPath(doc, key);
    if (isOperator(want)) {
      return Object.entries(want).every(([op, arg]) => {
        if (op === '$gt') return have != null && plain(have) > plain(arg);
        if (op === '$type') return typeof have === arg;
        throw new Error('fake-mongo does not support ' + op);
      });
    }
    return plain(have) === plain(want);
  });
}

// copy a document, keeping only / hiding the fields a projection asks for
function project(doc, projection) {
  const copy = structuredClone(doc);
  if (doc._id !== undefined) copy._id = doc._id;          // structuredClone drops ObjectId's class
  if (!projection || Object.keys(projection).length === 0) return copy;
  if (Object.values(projection).includes(1)) {            // { Login: 1 } = keep only these
    const out = { _id: doc._id };
    for (const [k, v] of Object.entries(projection)) {
      if (v === 1 && getPath(doc, k) !== undefined) setPath(out, k, structuredClone(getPath(doc, k)));
    }
    return out;
  }
  for (const k of Object.keys(projection)) unsetPath(copy, k);   // { Password: 0 } = hide these
  return copy;
}

class Cursor {
  constructor(docs, projection) { this.docs = docs; this.projection = projection; this.skipN = 0; this.limitN = 0; }
  sort(spec) {
    const keys = Object.entries(spec);
    this.docs = [...this.docs].sort((x, y) => {
      for (const [k, dir] of keys) {
        const a = plain(getPath(x, k));
        const b = plain(getPath(y, k));
        if (a === b) continue;
        if (a === undefined) return 1;
        if (b === undefined) return -1;
        return (a > b ? 1 : -1) * dir;
      }
      return 0;
    });
    return this;
  }
  skip(n) { this.skipN = n; return this; }
  limit(n) { this.limitN = n; return this; }
  async toArray() {
    let rows = this.docs.slice(this.skipN);
    if (this.limitN) rows = rows.slice(0, this.limitN);
    return rows.map((d) => project(d, this.projection));
  }
}

class Collection {
  constructor() { this.docs = []; }
  async createIndex() {}
  find(query = {}, options = {}) { return new Cursor(this.docs.filter((d) => matches(d, query)), options.projection); }
  async findOne(query = {}, options = {}) {
    const doc = this.docs.find((d) => matches(d, query));
    return doc ? project(doc, options.projection) : null;
  }
  async countDocuments(query = {}) { return this.docs.filter((d) => matches(d, query)).length; }
  async insertOne(doc) {
    const stored = { _id: new ObjectId(), ...structuredClone(doc) };
    this.docs.push(stored);
    return { insertedId: stored._id };
  }
  async updateOne(query, update) {
    const doc = this.docs.find((d) => matches(d, query));
    if (!doc) return { matchedCount: 0 };
    for (const [op, fields] of Object.entries(update)) {
      for (const [k, v] of Object.entries(fields)) {
        if (op === '$set') setPath(doc, k, v);
        else if (op === '$unset') unsetPath(doc, k);
        else if (op === '$inc') setPath(doc, k, (getPath(doc, k) || 0) + v);
        else if (op === '$max') { const cur = getPath(doc, k); if (cur == null || v > cur) setPath(doc, k, v); }
      }
    }
    return { matchedCount: 1 };
  }
}

// looks like a MongoClient: client.db('GeoGames').collection('Users')
exports.createFakeClient = () => {
  const databases = {};
  return {
    db(name) {
      databases[name] = databases[name] || {};
      return { collection: (c) => (databases[name][c] = databases[name][c] || new Collection()) };
    },
  };
};
