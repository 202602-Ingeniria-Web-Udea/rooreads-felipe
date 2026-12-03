"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Loader2,
  Sparkles,
  BookOpenCheck,
  CheckCircle2,
  ListFilter,
  PenLine,
} from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PHONICS_CATALOG,
  PHONICS_STAGE_GROUPS,
  findPhonicsPatternById,
  findPhonicsPatternByLabel,
} from "@/lib/phonics-catalog";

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

export function GenerateDecodableDialog({
  open,
  onOpenChange,
  student,
  onCreated,
}: GenerateDecodableDialogProps) {
  const [inputMode, setInputMode] = useState<"catalog" | "manual">("catalog");
  const [selectedPatternId, setSelectedPatternId] = useState<string>(
    PHONICS_CATALOG[0].id
  );
  const [targetPhonics, setTargetPhonics] = useState(PHONICS_CATALOG[0].label);
  const [allowedPatterns, setAllowedPatterns] = useState(
    PHONICS_CATALOG[0].allowedPatterns.join(", ")
  );
  const [sightWords, setSightWords] = useState(
    PHONICS_CATALOG[0].defaultSightWords.join(", ")
  );
  const [theme, setTheme] = useState("animales amigables y aventuras cotidianas");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdBook, setCreatedBook] = useState<{
    id: string;
    title: string;
    provider: string;
  } | null>(null);

  const selectedCatalogItem =
    findPhonicsPatternById(selectedPatternId) ?? PHONICS_CATALOG[0];

  useEffect(() => {
    if (student && open) {
      const matched = findPhonicsPatternByLabel(student.phonicsLevel);
      if (matched) {
        setInputMode("catalog");
        setSelectedPatternId(matched.id);
        setTargetPhonics(matched.label);
        setAllowedPatterns(matched.allowedPatterns.join(", "));
        setSightWords(matched.defaultSightWords.join(", "));
      } else {
        setInputMode("manual");
        setTargetPhonics(student.phonicsLevel);
        setAllowedPatterns(student.phonicsLevel);
        setSightWords("the, is, a, on");
      }
      setError(null);
      setCreatedBook(null);
    }
  }, [student, open]);

  const handleSelectCatalogPattern = (patternId: string) => {
    setSelectedPatternId(patternId);
    const item = findPhonicsPatternById(patternId);
    if (item) {
      setTargetPhonics(item.label);
      setAllowedPatterns(item.allowedPatterns.join(", "));
      setSightWords(item.defaultSightWords.join(", "));
    }
  };

  const handleModeChange = (next: string) => {
    const mode = next as "catalog" | "manual";
    setInputMode(mode);
    if (mode === "catalog") {
      const item =
        findPhonicsPatternById(selectedPatternId) ?? PHONICS_CATALOG[0];
      setTargetPhonics(item.label);
      setAllowedPatterns(item.allowedPatterns.join(", "));
      setSightWords(item.defaultSightWords.join(", "));
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setError(null);
    setLoading(true);

    const activeTargetPhonics =
      inputMode === "catalog"
        ? selectedCatalogItem.label
        : targetPhonics.trim();

    const activeAllowedPatterns =
      inputMode === "catalog"
        ? selectedCatalogItem.allowedPatterns
        : allowedPatterns
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

    try {
      const res = await fetch("/api/decodables/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: student.id,
          targetPhonics: activeTargetPhonics,
          allowedPatterns: activeAllowedPatterns,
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
      toast.success(
        `"${data.decodable.title}" generado y asignado a ${student.name}.`
      );
      onCreated();
    } catch {
      setError("Error de conexión al generar el libro.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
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

            <Tabs value={inputMode} onValueChange={handleModeChange}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="catalog" className="gap-1.5">
                  <ListFilter className="h-4 w-4" />
                  Escoger de la lista
                </TabsTrigger>
                <TabsTrigger value="manual" className="gap-1.5">
                  <PenLine className="h-4 w-4" />
                  Rellenar manualmente
                </TabsTrigger>
              </TabsList>

              {/* Modo 1: Catálogo determinístico Scope & Sequence */}
              <TabsContent value="catalog" className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="catalogPattern">
                    Patrón fonético (Scope &amp; Sequence)
                  </Label>
                  <Select
                    value={selectedPatternId}
                    onValueChange={handleSelectCatalogPattern}
                  >
                    <SelectTrigger id="catalogPattern">
                      <SelectValue placeholder="Selecciona un patrón fonético" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {PHONICS_STAGE_GROUPS.map((group) => (
                        <SelectGroup key={group.stage}>
                          <SelectLabel>{group.stage}</SelectLabel>
                          {group.items.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-lg border bg-secondary/40 p-3.5 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {selectedCatalogItem.stage}
                    </span>
                    <Badge variant="outline" className="text-[11px]">
                      Catálogo determinístico
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">
                    {selectedCatalogItem.description}
                  </p>
                  <div className="space-y-1">
                    <span className="font-medium text-foreground">
                      Grafemas y reglas permitidas:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {selectedCatalogItem.allowedPatterns.map((p) => (
                        <Badge
                          key={p}
                          variant="secondary"
                          className="font-mono text-[11px]"
                        >
                          {p}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="font-medium text-foreground">
                      Ejemplos decodificables:
                    </span>
                    <p className="font-reader text-muted-foreground">
                      {selectedCatalogItem.exampleWords.join(", ")}
                    </p>
                  </div>
                </div>
              </TabsContent>

              {/* Modo 2: Ingreso manual */}
              <TabsContent value="manual" className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="targetPhonics">
                    Patrón fonético objetivo
                  </Label>
                  <Input
                    id="targetPhonics"
                    value={targetPhonics}
                    onChange={(e) => setTargetPhonics(e.target.value)}
                    placeholder="Ej. CVC Short A con consonantes m, s, t, p"
                    required={inputMode === "manual"}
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
              </TabsContent>
            </Tabs>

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
