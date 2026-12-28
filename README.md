# Garage — versión sueca

Copia independiente de Garage traducida al sueco y adaptada a Suecia. Convive con la versión
española: **talleo.es** (español) y **bilgarage.se** (sueco), en el mismo servidor.

## Qué cambia respecto a la española

- Todos los textos de la app, las páginas públicas y los mensajes de error, en sueco.
- Moneda SEK, moms del 25 %, formatos suecos, zona horaria Europe/Stockholm y datos de ejemplo suecos.
- Planes: 299, 799 y 1 499 kr/mes, moms incluida (`src/lib/db/seed.ts` y `src/routes/index.tsx`).
- Direcciones en sueco (`/app/arbetsordrar`, `/app/kunder`, `/kontakt`…). `/c/…`, `/v/…` y `/t/…` no cambian.
- WhatsApp: a los números suecos escritos con 0 inicial se les añade el prefijo 46.
- Los valores internos de los datos (`recibido`, `presupuesto_enviado`, `itv`…) siguen en español a
  propósito: son identificadores del código y no se ven en pantalla.

## Probar en local

```sh
npm install --legacy-peer-deps
DATABASE_URL=postgres://usuario:clave@127.0.0.1:5432/garage_sv npm run dev
```

## Publicar en bilgarage.se

1. El código está en `reival69/garage-sv`, rama `main`. El servidor publica solo lo que llega ahí.
2. En el DNS de bilgarage.se crea dos registros `A` con la IP del servidor: uno para `@` y otro para
   `www`. No hace falta conectar el dominio a ningún proyecto de Vercel.
3. En el servidor, como root:

   ```bash
   git clone https://github.com/reival69/garage-sv.git /opt/garage-sv
   EMAIL=tu@correo.com bash /opt/garage-sv/deploy/clouding-setup.sh
   sudo bash /opt/garage-sv/deploy/create-superadmin.sh tu@email.com "Tu nombre"
   ```

Todo va separado de la española: carpeta `/opt/garage-sv`, servicio `garage-sv`, puerto 3001, base de
datos `garage_sv`, configuración `/etc/garage-sv.env`, fotos en `/var/lib/garage-sv` y copias diarias
en `/var/backups/garage-sv`. Los talleres y usuarios de una versión no existen en la otra.

## Solicitudes de demo

El formulario de `/kontakt` guarda cada solicitud en la base de datos. El superadmin las ve en
`/admin/forfragningar`, donde puede responder por correo, marcarlas como atendidas o borrarlas.
La app no envía avisos por correo: hay que entrar a mirarlas.

## Stripe

Se puede usar la misma cuenta de Stripe. Añade un segundo webhook a
`https://bilgarage.se/api/stripe/webhook` con los eventos `checkout.session.completed`,
`customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`,
`invoice.paid` e `invoice.payment_failed`. Después, en el servidor:
`sudo bash /opt/garage-sv/deploy/set-stripe-keys.sh`.
