import Link from "next/link";
import { BookOpen, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedUser } from "@/lib/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export default async function StudentLibraryPage() {
  const user = await requireAuthenticatedUser();
  if (!user) return null;

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    include: {
      course: { select: { name: true, gradeLevel: true } },
      assignments: {
        orderBy: { assignedAt: "desc" },
        include: {
          decodable: true,
        },
      },
    },
  });

  const assignments = profile?.assignments ?? [];
  const completedCount = assignments.filter(
    (a) => a.status === "COMPLETED"
  ).length;
  const completionPct =
    assignments.length > 0
      ? Math.round((completedCount / assignments.length) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Encabezado del estudiante */}
      <Card className="border-2 bg-card">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {profile?.course && (
                <Badge variant="secondary">{profile.course.name}</Badge>
              )}
              {profile?.phonicsLevel && (
                <Badge variant="default">
                  Nivel: {profile.phonicsLevel}
                </Badge>
              )}
            </div>
            <h1 className="font-reader text-2xl font-bold tracking-tight sm:text-3xl">
              Hola, {user.name?.split(" ")[0] || "Lector"}
            </h1>
            <p className="text-sm text-muted-foreground">
              Elige uno de tus libros asignados para leer paso a paso o
              imprimirlo para practicar.
            </p>
          </div>

          <div className="w-full space-y-2 sm:w-64">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-muted-foreground">Tu progreso lector</span>
              <span>
                {completedCount} de {assignments.length} libros
              </span>
            </div>
            <Progress value={completionPct} className="h-2.5" />
          </div>
        </CardContent>
      </Card>

      {/* Biblioteca de libros asignados */}
      {assignments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <BookOpen className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-reader text-xl font-semibold">
              Tu estantería está lista
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              Todavía no tienes libros decodificables asignados. Cuando tu
              profesor te asigne una lectura, aparecerá aquí automáticamente.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {assignments.map((assignment) => {
            const book = assignment.decodable;
            const pageCount = Array.isArray(book.pages) ? book.pages.length : 0;

            return (
              <Card
                key={assignment.id}
                className="flex flex-col justify-between transition-colors hover:border-primary/60"
              >
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default">{book.targetPhonics}</Badge>
                    {assignment.status === "COMPLETED" ? (
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Completado
                      </Badge>
                    ) : assignment.status === "IN_PROGRESS" ? (
                      <Badge variant="secondary" className="gap-1">
                        <Clock className="h-3 w-3" />
                        En progreso
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1">
                        <Sparkles className="h-3 w-3" />
                        Nuevo
                      </Badge>
                    )}
                  </div>

                  <div>
                    <CardTitle className="font-reader text-2xl leading-snug">
                      {book.title}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {pageCount} páginas para leer
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent>
                  {book.sightWords.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground">
                        Heart words del cuento:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {book.sightWords.map((w) => (
                          <Badge
                            key={w}
                            variant="heart"
                            className="font-reader text-xs"
                          >
                            {w}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="border-t pt-4">
                  <Button className="w-full" size="lg" asChild>
                    <Link href={`/student/reader/${book.id}`}>
                      <BookOpen className="h-4 w-4" />
                      {assignment.status === "COMPLETED"
                        ? "Volver a leer"
                        : "Abrir libro"}
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
