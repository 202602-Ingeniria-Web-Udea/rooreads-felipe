"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Search,
  Trash2,
  UserPlus,
  Loader2,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { formatRelativeDate } from "@/lib/utils";

interface DecodableRecord {
  id: string;
  title: string;
  targetPhonics: string;
  sightWords: string[];
  pages: Array<{ pageNumber: number; text: string }>;
  createdAt: string;
  createdBy: { name: string };
  assignments: Array<{
    id: string;
    status: string;
    student: {
      id: string;
      user: { name: string };
      course: { name: string };
    };
  }>;
}

interface StudentOption {
  id: string;
  phonicsLevel: string;
  user: { name: string };
  course: { name: string };
}

export default function TeacherDecodablesPage() {
  const [decodables, setDecodables] = useState<DecodableRecord[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const [assignBook, setAssignBook] = useState<DecodableRecord | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [assigning, setAssigning] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [decRes, stRes] = await Promise.all([
        fetch("/api/decodables"),
        fetch("/api/students"),
      ]);
      if (decRes.ok) {
        const d = (await decRes.json()) as { decodables: DecodableRecord[] };
        setDecodables(d.decodables || []);
      }
      if (stRes.ok) {
        const s = (await stRes.json()) as { students: StudentOption[] };
        setStudents(s.students || []);
      }
    } catch {
      toast.error("No se pudo cargar la biblioteca.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return decodables;
    return decodables.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.targetPhonics.toLowerCase().includes(q) ||
        d.sightWords.some((w) => w.toLowerCase().includes(q))
    );
  }, [decodables, query]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignBook || !selectedStudentId) return;
    setAssigning(true);
    try {
      const res = await fetch("/api/decodables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decodableId: assignBook.id,
          studentId: selectedStudentId,
        }),
      });
      if (!res.ok) {
        toast.error("No se pudo asignar el libro.");
        return;
      }
      toast.success(`"${assignBook.title}" asignado correctamente.`);
      setAssignBook(null);
      setSelectedStudentId("");
      await loadData();
    } finally {
      setAssigning(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`¿Eliminar el libro decodificable "${title}"?`)) return;
    const res = await fetch(`/api/decodables/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("No se pudo eliminar el libro.");
      return;
    }
    toast.success("Libro eliminado del catálogo.");
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Biblioteca institucional de decodables
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Revisa, imprime o asigna cualquier historia generada a otros
            estudiantes del colegio.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por título o patrón..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground" />
            <h2 className="mt-3 text-lg font-semibold">
              No se encontraron libros decodificables
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Genera un decodable desde el Panel de Cursos seleccionando a un
              estudiante.
            </p>
            <Button className="mt-4" asChild>
              <Link href="/teacher/dashboard">Ir a Panel y Cursos</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((book) => (
            <Card key={book.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="default">{book.targetPhonics}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatRelativeDate(book.createdAt)}
                  </span>
                </div>
                <CardTitle className="pt-2 font-reader text-xl">
                  {book.title}
                </CardTitle>
                <CardDescription>
                  {Array.isArray(book.pages) ? book.pages.length : 0} páginas ·
                  Asignado a {book.assignments.length}{" "}
                  {book.assignments.length === 1 ? "estudiante" : "estudiantes"}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3">
                {book.sightWords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {book.sightWords.map((w) => (
                      <Badge key={w} variant="heart" className="font-reader text-xs">
                        {w}
                      </Badge>
                    ))}
                  </div>
                )}

                {book.assignments.length > 0 && (
                  <div className="text-xs text-muted-foreground">
                    Lectores:{" "}
                    {book.assignments
                      .map((a) => a.student.user.name)
                      .join(", ")}
                  </div>
                )}
              </CardContent>

              <CardFooter className="flex flex-wrap justify-between gap-2 border-t pt-4">
                <Button size="sm" asChild>
                  <Link href={`/teacher/decodables/${book.id}`}>
                    <Printer className="h-3.5 w-3.5" />
                    Leer / Imprimir
                  </Link>
                </Button>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setAssignBook(book)}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Asignar
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(book.id, book.title)}
                    aria-label="Eliminar libro"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Modal para asignar libro existente */}
      <Dialog
        open={Boolean(assignBook)}
        onOpenChange={(open) => !open && setAssignBook(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar &ldquo;{assignBook?.title}&rdquo;</DialogTitle>
            <DialogDescription>
              Selecciona el estudiante que recibirá este libro en su biblioteca.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssign} className="space-y-4">
            <div className="space-y-2">
              <Label>Estudiante</Label>
              <Select
                value={selectedStudentId}
                onValueChange={setSelectedStudentId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un estudiante" />
                </SelectTrigger>
                <SelectContent>
                  {students.map((st) => (
                    <SelectItem key={st.id} value={st.id}>
                      {st.user.name} — {st.phonicsLevel} ({st.course.name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssignBook(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={!selectedStudentId || assigning}>
                {assigning && <Loader2 className="h-4 w-4 animate-spin" />}
                Asignar libro
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
