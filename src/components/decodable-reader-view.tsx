"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Printer,
  Heart,
  CheckCircle2,
  Eye,
  BookOpen,
  Type,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type {
  ComprehensionQuestion,
  DecodablePage,
} from "@/lib/validators/decodable";

export interface ReaderDecodableData {
  id: string;
  title: string;
  targetPhonics: string;
  allowedPatterns: string[];
  sightWords: string[];
  pages: DecodablePage[];
  comprehensionQ: ComprehensionQuestion[];
  createdBy?: { name: string };
}

export interface ReaderAssignmentData {
  id: string;
  status: "ASSIGNED" | "IN_PROGRESS" | "COMPLETED";
}

interface DecodableReaderViewProps {
  decodable: ReaderDecodableData;
  assignment?: ReaderAssignmentData | null;
  backHref: string;
  backLabel: string;
}

const FONT_SIZES = [
  { key: "md", label: "A", className: "text-2xl sm:text-3xl leading-relaxed" },
  { key: "lg", label: "A+", className: "text-3xl sm:text-4xl leading-relaxed" },
  { key: "xl", label: "A++", className: "text-4xl sm:text-5xl leading-[1.45]" },
] as const;

function HighlightedDecodableText({
  text,
  sightWords,
  highlightEnabled,
}: {
  text: string;
  sightWords: string[];
  highlightEnabled: boolean;
}) {
  const sightSet = useMemo(
    () => new Set(sightWords.map((w) => w.toLowerCase().trim())),
    [sightWords]
  );

  if (!highlightEnabled || sightSet.size === 0) {
    return <>{text}</>;
  }

  const tokens = text.split(/(\s+)/);
  return (
    <>
      {tokens.map((token, idx) => {
        const clean = token.replace(/[^a-zA-Z']/g, "").toLowerCase();
        if (clean && sightSet.has(clean)) {
          return (
            <span
              key={idx}
              className="rounded-md bg-amber-100 px-1.5 py-0.5 text-amber-950 underline decoration-amber-400 decoration-2 underline-offset-4"
              title="Heart Word (Sight Word)"
            >
              {token}
            </span>
          );
        }
        return <span key={idx}>{token}</span>;
      })}
    </>
  );
}

export function DecodableReaderView({
  decodable,
  assignment,
  backHref,
  backLabel,
}: DecodableReaderViewProps) {
  const pages = Array.isArray(decodable.pages) ? decodable.pages : [];
  const questions = Array.isArray(decodable.comprehensionQ)
    ? decodable.comprehensionQ
    : [];

  // Paso 0..pages.length-1 = páginas del cuento; paso pages.length = preguntas de comprensión
  const totalSteps = pages.length + 1;
  const [step, setStep] = useState(0);
  const [fontSizeIdx, setFontSizeIdx] = useState(1);
  const [highlightSightWords, setHighlightSightWords] = useState(true);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});
  const [status, setStatus] = useState(assignment?.status ?? null);
  const [savingStatus, setSavingStatus] = useState(false);

  // Marcar automáticamente como IN_PROGRESS al abrir si estaba en ASSIGNED
  useEffect(() => {
    if (assignment && assignment.status === "ASSIGNED") {
      fetch(`/api/assignments/${assignment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "IN_PROGRESS" }),
      })
        .then((res) => {
          if (res.ok) setStatus("IN_PROGRESS");
        })
        .catch(() => {});
    }
  }, [assignment]);

  const handleMarkCompleted = async () => {
    if (!assignment) return;
    setSavingStatus(true);
    try {
      const res = await fetch(`/api/assignments/${assignment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COMPLETED" }),
      });
      if (!res.ok) throw new Error("No fue posible guardar el estado.");
      setStatus("COMPLETED");
      toast.success("Lectura completada. Excelente trabajo.");
    } catch {
      toast.error("No se pudo actualizar el estado de la lectura.");
    } finally {
      setSavingStatus(false);
    }
  };

  const progressPercent = Math.round(((step + 1) / totalSteps) * 100);
  const isQuestionsStep = step === pages.length;
  const currentPage = pages[step];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Barra superior interactiva (oculta al imprimir) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5">
            <Heart className="h-3.5 w-3.5 text-amber-600" />
            <Label
              htmlFor="sight-toggle"
              className="cursor-pointer text-xs font-medium"
            >
              Resaltar heart words
            </Label>
            <Switch
              id="sight-toggle"
              checked={highlightSightWords}
              onCheckedChange={setHighlightSightWords}
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
            <Type className="mx-1.5 h-3.5 w-3.5 text-muted-foreground" />
            {FONT_SIZES.map((sz, idx) => (
              <Button
                key={sz.key}
                type="button"
                variant={fontSizeIdx === idx ? "secondary" : "ghost"}
                size="sm"
                className="h-7 px-2 text-xs font-semibold"
                onClick={() => setFontSizeIdx(idx)}
              >
                {sz.label}
              </Button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Imprimir / PDF
          </Button>
        </div>
      </div>

      {/* Encabezado pedagógico del libro (pantalla) */}
      <div className="no-print space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{decodable.targetPhonics}</Badge>
              {status === "COMPLETED" && (
                <Badge variant="success">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  Completado
                </Badge>
              )}
              {status === "IN_PROGRESS" && (
                <Badge variant="secondary">En progreso</Badge>
              )}
            </div>
            <h1 className="font-reader text-3xl font-bold tracking-tight text-foreground">
              {decodable.title}
            </h1>
          </div>

          {decodable.sightWords.length > 0 && (
            <div className="flex flex-col items-start gap-1.5 sm:items-end">
              <span className="text-xs font-medium text-muted-foreground">
                Heart words de este libro
              </span>
              <div className="flex flex-wrap gap-1.5">
                {decodable.sightWords.map((word) => (
                  <Badge key={word} variant="heart" className="font-reader text-xs">
                    {word}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {isQuestionsStep
                ? "Preguntas de comprensión"
                : `Página ${step + 1} de ${pages.length}`}
            </span>
            <span>{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>

        {/* Página activa del lector */}
        <Card className="min-h-[340px] border-2 bg-card shadow-sm">
          {!isQuestionsStep && currentPage ? (
            <CardContent className="flex min-h-[340px] flex-col justify-between p-8 sm:p-12">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                  {decodable.title}
                </span>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 font-reader">
                  Página {currentPage.pageNumber}
                </span>
              </div>

              <div className="my-10 flex items-center justify-center">
                <p
                  className={`font-reader max-w-2xl text-center font-medium tracking-wide text-foreground ${FONT_SIZES[fontSizeIdx].className}`}
                >
                  <HighlightedDecodableText
                    text={currentPage.text}
                    sightWords={decodable.sightWords}
                    highlightEnabled={highlightSightWords}
                  />
                </p>
              </div>

              <div className="flex items-center justify-center gap-1.5">
                {pages.map((p, idx) => (
                  <button
                    key={p.pageNumber}
                    type="button"
                    aria-label={`Ir a la página ${p.pageNumber}`}
                    onClick={() => setStep(idx)}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === step
                        ? "w-7 bg-primary"
                        : "w-2.5 bg-border hover:bg-muted-foreground/40"
                    }`}
                  />
                ))}
                <button
                  type="button"
                  aria-label="Ir a preguntas de comprensión"
                  onClick={() => setStep(pages.length)}
                  className={`h-2.5 rounded-full transition-all ${
                    isQuestionsStep
                      ? "w-7 bg-primary"
                      : "w-2.5 bg-border hover:bg-muted-foreground/40"
                  }`}
                />
              </div>
            </CardContent>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="font-reader text-xl">
                  Preguntas de comprensión literal
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {questions.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-lg border bg-secondary/40 p-4 space-y-2.5"
                  >
                    <p className="font-reader text-base font-medium text-foreground">
                      {index + 1}. {item.question}
                    </p>
                    {revealedAnswers[index] ? (
                      <p className="font-reader rounded-md bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900 border border-emerald-200">
                        Respuesta: {item.answer}
                      </p>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setRevealedAnswers((prev) => ({
                            ...prev,
                            [index]: true,
                          }))
                        }
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ver respuesta
                      </Button>
                    )}
                  </div>
                ))}

                {assignment && (
                  <div className="pt-4">
                    <Separator className="mb-4" />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-muted-foreground">
                        {status === "COMPLETED"
                          ? "Ya completaste esta lectura decodificable."
                          : "¿Terminaste de leer y responder las preguntas?"}
                      </p>
                      <Button
                        type="button"
                        disabled={savingStatus || status === "COMPLETED"}
                        onClick={handleMarkCompleted}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {status === "COMPLETED"
                          ? "Lectura completada"
                          : savingStatus
                          ? "Guardando..."
                          : "Marcar como completado"}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </>
          )}
        </Card>

        {/* Controles de paginación */}
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
            Página anterior
          </Button>

          <Button
            type="button"
            size="lg"
            disabled={step >= totalSteps - 1}
            onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))}
          >
            {step === pages.length - 1 ? "Preguntas" : "Siguiente página"}
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Versión optimizada para impresión / PDF */}
      <div className="print-only hidden space-y-8 font-reader">
        <div className="print-page-break border-b pb-8">
          <p className="text-sm text-muted-foreground">
            RooReads — Decodable Reader ({decodable.targetPhonics})
          </p>
          <h1 className="mt-2 text-4xl font-bold">{decodable.title}</h1>
          {decodable.sightWords.length > 0 && (
            <p className="mt-4 text-base">
              <strong>Heart Words:</strong> {decodable.sightWords.join(", ")}
            </p>
          )}
        </div>

        {pages.map((p) => (
          <div
            key={p.pageNumber}
            className="print-page-break rounded-lg border p-10"
          >
            <p className="text-sm text-muted-foreground">
              Page {p.pageNumber}
            </p>
            <p className="mt-8 text-3xl leading-relaxed">{p.text}</p>
          </div>
        ))}

        {questions.length > 0 && (
          <div className="space-y-4 rounded-lg border p-8">
            <h2 className="text-2xl font-bold">Comprehension Questions</h2>
            {questions.map((q, i) => (
              <div key={i} className="space-y-1">
                <p className="text-lg font-medium">
                  {i + 1}. {q.question}
                </p>
                <p className="text-sm text-muted-foreground">
                  Answer key: {q.answer}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
