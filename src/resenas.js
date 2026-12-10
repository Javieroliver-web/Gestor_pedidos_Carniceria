'use strict';
// Pedir reseña de Google al día siguiente de recoger (10/12/2026).
// Idea 3 de PROPUESTA-AUTOMATIZACION.md (web de la carnicería).
//
// - Apagado mientras RESENA_GOOGLE_URL esté vacío en .env (el enlace «Pedir
//   reseñas» de la ficha de Google de la tienda: lo da Raúl).
// - Al marcar un pedido como RECOGIDO se programa un WhatsApp para el día
//   siguiente a las 11:00 (el domingo pasa al lunes).
// - UNA SOLA VEZ POR CLIENTE, para siempre (resenas.json), aunque vuelva a pedir.
// - Mensaje neutro: Google prohíbe dar algo a cambio o pedírsela solo a los
//   contentos. index.js manda como mucho uno por minuto (no arriesgar el número).
const { readJson, writeJsonAtomic } = require('./storage');

const HORA = 11;
const MAX_INTENTOS = 2;

function siguienteHueco(desde) {
  const d = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + 1, HORA, 0, 0, 0);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);   // domingo → lunes
  return d;
}

function mensaje(url) {
  return '¡Hola! Gracias por tu pedido en la Carnicería Raúl Oliver 😊\n' +
    `Si tienes un momento, nos ayudaría mucho que dejaras tu opinión en Google: ${url}\n` +
    'Es el único mensaje que te mandaremos sobre esto.';
}

class Resenas {
  constructor({ file, url = process.env.RESENA_GOOGLE_URL || '', log } = {}) {
    this.file = file;
    this.url = String(url).trim();
    this.log = log;
    const datos = readJson(file, {}, log);
    this.clientes = (datos && typeof datos.clientes === 'object' && datos.clientes) || {};
  }

  get activa() { return Boolean(this.url); }

  _guardar() { writeJsonAtomic(this.file, { clientes: this.clientes }); }

  /** Al recoger un pedido. true si ha quedado programada. */
  programar(pedido, ahora = new Date()) {
    if (!this.activa || !pedido?.chatId || !pedido.sender) return false;
    if (this.clientes[pedido.sender]) return false;          // ya se le pidió (o está pendiente)
    this.clientes[pedido.sender] = {
      chatId: pedido.chatId, pin: pedido.pin, programada: ahora.toISOString(),
      cuando: siguienteHueco(ahora).toISOString(), intentos: 0, enviada: null,
    };
    this._guardar();
    return true;
  }

  /** Las que ya toca mandar: [{ sender, chatId, pin }]. */
  vencidas(ahora = new Date()) {
    if (!this.activa) return [];
    return Object.entries(this.clientes)
      .filter(([, c]) => !c.enviada && c.intentos < MAX_INTENTOS && new Date(c.cuando) <= ahora)
      .map(([sender, c]) => ({ sender, chatId: c.chatId, pin: c.pin }));
  }

  /** Tras intentar mandarla: si falla, otra vez mañana (máximo MAX_INTENTOS). */
  marcar(sender, ok, ahora = new Date()) {
    const c = this.clientes[sender];
    if (!c) return;
    c.intentos += 1;
    if (ok) c.enviada = ahora.toISOString();
    else c.cuando = siguienteHueco(ahora).toISOString();
    this._guardar();
  }

  mensaje() { return mensaje(this.url); }
}

// Nombre de la variable de .env, también para scripts/verificar.js.
const VARIABLE = 'RESENA_GOOGLE_URL';

module.exports = { Resenas, siguienteHueco, mensaje, VARIABLE, MAX_INTENTOS };
