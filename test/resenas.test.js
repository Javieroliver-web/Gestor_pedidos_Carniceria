'use strict';
// Pedir reseña de Google al día siguiente de recoger (10/12/2026). Ejecutar con: npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Resenas, siguienteHueco, mensaje } = require('../src/resenas');

const URL = 'https://g.page/r/ejemplo/review';
const fichero = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'resenas-')), 'resenas.json');
const pedido = (extra = {}) => ({ pin: '1234', sender: '34600000000@c.us', chatId: '34600000000@c.us', status: 'done', ...extra });

test('sin enlace de la ficha de Google no se programa nada (apagado)', () => {
  const r = new Resenas({ file: fichero(), url: '' });
  assert.strictEqual(r.programar(pedido(), new Date(2026, 11, 10, 12)), false);
  assert.deepStrictEqual(r.vencidas(new Date(2026, 11, 20)), []);
});

test('se manda al día siguiente a las 11:00, y el domingo pasa al lunes', () => {
  assert.deepStrictEqual(siguienteHueco(new Date(2026, 11, 10, 18, 30)), new Date(2026, 11, 11, 11, 0));  // jue → vie
  assert.deepStrictEqual(siguienteHueco(new Date(2026, 11, 12, 13, 0)), new Date(2026, 11, 14, 11, 0));  // sáb → lun
});

test('no vence antes de su hora y sí después', () => {
  const r = new Resenas({ file: fichero(), url: URL });
  assert.ok(r.programar(pedido(), new Date(2026, 11, 10, 12)));
  assert.strictEqual(r.vencidas(new Date(2026, 11, 11, 10, 59)).length, 0);
  assert.strictEqual(r.vencidas(new Date(2026, 11, 11, 11, 0)).length, 1);
});

test('unaVezPorCliente: aunque vuelva a pedir, no se le pide otra reseña', () => {
  const file = fichero();
  const r = new Resenas({ file, url: URL });
  r.programar(pedido(), new Date(2026, 11, 10, 12));
  const [v] = r.vencidas(new Date(2026, 11, 11, 12));
  r.marcar(v.sender, true, new Date(2026, 11, 11, 12));
  assert.strictEqual(r.programar(pedido({ pin: '9999' }), new Date(2026, 11, 20, 12)), false);
  // y se acuerda tras reiniciar el bot
  assert.strictEqual(new Resenas({ file, url: URL }).programar(pedido({ pin: '8888' }), new Date(2026, 11, 21, 12)), false);
  assert.deepStrictEqual(r.vencidas(new Date(2027, 0, 1)), []);
});

test('si falla el envío se reintenta al día siguiente, y como mucho dos veces', () => {
  const r = new Resenas({ file: fichero(), url: URL });
  r.programar(pedido(), new Date(2026, 11, 10, 12));
  r.marcar(pedido().sender, false, new Date(2026, 11, 11, 11));
  assert.strictEqual(r.vencidas(new Date(2026, 11, 11, 23)).length, 0);
  assert.strictEqual(r.vencidas(new Date(2026, 11, 12, 11)).length, 1);
  r.marcar(pedido().sender, false, new Date(2026, 11, 12, 11));
  assert.deepStrictEqual(r.vencidas(new Date(2027, 0, 1)), []);
});

test('sin chat de WhatsApp (pedido hecho a mano) no se programa', () => {
  const r = new Resenas({ file: fichero(), url: URL });
  assert.strictEqual(r.programar(pedido({ chatId: null }), new Date(2026, 11, 10, 12)), false);
});

test('el mensaje es neutro: sin regalos ni «si te ha gustado» (normas de Google)', () => {
  const m = mensaje(URL);
  assert.ok(m.includes(URL));
  assert.ok(!/gustad|descuento|regalo|sorteo|5 estrellas/i.test(m));
});
