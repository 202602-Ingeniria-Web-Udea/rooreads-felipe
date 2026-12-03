"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Loader2,
  MessageSquare,
  Shield,
  Trash2,
  UserPlus,
  Users,
  CheckCircle2,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelativeDate } from "@/lib/utils";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  createdAt: string;
  studentProfile: {
    phonicsLevel: string;
    course: { name: string };
  } | null;
  _count: {
    conversations: number;
    decodables: number;
    courses: number;
  };
}

interface PlatformStats {
  totalUsers: number;
  admins: number;
  students: number;
  coursesCount: number;
  decodablesCount: number;
  assignmentsCount: number;
  completedAssignmentsCount: number;
  conversationsCount: number;
  messagesCount: number;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "USER">("USER");
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/users");
      if (!res.ok) throw new Error();
      const data = (await res.json()) as {
        users: AdminUserRow[];
        stats: PlatformStats;
      };
      setUsers(data.users);
      setStats(data.stats);
    } catch {
      toast.error("No se pudieron cargar los usuarios y estadísticas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRoleChange = async (userId: string, newRole: "ADMIN" | "USER") => {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(data.error || "No se pudo cambiar el rol.");
      return;
    }
    toast.success("Rol actualizado correctamente.");
    await loadData();
  };

  const handleDelete = async (user: AdminUserRow) => {
    if (!confirm(`¿Eliminar la cuenta de ${user.name} (${user.email})?`)) return;
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(data.error || "No se pudo eliminar el usuario.");
      return;
    }
    toast.success("Usuario eliminado.");
    await loadData();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "No se pudo crear el usuario.");
        return;
      }
      toast.success("Usuario creado.");
      setName("");
      setEmail("");
      setPassword("");
      setRole("USER");
      setCreateOpen(false);
      await loadData();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Usuarios, roles y estadísticas
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Control administrativo de cuentas (ADMIN / USER) y métricas globales
            de uso de la plataforma.
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Crear usuario
        </Button>
      </div>

      {/* Estadísticas generales */}
      {loading || !stats ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Usuarios registrados
              </CardTitle>
              <Users className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalUsers}</div>
              <p className="text-xs text-muted-foreground">
                {stats.admins} docentes · {stats.students} estudiantes
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Decodables creados
              </CardTitle>
              <BookOpen className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.decodablesCount}</div>
              <p className="text-xs text-muted-foreground">
                En {stats.coursesCount} cursos activos
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Progreso de lectura
              </CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.completedAssignmentsCount} / {stats.assignmentsCount}
              </div>
              <p className="text-xs text-muted-foreground">
                Asignaciones completadas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Uso de PhonicsExpert AI
              </CardTitle>
              <MessageSquare className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.conversationsCount}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.messagesCount} mensajes registrados
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabla de gestión de usuarios y roles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shield className="h-4 w-4 text-primary" />
            Directorio de usuarios
          </CardTitle>
          <CardDescription>
            Modifica roles de acceso o administra las cuentas registradas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Rol</TableHead>
                    <TableHead>Contexto académico</TableHead>
                    <TableHead>Registro</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {u.email}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={u.role}
                          onValueChange={(val) =>
                            handleRoleChange(u.id, val as "ADMIN" | "USER")
                          }
                        >
                          <SelectTrigger className="h-8 w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ADMIN">ADMIN (Docente)</SelectItem>
                            <SelectItem value="USER">USER (Estudiante)</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {u.role === "ADMIN" ? (
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant="secondary">
                              {u._count.courses} cursos
                            </Badge>
                            <Badge variant="outline">
                              {u._count.decodables} libros
                            </Badge>
                            <Badge variant="outline">
                              {u._count.conversations} chats
                            </Badge>
                          </div>
                        ) : u.studentProfile ? (
                          <div className="text-xs">
                            <span className="font-medium">
                              {u.studentProfile.course.name}
                            </span>{" "}
                            · {u.studentProfile.phonicsLevel}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Sin curso asignado
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatRelativeDate(u.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(u)}
                          aria-label="Eliminar usuario"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal crear usuario */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear usuario del sistema</DialogTitle>
            <DialogDescription>
              Registra una cuenta docente (ADMIN) o estudiante (USER).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="uName">Nombre completo</Label>
              <Input
                id="uName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="uEmail">Correo electrónico</Label>
              <Input
                id="uEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="uPass">Contraseña</Label>
                <Input
                  id="uPass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Rol</Label>
                <Select
                  value={role}
                  onValueChange={(v) => setRole(v as "ADMIN" | "USER")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">USER (Estudiante)</SelectItem>
                    <SelectItem value="ADMIN">ADMIN (Maestro)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={creating}>
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                Crear usuario
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
