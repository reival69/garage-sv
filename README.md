# Garage — versión sueca

Copia independiente de Garage traducida al sueco y adaptada a Suecia. Convive con la versión
española: **talleo.es** (español, en el servidor de Clouding) y **bilgarage.se** (sueco, en Vercel).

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

## Publicar en Vercel con Supabase

La web se publica en Vercel (proyecto `garage-sv`) con cada cambio en `main`. Los datos están en Supabase
(proyecto `garage-sv`, Estocolmo): las tablas en PostgreSQL y las fotos, firmas y PDF en el almacén
privado `garage`.

1. En Supabase → Integrations, instala la integración de Vercel y conecta el proyecto `garage-sv` de
   Supabase con el proyecto `garage-sv` de Vercel, incluido el entorno Production. Crea las variables
   `POSTGRES_URL`, `SUPABASE_URL` y `SUPABASE_SECRET_KEY`.
2. Vuelve a publicar en Vercel para que la web las use.
3. Opcional: `APP_URL` (dirección para volver desde Stripe), `STRIPE_SECRET_KEY` y
   `STRIPE_WEBHOOK_SECRET`.

Para dar acceso a alguien sin usar la terminal, se guarda en la tabla `password_links` el SHA-256 de un
código aleatorio, y la persona elige su contraseña en `/aktivera/<código>`. El enlace sirve una vez.

Los PDF se envían del navegador a Supabase directamente (máximo 50 MB), porque Vercel no acepta
peticiones de más de 4,5 MB.

## Alternativa: un servidor propio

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
