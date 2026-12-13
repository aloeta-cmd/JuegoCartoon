// Validador de esquemas mínimo (sin dependencias) para el contenido del juego.
// Un esquema es un objeto { type, ... }:
//   string  { minLength?, enum? }      number { min?, max?, int? }      bool
//   array   { items, minItems?, maxItems? }    tuple { items: [esq, ...] }
//   object  { props: { clave: esq }, extra?: bool }   any
// Cualquier esquema admite `optional: true` (dentro de un objeto).
// validate() devuelve una lista de errores legibles («ruta: problema»); vacía si todo es correcto.

export function validate(value, schema, path = '$') {
  const errs = [];
  check(value, schema, path, errs);
  return errs;
}

function typeOf(v) {
  if (Array.isArray(v)) return 'array';
  if (v === null) return 'null';
  return typeof v;
}

function check(v, s, path, errs) {
  const t = typeOf(v);
  switch (s.type) {
    case 'any':
      return;
    case 'string':
      if (t !== 'string') return errs.push(`${path}: se esperaba texto y hay ${t}`);
      if (s.minLength != null && v.length < s.minLength) errs.push(`${path}: texto demasiado corto (mín. ${s.minLength})`);
      if (s.enum && !s.enum.includes(v)) errs.push(`${path}: «${v}» no es uno de ${s.enum.join(', ')}`);
      return;
    case 'number':
      if (t !== 'number' || !Number.isFinite(v)) return errs.push(`${path}: se esperaba un número y hay ${t}`);
      if (s.int && !Number.isInteger(v)) errs.push(`${path}: debe ser entero`);
      if (s.min != null && v < s.min) errs.push(`${path}: ${v} < mínimo ${s.min}`);
      if (s.max != null && v > s.max) errs.push(`${path}: ${v} > máximo ${s.max}`);
      return;
    case 'bool':
      if (t !== 'boolean') errs.push(`${path}: se esperaba sí/no (boolean) y hay ${t}`);
      return;
    case 'array':
      if (t !== 'array') return errs.push(`${path}: se esperaba una lista y hay ${t}`);
      if (s.minItems != null && v.length < s.minItems) errs.push(`${path}: hacen falta al menos ${s.minItems} elementos`);
      if (s.maxItems != null && v.length > s.maxItems) errs.push(`${path}: como mucho ${s.maxItems} elementos`);
      v.forEach((x, i) => check(x, s.items, `${path}[${i}]`, errs));
      return;
    case 'tuple':
      if (t !== 'array') return errs.push(`${path}: se esperaba una tupla y hay ${t}`);
      if (v.length !== s.items.length) return errs.push(`${path}: la tupla debe tener ${s.items.length} elementos`);
      v.forEach((x, i) => check(x, s.items[i], `${path}[${i}]`, errs));
      return;
    case 'object': {
      if (t !== 'object') return errs.push(`${path}: se esperaba un objeto y hay ${t}`);
      for (const [k, ps] of Object.entries(s.props || {})) {
        if (v[k] === undefined) {
          if (!ps.optional) errs.push(`${path}.${k}: falta`);
        } else check(v[k], ps, `${path}.${k}`, errs);
      }
      if (!s.extra) for (const k of Object.keys(v)) if (!s.props?.[k]) errs.push(`${path}.${k}: clave desconocida`);
      return;
    }
    default:
      errs.push(`${path}: tipo de esquema desconocido «${s.type}»`);
  }
}

// atajos para escribir esquemas
export const S = {
  str: (o = {}) => ({ type: 'string', minLength: 1, ...o }),
  num: (o = {}) => ({ type: 'number', ...o }),
  int: (o = {}) => ({ type: 'number', int: true, ...o }),
  bool: (o = {}) => ({ type: 'bool', ...o }),
  arr: (items, o = {}) => ({ type: 'array', items, ...o }),
  tuple: (...items) => ({ type: 'tuple', items }),
  obj: (props, o = {}) => ({ type: 'object', props, ...o }),
  opt: (s) => ({ ...s, optional: true }),
  any: () => ({ type: 'any' }),
};
