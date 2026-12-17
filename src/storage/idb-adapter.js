// IndexedDB adapter. Browsers only. Implements the interface described in
// store.js, and makes no network requests.
//
// transaction() calls the callback synchronously, inside the same task that
// created the IndexedDB transaction, and every handle method issues its
// request synchronously when called. The callback only awaits those requests
// (see the note in store.js), so the transaction always has a pending request
// and never auto-commits early. If the callback throws, the transaction is
// aborted and everything it wrote is rolled back.

import { SCHEMA_VERSION } from "../domain/model.js";
import { STORES, INDEXES, UPDATE_STEPS } from "./schema.js";
import { upgradeData } from "./migrations.js";

function createSchema(database) {
  // Creates what is missing. Changes to existing data are upgrade steps in migrations.js.
  for (const [name, { keyPath }] of Object.entries(STORES)) {
    if (database.objectStoreNames.contains(name)) continue;
    const objectStore = database.createObjectStore(name, { keyPath });
    for (const index of INDEXES[name] ?? []) objectStore.createIndex(index, index);
  }
}

const request = (idbRequest) => new Promise((resolve, reject) => {
  idbRequest.onsuccess = () => resolve(idbRequest.result);
  idbRequest.onerror = () => reject(idbRequest.error);
});

// Runs `start` now; a synchronous throw (such as a store outside the
// transaction) becomes a rejection instead.
function call(start) {
  try {
    return request(start());
  } catch (error) {
    return Promise.reject(error);
  }
}

function makeHandle(tx, wrote = () => {}) {
  const write = (store, start) => {
    wrote(store);
    return call(start).then(() => undefined);
  };
  return {
    get: (store, key) => call(() => tx.objectStore(store).get(key)),
    put: (store, record) => write(store, () => tx.objectStore(store).put(record)),
    delete: (store, key) => write(store, () => tx.objectStore(store).delete(key)),
    clear: (store) => write(store, () => tx.objectStore(store).clear()),
    getAll: (store) => call(() => tx.objectStore(store).getAll()),
    getAllByIndex: (store, index, value) => call(() => tx.objectStore(store).index(index).getAll(value)),
  };
}

// The database name is required and has no default. A default would let a test
// that forgot to name its database open, and possibly delete, the app's real one.
// The app passes the name defined in schema.js; tests pass a name of their own.
// Options besides the name:
//   version           the database version to open (the app uses SCHEMA_VERSION)
//   upgrade           runs inside the upgrade transaction (migrations.js); tests may replace it
//   onBlocked         called when another open connection is stopping an upgrade; the open
//                     then keeps waiting for it to close instead of failing, so the caller can
//                     show a message (without it, a blocked open fails with an error)
//   onVersionChange   called when another tab upgrades the database; this connection is closed
//                     first, so the other tab can go on, and later transactions fail with
//                     "database is not open" until the page is reloaded
export function createIdbAdapter({
  name, version = SCHEMA_VERSION, indexedDB = globalThis.indexedDB, upgrade = upgradeData, onBlocked, onVersionChange,
} = {}) {
  if (typeof name !== "string" || name.trim() === "") {
    throw new Error("createIdbAdapter needs an explicit database name (the app passes its real one from schema.js; tests must pass a separate name)");
  }
  let db = null;
  let opening = null;

  // Counts whatever may have changed the exercises: a write through this connection (when it is asked for and when its
  // transaction ends), a new connection, and the page coming back to the front, as another tab may have written meanwhile.
  // store.js keeps its list of exercises only while this number stays the same.
  let exerciseEdits = 0;
  const edited = () => { exerciseEdits += 1; };
  globalThis.document?.addEventListener("visibilitychange", edited);
  globalThis.window?.addEventListener("focus", edited);

  function open() {
    if (db) return Promise.resolve();
    if (opening) return opening;
    if (!indexedDB) return Promise.reject(new Error("IndexedDB is not available in this browser"));
    opening = new Promise((resolve, reject) => {
      let settled = false;
      const fail = (error) => {
        if (settled) return;
        settled = true;
        reject(error);
      };
      let idbRequest;
      let upgradeError = null;
      try {
        idbRequest = indexedDB.open(name, version);
      } catch (error) {
        fail(error);
        return;
      }
      idbRequest.onupgradeneeded = (event) => {
        createSchema(idbRequest.result);
        // The data upgrade runs in this same upgrade transaction. If it fails, the
        // transaction is aborted: the version stays as it was and nothing is changed.
        // It is started synchronously, like every transaction here, so its first request
        // is issued while the transaction is still active.
        const upgradeTx = idbRequest.transaction;
        let started;
        try {
          started = Promise.resolve(upgrade({ oldVersion: event.oldVersion, newVersion: event.newVersion, tx: makeHandle(upgradeTx) }));
        } catch (error) {
          started = Promise.reject(error);
        }
        started.catch((error) => {
          upgradeError = error;
          try {
            upgradeTx.abort();
          } catch {
            // already finished
          }
        });
      };
      idbRequest.onblocked = () => {
        if (typeof onBlocked === "function") {
          onBlocked(); // and keep waiting: the open goes on by itself once the other connection closes
          return;
        }
        fail(new Error(`Opening database "${name}" is blocked by another open connection to it. Close other Apogee tabs.`));
      };
      idbRequest.onerror = () => {
        const error = idbRequest.error;
        if (upgradeError !== null) {
          fail(new Error(`The storage upgrade failed and was undone; your data was not changed. (${upgradeError.message})`));
          return;
        }
        fail(error && error.name === "VersionError"
          ? new Error(
            `Database "${name}" was saved by a newer version of Apogee than this code (schema ${version}). `
            + `The data was not changed. ${UPDATE_STEPS}`,
          )
          : error);
      };
      idbRequest.onsuccess = () => {
        const opened = idbRequest.result;
        if (settled) {
          opened.close(); // we already reported failure; do not leak the connection
          return;
        }
        // Let another tab upgrade or delete the database instead of blocking it.
        opened.onversionchange = () => {
          opened.close();
          if (db === opened) db = null;
          if (typeof onVersionChange === "function") onVersionChange();
        };
        db = opened;
        edited();
        settled = true;
        resolve();
      };
    }).finally(() => {
      opening = null;
    });
    return opening;
  }

  function close() {
    if (db) {
      db.close();
      db = null;
    }
  }

  function transaction(storeNames, mode, fn) {
    if (!db) return Promise.reject(new Error("database is not open"));
    return new Promise((resolve, reject) => {
      let tx;
      try {
        tx = db.transaction(storeNames, mode);
      } catch (error) {
        reject(error);
        return;
      }
      let result;
      let failure = null;
      let touched = false;
      const wrote = (store) => {
        if (store !== "exercises") return;
        touched = true;
        edited();
      };
      tx.oncomplete = () => {
        if (touched) edited();
        resolve(result);
      };
      tx.onabort = () => {
        if (touched) edited();
        reject(failure ?? tx.error ?? new Error("transaction aborted"));
      };

      let outcome;
      try {
        outcome = Promise.resolve(fn(makeHandle(tx, wrote)));
      } catch (error) {
        outcome = Promise.reject(error);
      }
      outcome.then(
        (value) => {
          result = value; // the transaction commits by itself; oncomplete resolves
        },
        (error) => {
          failure = error;
          try {
            tx.abort();
          } catch {
            // already finished or aborted
          }
        },
      );
    });
  }

  return { open, close, transaction, exerciseEdits: () => exerciseEdits };
}

// Deletes a whole database. Rejects instead of hanging if a connection of
// ours is still open and blocks the delete.
export function deleteDatabase(name, indexedDB = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    const idbRequest = indexedDB.deleteDatabase(name);
    idbRequest.onsuccess = () => resolve();
    idbRequest.onerror = () => reject(idbRequest.error);
    idbRequest.onblocked = () => reject(new Error(
      `Deleting database "${name}" is blocked by a connection that is still open`,
    ));
  });
}

// Asks the browser to keep this site's data. Kept separate on purpose and
// never assumed to succeed: it reports what happened and the caller decides.
// Resolves { supported, persisted, error }.
export async function requestPersistentStorage(storage = globalThis.navigator?.storage) {
  if (!storage || typeof storage.persist !== "function") {
    return { supported: false, persisted: false, error: null };
  }
  try {
    const persisted = await storage.persist();
    return { supported: true, persisted: persisted === true, error: null };
  } catch (error) {
    return { supported: true, persisted: false, error: error.message };
  }
}
