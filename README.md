# PEDIDOS

Control de pedidos a proveedores — Autoservicio Castillo.

Abre `index.html` en el navegador (celular o PC). Cada pedido pasa por 5 pasos:

| Paso | Qué se registra |
|---|---|
| 1. ¿En cuánto quedó? | Monto acordado y fecha en que quedó de llegar |
| 2. ¿Ya llegó? | Fecha, Nº y valor de la factura, y revisión producto por producto (llegó / incompleto / faltó) |
| 3. ¿Es a crédito? | Fecha de vencimiento |
| 4. ¿Ya se pagó? | Fecha de pago |
| 5. ¿Ya está en el sistema POS? | Sí / No |

- **Lista para pedir**: checklist general por categorías, con proveedor sugerido según a quién se le pidió antes y botón *Hacer pedido* por proveedor.
- **Faltantes**: lo que falta o llega incompleto regresa solo a la Lista para pedir, sin proveedor, para pedírselo a otro.
- **Créditos**: por pagar, vencidos, pagados y cuánto se le debe a cada proveedor, con el valor de la factura.
- **Alertas**: al abrir la app avisa de los créditos que vencen en los próximos 3 días o ya vencieron (marcar *Ya se pagó* o *Todavía no*).
- **Historial**: solo el administrador finaliza pedidos, con PIN.
- **Administrador y empleados**: cada uno entra con su clave. Los empleados hacen pedidos y marcan llegadas; el servidor nunca les envía montos, precios ni créditos.
- **Base de datos en Google Sheets**: cada cambio se guarda en tu hoja de Google (funciona sin internet y sincroniza al volver). Configuración paso a paso en [CONFIGURAR-BASE-DE-DATOS.md](CONFIGURAR-BASE-DE-DATOS.md).
- **Respaldo para Excel** (Historial → *Descargar respaldo*).
- Instalable en iPhone y Android (Safari → Compartir → Agregar a pantalla de inicio).
