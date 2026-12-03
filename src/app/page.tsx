import Link from "next/link";
import {
  BookOpen,
  GraduationCap,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Users,
  Printer,
  CheckCircle2,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { BrandLogo } from "@/components/brand-logo";
import { LandingStoryPreview } from "@/components/landing-story-preview";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default async function HomePage() {
  const session = await getCurrentSession();
  const dashboardHref =
    session?.user?.role === "ADMIN" ? "/teacher/dashboard" : "/student/library";

  return (
    <div className="min-h-screen bg-background">
      {/* Navegación principal */}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/">
            <BrandLogo subtitle="Decodable Readers AI" />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            {session?.user ? (
              <Button asChild>
                <Link href={dashboardHref}>Ir a mi panel</Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link href="/login">Iniciar sesión</Link>
                </Button>
                <Button asChild>
                  <Link href="/register">Crear cuenta</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero con lector decodificable interactivo */}
        <section className="container py-14 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Basado en Synthetic Phonics y Science of Reading
              </Badge>

              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
                Lecturas decodificables exactas para cada nivel fonético.
              </h1>

              <p className="max-w-prose text-base leading-relaxed text-muted-foreground sm:text-lg">
                RooReads combina un generador de libros decodificables acotados
                con inteligencia artificial, gestión escolar por roles y
                PhonicsExpert AI, un asesor pedagógico dedicado a la enseñanza
                inicial de la lectura en inglés.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {session?.user ? (
                  <Button size="lg" asChild>
                    <Link href={dashboardHref}>Abrir plataforma</Link>
                  </Button>
                ) : (
                  <>
                    <Button size="lg" asChild>
                      <Link href="/login">Ingresar a la plataforma</Link>
                    </Button>
                    <Button size="lg" variant="outline" asChild>
                      <Link href="/register">Registrar cuenta nueva</Link>
                    </Button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Control de roles ADMIN y USER
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Tipografía Lexend para primeros lectores
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <LandingStoryPreview />
            </div>
          </div>
        </section>

        <Separator />

        {/* Capacidades por rol */}
        <section className="container py-16">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Dos espacios diseñados para el aula real
            </h2>
            <p className="text-muted-foreground">
              Permisos verificados en el servidor para separar la gestión
              docente del entorno de lectura infantil.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <Badge variant="default">Rol ADMIN · Maestro</Badge>
                </div>
                <CardTitle className="pt-3 text-xl">
                  Panel docente y PhonicsExpert AI
                </CardTitle>
                <CardDescription>
                  Administra cursos, niveles fonéticos, generación de historias y
                  consultas pedagógicas especializadas.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Generación de decodables en JSON validado con Zod según el
                    patrón fonético y heart words autorizadas.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Chat experto en fonética sintética con historial persistente,
                    límites estrictos de dominio y manejo de incertidumbre clínica.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Gestión de usuarios, roles, estadísticas globales y
                    configuración del System Prompt del asistente.
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <Badge variant="success">Rol USER · Estudiante</Badge>
                </div>
                <CardTitle className="pt-3 text-xl">
                  Biblioteca y visor de lectura enfocado
                </CardTitle>
                <CardDescription>
                  Entorno limpio y sin distracciones con acceso exclusivo a los
                  libros asignados por su docente.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-2.5">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Paginación clara, ajuste de tamaño tipográfico en fuente
                    Lexend y resaltado opcional de heart words.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Printer className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Exportación inmediata a formato imprimible/PDF para práctica
                    en casa o aula física.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    Seguimiento de progreso de lectura (asignado, en progreso y
                    completado) con preguntas de comprensión literal.
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card py-8">
        <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <BrandLogo />
          <p>
            Proyecto Integrador — Ingeniería Web · Next.js, Shadcn UI, Prisma y
            Supabase
          </p>
        </div>
      </footer>
    </div>
  );
}
