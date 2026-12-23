// Used by the exercise demos (exercise-demos.js). Pure.
// Working out how a body moves takes a moment, and there are hundreds of demos: doing them all would hold up the start of the app, which only asks
// which exercises have one. So a demo is worked out when it is first opened, and kept.

// An object with the names of `table`; what is under a name is make(id, table[id]), worked out the first time it is read.
export const whenOpened = (table, make) => Object.defineProperties({}, Object.fromEntries(Object.entries(table).map(([id, how]) => {
  let made;
  return [id, { enumerable: true, configurable: true, get: () => (made ??= make(id, how)) }];
})));

// { ...one, ...two } without reading (and so working out) anything: a later layer wins.
export const layered = (...layers) => Object.defineProperties({}, Object.assign({}, ...layers.map((layer) => Object.getOwnPropertyDescriptors(layer))));
