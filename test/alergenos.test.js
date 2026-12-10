'use strict';
// Alérgenos en la etiqueta (10/12/2026). Ejecutar con: npm test
const test = require('node:test');
const assert = require('node:assert');
const a = require('../src/alergenos');
process.env.GROQ_API_KEY ||= 'x';   // printService carga src/config, que la exige (como en aiService.test.js)
const { _fitLabel, _textoEtiqueta } = require('../src/services/printService');

test('la lista oficial son los 14 del Reglamento UE 1169/2011', () => {
  assert.strictEqual(a.OFICIALES.length, 14);
});

test('se aceptan los nombres como los escribe la gente y se dejan en el oficial', () => {
  assert.deepStrictEqual(a.normalizar(['Gluten', 'huevos', 'LECHE', 'mostaza']).validos, ['gluten', 'huevo', 'leche', 'mostaza']);
  // Salen en el orden del anexo II, no en el que se escribieron.
  assert.deepStrictEqual(a.normalizar(['sulfitos', 'frutos secos']).validos, ['frutos de cáscara', 'sulfitos']);
});

test('un nombre que no es alérgeno oficial se avisa y no se imprime', () => {
  const r = a.normalizar(['gluten', 'pimentón']);
  assert.deepStrictEqual(r.validos, ['gluten']);
  assert.deepStrictEqual(r.desconocidos, ['pimentón']);
});

test('de un pedido salen los alérgenos de todos sus elaborados, sin repetir y en orden', () => {
  const articulos = [
    { producto: 'flamenquín', alergenos: ['huevo', 'gluten', 'leche'] },
    { producto: 'san jacobo', alergenos: ['leche', 'gluten'] },
    { producto: 'lomo' },
  ];
  assert.deepStrictEqual(a.delPedido(articulos), ['gluten', 'huevo', 'leche']);
});

test('sin datos de alérgenos la etiqueta NO dice nada de alérgenos (nunca «sin alérgenos»)', () => {
  const texto = _textoEtiqueta({ articulos: [{ cantidad: '1 kg', producto: 'lomo' }], diaCorto: 'VIE' }, '1234', new Date(2026, 11, 10, 12, 0));
  assert.ok(!/al[eé]rgen/i.test(texto));
});

test('con datos, la etiqueta lleva la línea de alérgenos y sigue cabiendo', () => {
  const pedido = { articulos: [{ cantidad: '4', producto: 'flamenquín', alergenos: ['gluten', 'huevo', 'leche'] }], diaCorto: 'VIE' };
  const texto = _textoEtiqueta(pedido, '1234', new Date(2026, 11, 10, 12, 0));
  assert.match(texto, /ALERGENOS: gluten, huevo, leche/);
  assert.ok(!_fitLabel(texto).text.includes('ver panel'));
});
