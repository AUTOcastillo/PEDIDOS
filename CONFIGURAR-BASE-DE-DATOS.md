# Configurar la base de datos y el celular

La app guarda todo en una **Hoja de Google** (tu "base de datos"). Así los datos
no se pierden si se borra la caché o cambias de equipo, y tú y tus empleados
ven los mismos pedidos desde cualquier celular o PC.

Se hace **una sola vez** y toma unos 10 minutos.

---

## Paso 1 · Crear la hoja y el script (desde un computador)

1. Entra a <https://sheets.google.com>, crea una hoja en blanco y ponle de nombre
   **Pedidos Castillo**.
2. En el menú: **Extensiones → Apps Script**. Se abre el editor.
3. Borra todo lo que aparece y pega el contenido del archivo
   [`google-apps-script/Codigo.gs`](google-apps-script/Codigo.gs) de este repositorio.
4. Cambia las dos claves de arriba por unas tuyas y anótalas:
   - `const CLAVE_ADMIN = 'CAMBIA-CLAVE-ADMIN';` → la tuya (ejemplo: `'Castillo-admin-2026'`).
   - `const CLAVE_EMPLEADO = 'CAMBIA-CLAVE-EMPLEADO';` → la de tus empleados (ejemplo: `'Castillo-pedidos'`).
   
   Deben ser **distintas**. Con la de empleado no se ven montos, precios ni créditos.
5. Guarda (ícono de disquete).
6. Arriba, en la lista de funciones, elige **inicializar** y pulsa **Ejecutar**.
   Google pedirá permisos: **Revisar permisos → tu cuenta → Configuración avanzada →
   Ir a (proyecto) → Permitir**. Es normal: el permiso es para que el script
   escriba en *tu* hoja. Se crean las pestañas **Pedidos**, **Lista** e **Historial**.

## Paso 2 · Publicar el script como aplicación web

1. En el editor: **Implementar → Nueva implementación**.
2. En el engranaje de "Tipo" elige **Aplicación web**.
3. Configura:
   - **Ejecutar como:** Yo (tu correo)
   - **Quién tiene acceso:** Cualquier usuario
4. **Implementar** y copia la **URL de la aplicación web** (termina en `/exec`).

> "Cualquier usuario" es necesario para que la app pueda conectarse, pero sin una
> **clave** nadie puede leer ni cambiar nada.
>
> Si algún día cambias el código del script: **Implementar → Gestionar
> implementaciones → editar (lápiz) → Versión: Nueva versión → Implementar**.
> Así el enlace `/exec` sigue siendo el mismo.

## Paso 3 · Publicar la app en internet

**GitHub Pages**
1. En el repositorio PEDIDOS: **Settings → Pages → Branch: `main` / `(root)` → Save**.
2. En 1–2 minutos queda en `https://autocastillo.github.io/PEDIDOS/`.

> En repositorios **privados**, GitHub Pages requiere un plan de pago. Si lo dejas
> público: ahí solo está el programa; los pedidos y las claves **no** están en el
> repositorio, están en tu hoja de Google.

## Paso 4 · Instalar en el celular

- **iPhone:** abre la dirección en **Safari** → **Compartir** → **Agregar a pantalla de inicio**.
- **Android:** abre la dirección en **Chrome** → menú ⋮ → **Agregar a la pantalla principal**.

## Paso 5 · Conectar la app con la hoja (en cada equipo)

Dentro de la app (en iPhone, la del ícono, no la de Safari):

1. Pestaña **Ajustes**.
2. Pega el enlace `/exec` del paso 2 y escribe la clave:
   - en tu celular, la **clave de administrador**;
   - en el de cada empleado, la **clave de empleado**.
3. **Conectar y cargar datos**.

Debe aparecer **"Guardado en la Hoja de Google ✓"** y arriba dirá *Administrador* o *Empleado*.
Si ya tenías pedidos en ese equipo y la hoja está vacía, se suben solos (solo con la clave de administrador).

---

## Cómo funciona

- Cada cambio se guarda en la hoja en un segundo. La app revisa cambios de los demás cada 30 segundos y al volver a abrirla.
- Sin internet, los cambios quedan en espera ("Sin conexión · N cambios por subir") y se suben solos al volver la conexión.
- **Finalizar un pedido** necesita internet: el PIN se revisa en tu script de Google, no en el celular.
  La primera vez que finalices, la app te pide crear el PIN.
- **¿Olvidaste el PIN?** En el editor de Apps Script elige la función **borrarPin** y pulsa **Ejecutar**.
  La próxima vez que finalices, la app te pedirá crear uno nuevo.
- **¿Un empleado ya no trabaja contigo?** Cambia `CLAVE_EMPLEADO` en el script, guarda y publica
  una nueva versión (Implementar → Gestionar implementaciones). Su app deja de conectarse.
- Puedes abrir la hoja para ver o descargar los datos (Archivo → Descargar → Excel).
  **No edites la hoja a mano**: la columna *Datos (no editar)* es la que usa la app.

**Pestañas de la hoja**

| Pestaña | Contenido |
|---|---|
| Pedidos | Pedidos en curso: proveedor, productos, montos, factura, crédito, pago y POS |
| Lista | Lista para pedir: producto, categoría, proveedor, si ya se pidió y faltantes |
| Historial | Pedidos finalizados con su fecha de finalización |

**Opcional:** para no tener que pegar el enlace en cada equipo, escríbelo en
`index.html`, en la línea `const URL_BASE_DATOS = '';`. Así solo pedirá la clave.
