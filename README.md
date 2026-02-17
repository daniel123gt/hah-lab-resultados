# Portal de Pacientes — Resultados de Laboratorio

Aplicación frontend para que los pacientes consulten sus órdenes y resultados de laboratorio (Health at Home). Stack: React Router v7, Vite, TypeScript, Tailwind v4, Supabase.

## Requisitos

- Node.js 18+
- Cuenta Supabase (mismo proyecto que el ERP)

## Configuración

1. Instalar dependencias: `npm install`
2. Copiar variables de entorno: `cp .env.example .env`
3. En `.env`, definir:
   - `VITE_SUPABASE_URL`: URL del proyecto Supabase
   - `VITE_SUPABASE_ANON_KEY`: clave anónima (anon key) del proyecto

## Scripts

- `npm run dev` — Servidor de desarrollo
- `npm run build` — Build de producción
- `npm run preview` — Vista previa del build

## Rutas

- `/` — Redirige a `/login` o `/mis-examenes` según sesión
- `/login` — Inicio de sesión (Nro. documento + contraseña)
- `/mis-examenes` — Listado de órdenes del paciente (protegido)
- `/mis-examenes/:id` — Detalle de una orden y resultados (protegido)

## Backend

- Login: `POST {{SUPABASE_URL}}/functions/v1/patient-login` con `{ "dni", "password" }`.
- Tras login exitoso se usa `supabase.auth.setSession(session)` para que RLS aplique al paciente.
- Tablas: `patients`, `lab_exam_orders`, `lab_exam_order_items`, `patient_portal_users`.
