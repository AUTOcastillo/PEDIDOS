/**
 * Base de datos de Control de Pedidos — Autoservicio Castillo
 * -----------------------------------------------------------
 * Este script se pega en una Hoja de Google (Extensiones → Apps Script)
 * y se publica como "Aplicación web". La app (index.html) le envía y le
 * pide los datos. Todo queda guardado en 3 pestañas de la hoja:
 *   Pedidos · Lista · Historial
 *
 * IMPORTANTE: cambia las dos claves de abajo por unas tuyas.
 *  - CLAVE_ADMIN: la usas tú. Ves montos y créditos y finalizas pedidos.
 *  - CLAVE_EMPLEADO: la usan tus empleados. Hacen pedidos y marcan llegadas,
 *    pero el servidor NUNCA les envía montos, precios ni créditos.
 */
const CLAVE_ADMIN = 'CAMBIA-CLAVE-ADMIN';
const CLAVE_EMPLEADO = 'CAMBIA-CLAVE-EMPLEADO';

const HOJAS = {
  Pedidos:   ['ID', 'Proveedor', 'Fecha pedido', 'Quedó de llegar', 'Productos', 'Monto acordado', 'Llegó', 'Fecha llegada',
              'Nº factura', 'Valor factura', 'Crédito', 'Vence', 'Pagado', 'Fecha pago', 'En POS', 'Notas', 'Actualizado', 'Datos (no editar)'],
  Historial: ['ID', 'Proveedor', 'Fecha pedido', 'Quedó de llegar', 'Productos', 'Monto acordado', 'Llegó', 'Fecha llegada',
              'Nº factura', 'Valor factura', 'Crédito', 'Vence', 'Pagado', 'Fecha pago', 'En POS', 'Notas', 'Finalizado', 'Datos (no editar)'],
  Lista:     ['ID', 'Producto', 'Categoría', 'Proveedor', 'Ya pedido', 'Cantidad', 'Nota', 'Actualizado', 'Datos (no editar)'],
};
const NOMBRE = { pedidos: 'Pedidos', historial: 'Historial', lista: 'Lista' };
// Columnas que se guardan como texto (fechas AAAA-MM-DD, IDs, factura) para que Sheets no las convierta.
const COLS_TEXTO = { Pedidos: [1, 3, 4, 8, 9, 12, 14], Historial: [1, 3, 4, 8, 9, 12, 14], Lista: [1] };
// Datos que solo ve y cambia el administrador.
const SOLO_ADMIN = ['monto', 'valorFactura', 'credito', 'fVence', 'pagado', 'fPago'];

/** Ejecuta esta función una vez desde el editor para crear las pestañas y dar permisos. */
function inicializar() {
  Object.keys(HOJAS).forEach(hoja);
  Logger.log('Listo: pestañas Pedidos, Lista e Historial creadas.');
}

/** Si olvidas el PIN de finalizar: ejecuta esta función desde el editor y crea uno nuevo en la app. */
function borrarPin() {
  PropertiesService.getScriptProperties().deleteProperty('PIN');
  Logger.log('PIN borrado. La próxima vez que finalices un pedido, la app te pedirá crear uno nuevo.');
}

function doGet() {
  return json({ ok: true, mensaje: 'Base de datos de pedidos activa.' });
}

function doPost(e) {
  let c;
  try { c = JSON.parse(e.postData.contents); } catch (err) { return json({ ok: false, error: 'Solicitud inválida' }); }
  if (CLAVE_ADMIN.indexOf('CAMBIA') === 0 || CLAVE_EMPLEADO.indexOf('CAMBIA') === 0)
    return json({ ok: false, error: 'Cambia las claves en el script antes de usarlo' });
  const rol = c && c.clave === CLAVE_ADMIN ? 'admin' : c && c.clave === CLAVE_EMPLEADO ? 'empleado' : null;
  if (!rol) return json({ ok: false, error: 'Clave incorrecta' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (c.accion === 'leer') return json(leer(rol));
    if (c.accion === 'tienePin') return json({ ok: true, tiene: !!PropertiesService.getScriptProperties().getProperty('PIN') });
    if (c.accion === 'crearPin') return json(crearPin(rol, c.pin));
    if (c.accion === 'finalizar') return json(finalizar(rol, c.id, c.pin));
    if (c.accion === 'cambios') return json(cambios(rol, c.cambios || []));
    return json({ ok: false, error: 'Acción desconocida' });
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------- acciones

function leer(rol) {
  const r = { ok: true, rol: rol };
  Object.keys(NOMBRE).forEach(n => {
    const datos = cargar(NOMBRE[n]);
    r[n] = rol === 'admin' || n === 'lista' ? datos : datos.map(ocultar);
  });
  return r;
}

function cambios(rol, lista) {
  const db = {};
  Object.keys(NOMBRE).forEach(n => db[n] = cargar(NOMBRE[n]));
  let aplicados = 0;
  lista.forEach(c => {
    if (!NOMBRE[c.n]) return;
    if (rol !== 'admin' && c.n === 'historial') return;            // el historial solo lo cambia el administrador
    const tabla = db[c.n];
    if (c.t === 'del') {
      if (rol !== 'admin' && c.n !== 'lista') return;              // los empleados solo borran de la lista
      const i = tabla.findIndex(o => o.id === c.id);
      if (i >= 0) tabla.splice(i, 1);
      aplicados++;
      return;
    }
    if (c.t === 'put' && c.o && c.o.id) {
      const nuevo = c.o, i = tabla.findIndex(o => o.id === nuevo.id);
      if (rol !== 'admin' && c.n === 'pedidos') conservar(nuevo, i >= 0 ? tabla[i] : null);
      if (i >= 0) tabla[i] = nuevo; else tabla.push(nuevo);
      aplicados++;
    }
  });
  Object.keys(NOMBRE).forEach(n => escribir(NOMBRE[n], db[n]));
  return { ok: true, aplicados: aplicados };
}

function crearPin(rol, pin) {
  if (rol !== 'admin') return { ok: false, error: 'Solo el administrador' };
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('PIN')) return { ok: false, error: 'Ya hay un PIN creado' };
  if (!/^\d{4,8}$/.test(String(pin || ''))) return { ok: false, error: 'El PIN debe tener de 4 a 8 números' };
  const sal = Utilities.getUuid();
  props.setProperty('PIN', JSON.stringify({ sal: sal, hash: resumen(sal + pin) }));
  return { ok: true };
}

function finalizar(rol, id, pin) {
  if (rol !== 'admin') return { ok: false, error: 'Solo el administrador puede finalizar' };
  const guardado = PropertiesService.getScriptProperties().getProperty('PIN');
  if (!guardado) return { ok: false, error: 'Primero crea tu PIN' };
  const p = JSON.parse(guardado);
  if (resumen(p.sal + String(pin || '')) !== p.hash) return { ok: false, error: 'PIN incorrecto' };
  const pedidos = cargar('Pedidos'), historial = cargar('Historial');
  const i = pedidos.findIndex(o => o.id === id);
  if (i < 0) return { ok: false, error: 'No se encontró el pedido' };
  const o = pedidos.splice(i, 1)[0];
  o.fin = Date.now();
  historial.push(o);
  escribir('Pedidos', pedidos);
  escribir('Historial', historial);
  return { ok: true };
}

// ---------------------------------------------------------------- empleados

/** Quita montos, precios y créditos antes de enviar un pedido a un empleado. */
function ocultar(o) {
  const c = JSON.parse(JSON.stringify(o));
  SOLO_ADMIN.forEach(k => delete c[k]);
  (c.items || []).forEach(i => delete i.p);
  return c;
}

/** Cuando un empleado guarda, se conservan los montos, precios y créditos que puso el administrador. */
function conservar(nuevo, viejo) {
  SOLO_ADMIN.forEach(k => {
    if (viejo && viejo[k] !== undefined) nuevo[k] = viejo[k]; else delete nuevo[k];
  });
  (nuevo.items || []).forEach(i => {
    const v = viejo && (viejo.items || []).find(x => norm(x.n) === norm(i.n));
    if (v && v.p !== undefined && v.p !== '') i.p = v.p; else delete i.p;
  });
}

// ---------------------------------------------------------------- hoja

function hoja(nombre) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nombre);
  if (!sh) {
    sh = ss.insertSheet(nombre);
    sh.getRange(1, 1, 1, HOJAS[nombre].length).setValues([HOJAS[nombre]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

/** Lee una pestaña. La última columna guarda el pedido completo; las demás son para leerla fácil. */
function cargar(nombre) {
  const sh = hoja(nombre), n = HOJAS[nombre].length, filas = sh.getLastRow() - 1;
  if (filas <= 0) return [];
  return sh.getRange(2, n, filas, 1).getValues()
    .map(f => { try { return JSON.parse(f[0]); } catch (e) { return null; } })
    .filter(o => o && o.id);
}

function escribir(nombre, datos) {
  const sh = hoja(nombre), n = HOJAS[nombre].length;
  const orden = nombre === 'Lista'
    ? (a, b) => String(a.cat || '').localeCompare(String(b.cat || '')) || String(a.txt || '').localeCompare(String(b.txt || ''))
    : nombre === 'Historial' ? (a, b) => (b.fin || 0) - (a.fin || 0)
    : (a, b) => String(a.fPedido || '').localeCompare(String(b.fPedido || ''));
  const filas = datos.slice().sort(orden).map(o => fila(nombre, o));
  const viejas = sh.getLastRow() - 1;
  if (viejas > 0) sh.getRange(2, 1, viejas, n).clearContent();
  if (!filas.length) return;
  COLS_TEXTO[nombre].forEach(c => sh.getRange(2, c, filas.length, 1).setNumberFormat('@'));
  sh.getRange(2, 1, filas.length, n).setValues(filas);
}

function fila(nombre, o) {
  const si = b => b ? 'Sí' : 'No';
  const fecha = t => t ? new Date(t) : '';
  if (nombre === 'Lista')
    return [o.id, o.txt || '', o.cat || '', o.prov || '', si(o.hecho), o.c || '', o.nota || '', fecha(o.upd), JSON.stringify(o)];
  const productos = (o.items || []).map(i => {
    const est = i.ok === false ? ' [faltó]' : i.ok === 'inc' ? ' [incompleto' + (i.rec !== undefined && i.rec !== '' ? ': llegaron ' + i.rec : '') + ']' : i.ok ? ' [llegó]' : '';
    return (i.n || '') + (i.c ? ' x' + i.c : '') + (Number(i.p) > 0 ? ' @' + i.p : '') + est;
  }).join(' | ');
  return [o.id, o.prov || '', o.fPedido || '', o.fEntrega || '', productos, Number(o.monto) || 0, si(o.llego), o.fLlego || '',
    o.factura || '', Number(o.valorFactura) || 0, si(o.credito), o.fVence || '', si(o.pagado), o.fPago || '', si(o.pos), o.notas || '',
    fecha(nombre === 'Historial' ? o.fin : o.upd), JSON.stringify(o)];
}

// ---------------------------------------------------------------- utilidades

function resumen(texto) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8)
    .map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}
function norm(s) {
  return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
