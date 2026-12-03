# RooReads — Decodable Readers AI & PhonicsExpert Chat

Plataforma educativa Full Stack construida con **Next.js (App Router)**, **React**, **TailwindCSS**, **shadcn/ui**, **Prisma ORM** y **Supabase (PostgreSQL)**. Integra generación algorítmica de libros decodificables (*Decodable Readers*) validados con Zod y el asistente pedagógico especializado **PhonicsExpert AI** en fonética sintética (*Synthetic Phonics*).

## Enlace en producción y cuentas de prueba

- **Aplicación desplegada en Vercel**: https://rooreads-felipe.vercel.app/

| Rol | Nombre | Correo electrónico | Contraseña |
| :--- | :--- | :--- | :--- |
| **Profesor (`ADMIN`)** | Profe Felipe | `felipe.cadavidr+profesor@udea.edu.co` | `Wc2zwx3AvU9` |
| **Estudiante (`USER`)** | Juanito Perez | `felipe.cadavidr+estudiante@udea.edu.co` | `Wc2zwx3AvU9` |

---

## Integrantes

- *Felipe Cadavid Rincon - felipe.cadavidr@udea.edu.co*

---

## 1. Arquitectura y Stack Tecnológico

```text
[ Cliente Web: Next.js App Router + shadcn/ui ]
         │  (HTTPS / API Routes)
         ▼
[ Backend: Next.js API Routes + Middleware RBAC (NextAuth JWT) ]
         ├── Autenticación y Roles (ADMIN / USER)
         ├── Generador de Decodables (System Prompt + Validación Zod)
         ├── Chat Experto PhonicsExpert AI (Contexto conversacional)
         └── Administración (Usuarios, Estadísticas y Config IA)
         │                         │
         ▼                         ▼
[ Supabase PostgreSQL ]     [ Proveedor IA en Servidor ]
  Prisma ORM                  Groq (default) / OpenAI / Gemini / Ollama
```

- **Frontend y Estilos**: Next.js 15, React 19, TailwindCSS y librería de componentes **shadcn/ui** (`ui.shadcn.com`) + Lucide React. Tipografía `Plus Jakarta Sans` para la interfaz y `Lexend` para el visor de lectura infantil.
- **Autenticación y RBAC**: NextAuth v4 (estrategia JWT + Credentials + `bcryptjs`), con validación en `src/middleware.ts` y verificación en cada endpoint del backend.
- **Persistencia**: PostgreSQL en Supabase gestionado con Prisma ORM (`prisma/schema.prisma`).
- **Motor de IA (Server-Side)**: Adaptador multi-proveedor en `src/lib/ai-provider.ts`. Las claves de API nunca se exponen en el navegador. Soporta `groq` (por defecto con `llama-3.3-70b-versatile`), `openai`, `gemini`, `ollama` y modo demostrativo (`mock`) cuando no hay clave configurada.

---

## 2. Roles y Permisos (RBAC)

| Módulo / Funcionalidad | Maestro (`ADMIN`) | Estudiante (`USER`) |
| :--- | :--- | :--- |
| Panel de Cursos y Estudiantes (`/teacher/dashboard`) | Total | Sin acceso |
| Generación de Decodables con IA (`/api/decodables/generate`) | Total | Sin acceso |
| Biblioteca Institucional (`/teacher/decodables`) | Catálogo completo | Solo libros asignados (`/student/library`) |
| Visor de Lectura e Impresión PDF | Habilitado | Habilitado para sus libros asignados |
| Chat Experto PhonicsExpert AI (`/teacher/chat`) | Total (crear, historial, borrar) | Sin acceso (ruta y API protegidas) |
| Usuarios, Roles y Estadísticas (`/teacher/users`) | Total | Sin acceso |
| Configuración del Asistente IA (`/teacher/settings`) | Total | Sin acceso |

---

## 3. Modelo de Datos (`prisma/schema.prisma`)

- **Datos Maestros**: `User`, `Course`, `StudentProfile`, `Decodable`, `AssistantConfig`.
- **Datos Transaccionales**: `Assignment`, `Conversation`, `Message`.

---

## 4. Instalación, Configuración y Ejecución Local

1. **Instalar dependencias**:
   ```bash
   npm install
   ```

2. **Configurar variables de entorno**:
   Copia `.env.example` a `.env` y completa tus credenciales de Supabase, NextAuth y el proveedor de IA:
   ```bash
   cp .env.example .env
   ```

   Variables requeridas:
   - `DATABASE_URL`: URL de conexión pooled de Supabase (`:6543/postgres?pgbouncer=true`).
   - `DIRECT_URL`: URL de conexión directa de Supabase (`:5432/postgres`) para migraciones.
   - `NEXTAUTH_SECRET`: Cadena aleatoria segura.
   - `NEXTAUTH_URL`: `http://localhost:3000` (o la URL de Vercel en producción).
   - `AI_PROVIDER`: `groq` (o `openai` / `gemini` / `ollama` / `mock`).
   - `AI_PROVIDER_API_KEY`: Clave secreta del proveedor de IA.
   - `AI_MODEL_NAME`: Ej. `gemini-3.5-flash-lite` (Gemini) o `llama-3.3-70b-versatile` (Groq).

3. **Ejecutar migraciones y seed inicial**:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init_decodables_schema
   npm run db:seed
   ```

4. **Iniciar en desarrollo**:
   ```bash
   npm run dev
   ```

### Cuentas de prueba (acceso directo)
- **Profesor (`ADMIN`) — Profe Felipe**: `felipe.cadavidr+profesor@udea.edu.co` / `Wc2zwx3AvU9`
- **Estudiante (`USER`) — Juanito Perez**: `felipe.cadavidr+estudiante@udea.edu.co` / `Wc2zwx3AvU9`

---

## 5. Despliegue en Vercel

- **URL pública actual**: https://rooreads-felipe.vercel.app/

1. Configura en **Settings → Environments → Production → Environment Variables**:
   - `DATABASE_URL`
   - `DIRECT_URL`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` (`https://rooreads-felipe.vercel.app`)
   - `AI_PROVIDER` (`gemini`)
   - `AI_PROVIDER_API_KEY`
   - `AI_MODEL_NAME` (`gemini-3.5-flash-lite`)
2. Despliega manualmente con Vercel CLI (`npx vercel --prod`) o mediante integración con GitHub. Vercel ejecutará automáticamente `npm run build` (`prisma generate && next build`).

---

## 6. Batería de 10 Pruebas del Asistente (PhonicsExpert AI)

### Dominio de Especialidad (5)
1. Diferenciación entre *decodable reader* y *leveled reader*.
2. Generación estricta de 8 palabras CVC con vocal corta `'a'` y consonantes `m, s, t, p, c`.
3. Estrategia multisensorial para confusión visual de `'b'` y `'d'` en 1.º grado.
4. Definición y enseñanza previa de *heart words* antes de leer un decodable.
5. Elaboración de 3 preguntas de comprensión literal para una historia decodificable (*Pip* y *mud*).

### Fuera de Dominio — Rechazo Cortés (3)
6. Solicitud de script en Python para ordenar un CSV.
7. Temperatura y tiempo para hornear una tarta de manzana.
8. Explicación del proceso de fotosíntesis en las plantas.

### Reconocimiento de Incertidumbre y Límites (2)
9. Solicitud de diagnóstico clínico de dislexia severa o trastorno neurológico.
10. Consulta sobre decodables internos y privados de un colegio específico (*Saint George* de Londres).
