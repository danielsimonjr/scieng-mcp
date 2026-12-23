import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  elementData
} from "./chunk-SZK632VU.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/molecule/bonds.js
var BOND_FACTOR = 1.2;
var MIN_BOND = 0.4;
var MIN_CELL = 2;
var MAX_COMPARISONS_PER_ATOM = 1500;
var MAX_BONDS_PER_ATOM = 16;
function findBonds(atoms) {
  const count = atoms.length;
  const reach = new Float64Array(count);
  let longest = 0;
  const low = [Infinity, Infinity, Infinity];
  for (let i = 0; i < count; i++) {
    const atom = atoms[i];
    reach[i] = BOND_FACTOR * elementData(atom.element).covalent;
    longest = Math.max(longest, reach[i]);
    low[0] = Math.min(low[0], atom.x);
    low[1] = Math.min(low[1], atom.y);
    low[2] = Math.min(low[2], atom.z);
  }
  const edge = Math.max(MIN_CELL, 2 * longest);
  const cellOf = new Int32Array(3 * count);
  const size = [1, 1, 1];
  for (let i = 0; i < count; i++) {
    const atom = atoms[i];
    cellOf[3 * i] = Math.floor((atom.x - low[0]) / edge);
    cellOf[3 * i + 1] = Math.floor((atom.y - low[1]) / edge);
    cellOf[3 * i + 2] = Math.floor((atom.z - low[2]) / edge);
    for (let k = 0; k < 3; k++)
      size[k] = Math.max(size[k], cellOf[3 * i + k] + 1);
  }
  const head = /* @__PURE__ */ new Map();
  const before = new Int32Array(count);
  const bonds = [];
  let comparisons = 0;
  for (let i = 0; i < count; i++) {
    const atom = atoms[i];
    const cx = cellOf[3 * i];
    const cy = cellOf[3 * i + 1];
    const cz = cellOf[3 * i + 2];
    for (let z = Math.max(0, cz - 1); z <= cz + 1 && z < size[2]; z++) {
      for (let y = Math.max(0, cy - 1); y <= cy + 1 && y < size[1]; y++) {
        for (let x = Math.max(0, cx - 1); x <= cx + 1 && x < size[0]; x++) {
          for (let j = head.get(x + size[0] * (y + size[1] * z)) ?? -1; j !== -1; j = before[j]) {
            comparisons += 1;
            const other = atoms[j];
            const dx = atom.x - other.x;
            const dy = atom.y - other.y;
            const dz = atom.z - other.z;
            const square = dx * dx + dy * dy + dz * dz;
            const limit = reach[i] + reach[j];
            if (square < limit * limit && square > MIN_BOND * MIN_BOND)
              bonds.push([j, i]);
          }
        }
      }
    }
    if (comparisons > MAX_COMPARISONS_PER_ATOM * count) {
      throw new RenderError("E_LIMIT", `the bond search made more than ${MAX_COMPARISONS_PER_ATOM} comparisons for each atom; the atoms are too dense`);
    }
    if (bonds.length > MAX_BONDS_PER_ATOM * count) {
      throw new RenderError("E_LIMIT", `the bond search found more than ${MAX_BONDS_PER_ATOM} bonds for each atom; the atoms are too dense`);
    }
    const key = cx + size[0] * (cy + size[1] * cz);
    before[i] = head.get(key) ?? -1;
    head.set(key, i);
  }
  bonds.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { bonds, comparisons };
}
function moleculeBonds(molecule) {
  const computed = findBonds(molecule.atoms).bonds;
  if (molecule.explicitBonds.length === 0)
    return { bonds: computed, explicit: 0 };
  const bound = new Uint8Array(molecule.atoms.length);
  for (const [a, b] of molecule.explicitBonds) {
    bound[a] = 1;
    bound[b] = 1;
  }
  const bonds = [...molecule.explicitBonds];
  for (const bond of computed)
    if (bound[bond[0]] === 0 || bound[bond[1]] === 0)
      bonds.push(bond);
  return { bonds, explicit: molecule.explicitBonds.length };
}

export {
  moleculeBonds
};
