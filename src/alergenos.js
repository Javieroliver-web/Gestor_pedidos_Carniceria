'use strict';
// Alérgenos de los elaborados (10/12/2026).
//
// Son obligatorios también en producto sin envasar (Reglamento UE 1169/2011,
// anexo II; RD 126/2015). Se apuntan en productos.json, en cada elaborado:
//     "alergenos": ["gluten", "huevo", "leche"]
// y salen en la etiqueta del pedido.
//
// REGLA: si un producto no tiene la lista, la etiqueta no dice NADA de él.
// No apuntar nada no significa «sin alérgenos»: eso solo lo puede decir Raúl.
// Un producto que de verdad no tiene ninguno se apunta con "alergenos": [].

// Los 14 del anexo II, con el nombre que sale en la etiqueta.
const OFICIALES = [
  'gluten', 'crustáceos', 'huevo', 'pescado', 'cacahuetes', 'soja', 'leche',
  'frutos de cáscara', 'apio', 'mostaza', 'sésamo', 'sulfitos', 'altramuces', 'moluscos',
];

const sinTildes = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Cómo los escribe la gente → nombre oficial.
const SINONIMOS = new Map([
  ...OFICIALES.map(o => [sinTildes(o), o]),
  ['huevos', 'huevo'], ['lactosa', 'leche'], ['lacteos', 'leche'], ['crustaceo', 'crustáceos'],
  ['cacahuete', 'cacahuetes'], ['mani', 'cacahuetes'], ['frutos secos', 'frutos de cáscara'],
  ['fruto de cascara', 'frutos de cáscara'], ['sesamo', 'sésamo'], ['sulfito', 'sulfitos'],
  ['dioxido de azufre', 'sulfitos'], ['altramuz', 'altramuces'], ['molusco', 'moluscos'],
  ['trigo', 'gluten'], ['cereales con gluten', 'gluten'],
]);

/** { validos: [oficiales, en el orden de OFICIALES], desconocidos: [lo que no se entendió] } */
function normalizar(lista) {
  const validos = new Set(), desconocidos = [];
  for (const x of Array.isArray(lista) ? lista : []) {
    const oficial = SINONIMOS.get(sinTildes(x));
    if (oficial) validos.add(oficial); else if (String(x).trim()) desconocidos.push(String(x).trim());
  }
  return { validos: OFICIALES.filter(o => validos.has(o)), desconocidos };
}

/** Alérgenos de todos los artículos de un pedido, sin repetir, en el orden oficial. */
function delPedido(articulos) {
  const todos = (articulos || []).flatMap(a => a.alergenos || []);
  return normalizar(todos).validos;
}

module.exports = { OFICIALES, normalizar, delPedido };
