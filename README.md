# Taller Rodante

"Quiero crear un sistema SaaS multi-taller de gestión para talleres mecánicos en español (Argentina), estilo moderno, limpio y optimizado para usarse tanto en celular como en computadora.

En esta primera etapa construí únicamente:
1. Un sistema de registro e inicio de sesión donde el dueño de un taller crea su cuenta y configura los datos de su taller (nombre del taller, teléfono, dirección y logo).
2. La estructura de base de datos en Supabase con aislamiento estricto por taller (taller_id y políticas RLS) para las tablas: talleres, perfiles_usuarios (roles: dueño, mecánico), clientes, vehiculos (con campo patente y qr_token único), ordenes_trabajo, orden_items, stock_productos, movimientos_caja y turnos.
3. Un panel principal (Dashboard) con menú lateral/inferior colapsable para celular que muestre por ahora las secciones vacías (Inicio, Órdenes de Trabajo, Clientes y Autos, Turnos, Caja, Stock, Configuración del Taller) y los datos del taller logueado arriba."

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5124cb67-7359-44da-9a17-f5dc80ec54b9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
