"use client";

import { useEffect, useState } from "react";
import { Loader2, RotateCcw, Save, Cpu } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DEFAULT_DECODABLE_SYSTEM_PROMPT,
  DEFAULT_PHONICS_EXPERT_SYSTEM_PROMPT,
} from "@/lib/prompts";

interface ConfigData {
  assistantName: string;
  chatSystemPrompt: string;
  decodableSystemPrompt: string;
  temperature: number;
  maxHistoryMessages: number;
}

interface ProviderStatus {
  configuredProvider: string;
  effectiveProvider: string;
  model: string;
  hasApiKey: boolean;
  isSimulated: boolean;
}

export default function TeacherSettingsPage() {
  const [config, setConfig] = useState<ConfigData | null>(null);
  const [provider, setProvider] = useState<ProviderStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/config")
      .then((res) => res.json())
      .then((data: { config: ConfigData; providerStatus: ProviderStatus }) => {
        setConfig(data.config);
        setProvider(data.providerStatus);
      })
      .catch(() => toast.error("No se pudo cargar la configuración del asistente."))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "No fue posible guardar.");
        return;
      }
      toast.success("Configuración del asistente guardada.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setConfig({
      assistantName: "PhonicsExpert AI",
      chatSystemPrompt: DEFAULT_PHONICS_EXPERT_SYSTEM_PROMPT,
      decodableSystemPrompt: DEFAULT_DECODABLE_SYSTEM_PROMPT,
      temperature: 0.4,
      maxHistoryMessages: 10,
    });
    toast.info("Valores por defecto cargados. Haz clic en Guardar cambios.");
  };

  if (loading || !config) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Configuración del asistente IA
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ajusta el comportamiento, System Prompts, temperatura y ventana de
          contexto conversacional ejecutados en el servidor.
        </p>
      </div>

      {/* Estado del motor de IA */}
      {provider && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">
                Proveedor de inferencia activo (Backend)
              </CardTitle>
            </div>
            <Badge variant={provider.isSimulated ? "heart" : "success"}>
              {provider.isSimulated
                ? "Modo demostrativo (sin API key)"
                : "Inferencia real conectada"}
            </Badge>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-lg border bg-secondary/40 p-3">
              <p className="text-xs text-muted-foreground">
                Proveedor configurado
              </p>
              <p className="mt-0.5 font-mono font-semibold uppercase">
                {provider.configuredProvider}
              </p>
            </div>
            <div className="rounded-lg border bg-secondary/40 p-3">
              <p className="text-xs text-muted-foreground">Modelo</p>
              <p className="mt-0.5 truncate font-mono font-semibold">
                {provider.model}
              </p>
            </div>
            <div className="rounded-lg border bg-secondary/40 p-3">
              <p className="text-xs text-muted-foreground">Clave de API</p>
              <p className="mt-0.5 font-medium">
                {provider.hasApiKey
                  ? "Protegida en servidor (.env)"
                  : "No configurada"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Formulario editable */}
      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Parámetros del asistente</CardTitle>
            <CardDescription>
              Estos valores se persisten en PostgreSQL y aplican de inmediato al
              chat experto y al generador de libros decodificables.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="assistantName">Nombre del asistente</Label>
                <Input
                  id="assistantName"
                  value={config.assistantName}
                  onChange={(e) =>
                    setConfig({ ...config, assistantName: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="temperature">Temperatura (0.0 – 1.0)</Label>
                <Input
                  id="temperature"
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={config.temperature}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      temperature: Number(e.target.value),
                    })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="maxHistory">Mensajes de contexto</Label>
                <Input
                  id="maxHistory"
                  type="number"
                  min="2"
                  max="30"
                  value={config.maxHistoryMessages}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      maxHistoryMessages: Number(e.target.value),
                    })
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="chatPrompt">
                System Prompt — Chat Experto (PhonicsExpert AI)
              </Label>
              <Textarea
                id="chatPrompt"
                rows={10}
                className="font-mono text-xs leading-relaxed"
                value={config.chatSystemPrompt}
                onChange={(e) =>
                  setConfig({ ...config, chatSystemPrompt: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="decodablePrompt">
                System Prompt — Generador de Decodable Readers (JSON estricto)
              </Label>
              <Textarea
                id="decodablePrompt"
                rows={10}
                className="font-mono text-xs leading-relaxed"
                value={config.decodableSystemPrompt}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    decodableSystemPrompt: e.target.value,
                  })
                }
                required
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleResetDefaults}
              >
                <RotateCcw className="h-4 w-4" />
                Restaurar prompts por defecto
              </Button>

              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Guardar cambios
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
