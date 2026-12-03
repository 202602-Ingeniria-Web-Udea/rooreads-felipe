"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Loader2, Sparkles, BookOpenCheck, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

export interface TargetStudentInfo {
  id: string;
  name: string;
  phonicsLevel: string;
  courseName: string;
}

interface GenerateDecodableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: TargetStudentInfo | null;
  onCreated: () => void;
}

const PHONICS_PRESETS = [
  {
    label: "CVC Short A",
    patterns: "CVC, Short A, m, s, t, p, c, n, r",
    sightWords: "the, is, a, on",
  },
  {
    label: "CVC Short I & O",
    patterns: "CVC, Short I, Short O, p, b, d, g, t, n",
    sightWords: "the, is, in, a, has",
  },
  {
    label: "Digraphs (sh, ch, th)",
    patterns: "CVC, sh, ch, th",
    sightWords: "the, is, was, to, and",
  },
  {
    label: "Magic E (CVCe Long A)",
    patterns: "CVC, CVCe a_e",
    sightWords: "the, said, have, was, to",
  },
];

export function GenerateDecodableDialog({
  open,
  onOpenChange,
  student,
  onCreated,
}: GenerateDecodableDialogProps) {
  const [targetPhonics, setTargetPhonics] = useState("");
  const [allowedPatterns, setAllowedPatterns] = useState("");
  const [sightWords, setSightWords] = useState("the, is, a, on");
  const [theme, setTheme] = useState("animales amigables y aventuras cotidianas");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdBook, setCreatedBook] = useState<{
    id: string;
    title: string;
    provider: string;
  } | null>(null);

  useEffect(() => {
    if (student && open) {
      setTargetPhonics(student.phonicsLevel);
      setAllowedPatterns(student.phonicsLevel);
      setError(null);
      setCreatedBook(null);
    }
  }, [student, open]);

  const applyPreset = (preset: (typeof PHONICS_PRESETS)[number]) => {
    setTargetPhonics(preset.label);
    setAllowedPatterns(preset.patterns);
    setSightWords(preset.sightWords);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/decodables/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: student.id,
          targetPhonics: targetPhonics.trim(),
          allowedPatterns: allowedPatterns
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          allowedSightWords: sightWords
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          theme: theme.trim(),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        decodable?: { id: string; title: string };
        meta?: { provider: string; model: string };
      };

      if (!res.ok || !data.decodable) {
        setError(data.error || "No fue posible generar el libro decodificable.");
        setLoading(false);
        return;
      }

      setCreatedBook({
        id: data.decodable.id,
        title: data.decodable.title,
        provider: data.meta?.provider || "ai",
      });
      toast.success(`"${data.decodable.title}" generado y asignado a ${student.name}.`);
      onCreated();
    } catch {
      setError("Error de conexión al generar el libro.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Asignar nuevo decodable con IA
          </DialogTitle>
          <DialogDescription>
            {student
              ? `Genera una historia 100% decodificable para ${student.name} (${student.courseName}) y asígnala automáticamente a su biblioteca.`
              : "Define las restricciones fonéticas para la historia."}
          </DialogDescription>
        </DialogHeader>

        {createdBook ? (
          <div className="space-y-4 py-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Libro generado y asignado: {createdBook.title}
                  </p>
                  <p className="text-sm text-emerald-800">
                    Validado con esquema Zod y guardado en base de datos (motor:{" "}
                    <span className="font-mono">{createdBook.provider}</span>).
                  </p>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cerrar
              </Button>
              <Button asChild>
                <Link href={`/teacher/decodables/${createdBook.id}`}>
                  <BookOpenCheck className="h-4 w-4" />
                  Abrir en visor de lectura
                </Link>
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleGenerate} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">
                Plantillas rápidas de nivel fonético
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {PHONICS_PRESETS.map((preset) => (
                  <Badge
                    key={preset.label}
                    variant={
                      targetPhonics === preset.label ? "default" : "secondary"
                    }
                    className="cursor-pointer"
                    onClick={() => applyPreset(preset)}
                  >
                    {preset.label}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetPhonics">Patrón fonético objetivo</Label>
              <Input
                id="targetPhonics"
                value={targetPhonics}
                onChange={(e) => setTargetPhonics(e.target.value)}
                placeholder="Ej. CVC Short A"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="allowedPatterns">
                Consonantes / patrones permitidos (separados por coma)
              </Label>
              <Input
                id="allowedPatterns"
                value={allowedPatterns}
                onChange={(e) => setAllowedPatterns(e.target.value)}
                placeholder="Ej. CVC, Short A, m, s, t, p, c"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sightWords">
                Heart words / sight words autorizadas (separadas por coma)
              </Label>
              <Input
                id="sightWords"
                value={sightWords}
                onChange={(e) => setSightWords(e.target.value)}
                placeholder="the, is, a, on"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="theme">Temática de interés del estudiante</Label>
              <Input
                id="theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="Ej. Un gato curioso en una granja"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generando historia...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generar y asignar
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
