// From a diagram to a generated shape with its name, for every place that draws one.
import { generate } from './coxeter.js';
import { NotUniformError } from './alternate.js';
import { analyse, specOf, nameFromData } from './diagram.js';

const STOP_KINDS = new Set(['hyperbolic', 'product-affine', 'bad-alternation', 'bad-star']);

/**
 * @param {{labels:number[], rings:number[], side?:{at:number,label:number}|null}} diagram
 * @param {{force?: boolean}} [options] force: generate even shapes too large for the main viewer
 * @returns {{info: object, spec?: object, data?: object, problem?: string}}
 *   problem: why nothing can be drawn — an info.kind such as 'hyperbolic', 'tooLarge',
 *   or a key of PROBLEM_TEXT ('not-uniform', 'degenerate')
 */
export function realise({ labels, rings, side = null }, { force = false } = {}) {
  const info = analyse(labels, rings, side);
  if (STOP_KINDS.has(info.kind)) return { info, problem: info.kind };
  const spec = specOf(info);
  if (info.tooLarge && !force) return { info, spec, problem: 'tooLarge' };
  let data;
  try {
    data = generate(spec);
  } catch (err) {
    if (err instanceof NotUniformError) return { info, spec, problem: 'not-uniform' };
    throw err;
  }
  if (!info.exotic) return { info, spec, data };
  const named = nameFromData(info, data);
  if (named.problem) return { info, spec, problem: named.problem };
  return { info: { ...info, name: named.name }, spec, data };
}
