import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  moleculeBonds
} from "../chunk-GSKMUKQ7.mjs";
import {
  readMoleculeRequest
} from "../chunk-SZK632VU.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/molecule/backend-json.js
function moleculeStructure(molecule) {
  const bonds = moleculeBonds(molecule);
  const elements = {};
  const atoms = molecule.atoms.map((atom) => {
    elements[atom.element] = (elements[atom.element] ?? 0) + 1;
    return {
      element: atom.element,
      position: [atom.x, atom.y, atom.z],
      ...atom.label === void 0 ? {} : { label: atom.label },
      ...atom.residue === void 0 ? {} : { residue: atom.residue }
    };
  });
  const cell = molecule.cell;
  return {
    schema: "molecule",
    version: STRUCTURE_VERSION,
    source: molecule.type,
    ...molecule.title === void 0 ? {} : { title: molecule.title },
    atoms,
    bonds: bonds.bonds.map(([a, b]) => [a, b]),
    ...cell === void 0 ? {} : { cell: { a: cell.a, b: cell.b, c: cell.c, alpha: cell.alpha, beta: cell.beta, gamma: cell.gamma, vectors: cell.vectors.map((vector) => [...vector]) } },
    counts: { atoms: atoms.length, bonds: bonds.bonds.length, explicitBonds: bonds.explicit, elements }
  };
}
async function render(request) {
  const names = Object.keys(request.options);
  if (names.length > 0) {
    throw new RenderError("E_INPUT", `${request.type} to json takes no options; got ${names.join(", ")}`);
  }
  const molecule = readMoleculeRequest(request);
  const out = writeStructure(moleculeStructure(molecule), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(molecule.warnings, out.warnings) };
}
export {
  moleculeStructure,
  render
};
