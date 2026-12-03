"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Loader2,
  MessageSquareText,
  Plus,
  Sparkles,
  UserPlus,
  Users,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  GenerateDecodableDialog,
  type TargetStudentInfo,
} from "@/components/teacher/generate-decodable-dialog";

interface AssignmentItem {
  id: string;
  status: "ASSIGNED" | "IN_PROGRESS" | "COMPLETED";
  decodable: {
    id: string;
    title: string;
    targetPhonics: string;
  };
}

interface StudentItem {
  id: string;
  phonicsLevel: string;
  notes: string | null;
  user: {
    id: string;
    name: string;
    email: string;
  };
  assignments: AssignmentItem[];
}

interface CourseItem {
  id: string;
  name: string;
  gradeLevel: string;
  students: StudentItem[];
}

export default function TeacherDashboardPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal: Nuevo curso
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [courseName, setCourseName] = useState("");
  const [gradeLevel, setGradeLevel] = useState("1st Grade");
  const [savingCourse, setSavingCourse] = useState(false);

  // Modal: Registrar estudiante
  const [studentDialogOpen, setStudentDialogOpen] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentPassword, setStudentPassword] = useState("Student123!");
  const [studentCourseId, setStudentCourseId] = useState("");
  const [studentPhonics, setStudentPhonics] = useState("CVC Short A");
  const [studentNotes, setStudentNotes] = useState("");
  const [savingStudent, setSavingStudent] = useState(false);

  // Modal: Editar nivel fonético
  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null);
  const [editPhonics, setEditPhonics] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Modal: Generar decodable con IA
  const [generateTarget, setGenerateTarget] = useState<TargetStudentInfo | null>(
    null
  );

  const loadCourses = useCallback(async () => {
    try {
      const res = await fetch("/api/courses");
      if (!res.ok) throw new Error("Error cargando cursos");
      const data = (await res.json()) as { courses: CourseItem[] };
      setCourses(data.courses);
      if (data.courses.length > 0 && !studentCourseId) {
        setStudentCourseId(data.courses[0].id);
      }
    } catch {
      toast.error("No se pudieron cargar los cursos.");
    } finally {
      setLoading(false);
    }
  }, [studentCourseId]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCourse(true);
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: courseName, gradeLevel }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "No se pudo crear el curso.");
        return;
      }
      toast.success("Curso creado correctamente.");
      setCourseName("");
      setCourseDialogOpen(false);
      await loadCourses();
    } finally {
      setSavingCourse(false);
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStudent(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: studentName,
          email: studentEmail,
          password: studentPassword,
          courseId: studentCourseId,
          phonicsLevel: studentPhonics,
          notes: studentNotes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "No se pudo registrar el estudiante.");
        return;
      }
      toast.success("Estudiante matriculado en el curso.");
      setStudentName("");
      setStudentEmail("");
      setStudentNotes("");
      setStudentDialogOpen(false);
      await loadCourses();
    } finally {
      setSavingStudent(false);
    }
  };

  const handleSaveStudentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/students/${editingStudent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phonicsLevel: editPhonics,
          notes: editNotes,
        }),
      });
      if (!res.ok) {
        toast.error("No fue posible actualizar el diagnóstico.");
        return;
      }
      toast.success("Perfil fonético actualizado.");
      setEditingStudent(null);
      await loadCourses();
    } finally {
      setSavingEdit(false);
    }
  };

  const totalStudents = courses.reduce((sum, c) => sum + c.students.length, 0);
  const allAssignments = courses.flatMap((c) =>
    c.students.flatMap((s) => s.assignments)
  );
  const completedCount = allAssignments.filter(
    (a) => a.status === "COMPLETED"
  ).length;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Panel docente y cursos
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gestiona grupos fonéticos, diagnostica niveles y asigna libros
            decodificables generados con IA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/teacher/chat">
              <MessageSquareText className="h-4 w-4" />
              Consultar PhonicsExpert AI
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => setCourseDialogOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Nuevo curso
          </Button>
          <Button
            onClick={() => setStudentDialogOpen(true)}
            disabled={courses.length === 0}
          >
            <UserPlus className="h-4 w-4" />
            Nuevo estudiante
          </Button>
        </div>
      </div>

      {/* Tarjetas de resumen */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Cursos activos
            </CardTitle>
            <GraduationCap className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{courses.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Estudiantes
            </CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStudents}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lecturas asignadas
            </CardTitle>
            <BookOpen className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{allAssignments.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lecturas completadas
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Listado de cursos y estudiantes */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : courses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <GraduationCap className="h-10 w-10 text-muted-foreground" />
            <h2 className="mt-3 text-lg font-semibold">
              Aún no tienes cursos creados
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Crea tu primer grupo fonético para registrar estudiantes y empezar
              a generar libros decodificables personalizados.
            </p>
            <Button className="mt-4" onClick={() => setCourseDialogOpen(true)}>
              <Plus className="h-4 w-4" />
              Crear primer curso
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {courses.map((course) => (
            <Card key={course.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">{course.name}</CardTitle>
                  <CardDescription>
                    Grado: {course.gradeLevel} · {course.students.length}{" "}
                    {course.students.length === 1
                      ? "estudiante"
                      : "estudiantes"}
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setStudentCourseId(course.id);
                    setStudentDialogOpen(true);
                  }}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Agregar estudiante
                </Button>
              </CardHeader>

              <CardContent>
                {course.students.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No hay estudiantes matriculados en este curso todavía.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Estudiante</TableHead>
                          <TableHead>Nivel fonético</TableHead>
                          <TableHead>Lecturas asignadas</TableHead>
                          <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {course.students.map((student) => (
                          <TableRow key={student.id}>
                            <TableCell>
                              <div className="font-medium">
                                {student.user.name}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {student.user.email}
                              </div>
                              {student.notes && (
                                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                                  {student.notes}
                                </p>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {student.phonicsLevel}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {student.assignments.length === 0 ? (
                                <span className="text-xs text-muted-foreground">
                                  Sin asignaciones
                                </span>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  {student.assignments.slice(0, 3).map((a) => (
                                    <Link
                                      key={a.id}
                                      href={`/teacher/decodables/${a.decodable.id}`}
                                    >
                                      <Badge
                                        variant={
                                          a.status === "COMPLETED"
                                            ? "success"
                                            : "outline"
                                        }
                                        className="hover:border-primary"
                                      >
                                        {a.decodable.title}
                                      </Badge>
                                    </Link>
                                  ))}
                                  {student.assignments.length > 3 && (
                                    <Badge variant="secondary">
                                      +{student.assignments.length - 3}
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditingStudent(student);
                                    setEditPhonics(student.phonicsLevel);
                                    setEditNotes(student.notes || "");
                                  }}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Editar
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    setGenerateTarget({
                                      id: student.id,
                                      name: student.user.name,
                                      phonicsLevel: student.phonicsLevel,
                                      courseName: course.name,
                                    })
                                  }
                                >
                                  <Sparkles className="h-3.5 w-3.5" />
                                  Asignar Nuevo Decodable
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal: Crear curso */}
      <Dialog open={courseDialogOpen} onOpenChange={setCourseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear nuevo curso</DialogTitle>
            <DialogDescription>
              Organiza a tus estudiantes por grado o grupo de progresión
              fonética.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateCourse} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="courseName">Nombre del curso</Label>
              <Input
                id="courseName"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Ej. 1st Grade - Phonics Group B"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gradeLevel">Grado académico</Label>
              <Input
                id="gradeLevel"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                placeholder="Ej. Kindergarten, 1st Grade"
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCourseDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={savingCourse}>
                {savingCourse && <Loader2 className="h-4 w-4 animate-spin" />}
                Guardar curso
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Registrar estudiante */}
      <Dialog open={studentDialogOpen} onOpenChange={setStudentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar estudiante</DialogTitle>
            <DialogDescription>
              Crea la cuenta de acceso del estudiante y define su diagnóstico
              fonético inicial.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateStudent} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="stName">Nombre completo</Label>
              <Input
                id="stName"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Ej. Mateo Gómez"
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="stEmail">Correo</Label>
                <Input
                  id="stEmail"
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="mateo@rooreads.edu"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stPass">Contraseña inicial</Label>
                <Input
                  id="stPass"
                  type="text"
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Curso</Label>
                <Select
                  value={studentCourseId}
                  onValueChange={setStudentCourseId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un curso" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stPhonics">Nivel fonético</Label>
                <Input
                  id="stPhonics"
                  value={studentPhonics}
                  onChange={(e) => setStudentPhonics(e.target.value)}
                  placeholder="Ej. CVC Short A"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stNotes">Observaciones pedagógicas</Label>
              <Textarea
                id="stNotes"
                value={studentNotes}
                onChange={(e) => setStudentNotes(e.target.value)}
                placeholder="Fortalezas, confusiones de grafemas o intereses lectores..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStudentDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={savingStudent}>
                {savingStudent && <Loader2 className="h-4 w-4 animate-spin" />}
                Registrar estudiante
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Editar perfil fonético */}
      <Dialog
        open={Boolean(editingStudent)}
        onOpenChange={(open) => !open && setEditingStudent(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Editar diagnóstico de {editingStudent?.user.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveStudentEdit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="editPhonics">Nivel fonético actual</Label>
              <Input
                id="editPhonics"
                value={editPhonics}
                onChange={(e) => setEditPhonics(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editNotes">Notas pedagógicas</Label>
              <Textarea
                id="editNotes"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingStudent(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
                Guardar cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Generador de Decodable con IA */}
      <GenerateDecodableDialog
        open={Boolean(generateTarget)}
        onOpenChange={(open) => !open && setGenerateTarget(null)}
        student={generateTarget}
        onCreated={loadCourses}
      />
    </div>
  );
}
