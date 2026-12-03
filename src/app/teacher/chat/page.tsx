"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  User as UserIcon,
  AlertCircle,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatRelativeDate } from "@/lib/utils";

interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
  _count: { messages: number };
}

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
}

interface ProviderStatus {
  configuredProvider: string;
  effectiveProvider: string;
  model: string;
  isSimulated: boolean;
}

const STARTER_PROMPTS = [
  "¿Cuál es la diferencia fundamental entre un libro decodificable (decodable reader) y un libro nivelado tradicional (leveled reader)?",
  "Genera una lista de 8 palabras CVC que empleen exclusivamente la vocal corta 'a' y las consonantes m, s, t, p, c.",
  "Tengo un estudiante de primer grado que confunde visualmente la 'b' y la 'd' al leer decodables. ¿Qué estrategia multisensorial me recomiendas?",
  "¿Qué son las 'heart words' o palabras de uso frecuente irregulares y cómo deben introducirse antes de leer un decodable?",
];

function FormattedMessageContent({ content }: { content: string }) {
  const lines = content.split("\n");

  const renderInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-foreground">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={idx}
            className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        return (
          <em key={idx} className="italic">
            {part.slice(1, -1)}
          </em>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

export default function TeacherExpertChatPage() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(
    null
  );
  const [input, setInput] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/chat");
      if (!res.ok) throw new Error("No se pudo cargar el historial.");
      const data = (await res.json()) as {
        conversations: ConversationSummary[];
        providerStatus: ProviderStatus;
      };
      setConversations(data.conversations || []);
      setProviderStatus(data.providerStatus || null);
    } catch {
      toast.error("Error al cargar el historial de conversaciones.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const openConversation = useCallback(async (id: string) => {
    setActiveId(id);
    setError(null);
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/chat/${id}`);
      if (!res.ok) throw new Error("No se pudieron cargar los mensajes.");
      const data = (await res.json()) as {
        conversation: { messages: ChatMessageItem[] };
      };
      setMessages(data.conversation.messages || []);
    } catch {
      toast.error("No fue posible abrir la conversación.");
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleNewConversation = () => {
    setActiveId(null);
    setMessages([]);
    setError(null);
  };

  const handleDeleteConversation = async (
    e: React.MouseEvent,
    id: string
  ) => {
    e.stopPropagation();
    const res = await fetch(`/api/chat/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("No se pudo eliminar la conversación.");
      return;
    }
    toast.success("Conversación eliminada.");
    if (activeId === id) {
      handleNewConversation();
    }
    await loadConversations();
  };

  const sendMessage = async (textToSend?: string) => {
    const messageText = (textToSend ?? input).trim();
    if (!messageText || sending) return;

    setError(null);
    setInput("");
    setSending(true);

    const optimisticUser: ChatMessageItem = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: messageText,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId ?? undefined,
          message: messageText,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        conversationId?: string;
        userMessage?: ChatMessageItem;
        message?: ChatMessageItem;
      };

      if (!res.ok || !data.message) {
        setError(data.error || "No se pudo obtener respuesta del asistente.");
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
        return;
      }

      if (data.conversationId) {
        setActiveId(data.conversationId);
      }

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        data.userMessage ?? optimisticUser,
        data.message!,
      ]);

      await loadConversations();
    } catch {
      setError("Error de red al conectar con el servidor de IA.");
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-[calc(100vh-5.5rem)] flex-col gap-4 lg:h-[calc(100vh-4rem)]">
      {/* Encabezado compacto */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            PhonicsExpert AI
          </h1>
          <p className="text-sm text-muted-foreground">
            Asesor pedagógico especializado en Synthetic Phonics, Scope &amp;
            Sequence e intervención lectora.
          </p>
        </div>

        {providerStatus && (
          <Badge
            variant={providerStatus.isSimulated ? "heart" : "success"}
            className="gap-1.5 px-3 py-1 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {providerStatus.isSimulated
              ? "Modo simulado (configura AI_PROVIDER_API_KEY)"
              : `${providerStatus.effectiveProvider.toUpperCase()} · ${providerStatus.model}`}
          </Badge>
        )}
      </div>

      {/* Layout de dos paneles */}
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12">
        {/* Panel izquierdo: Historial de conversaciones */}
        <Card className="flex min-h-0 flex-col lg:col-span-4 xl:col-span-3">
          <div className="border-b p-3">
            <Button
              type="button"
              className="w-full"
              onClick={handleNewConversation}
            >
              <MessageSquarePlus className="h-4 w-4" />
              Nueva consulta
            </Button>
          </div>

          <ScrollArea className="flex-1 p-2">
            {loadingList ? (
              <div className="space-y-2 p-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Aún no tienes conversaciones guardadas. Inicia tu primera
                consulta pedagógica.
              </div>
            ) : (
              <div className="space-y-1">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openConversation(conv.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") openConversation(conv.id);
                    }}
                    className={cn(
                      "group flex cursor-pointer items-start justify-between gap-2 rounded-lg p-2.5 text-left transition-colors",
                      activeId === conv.id
                        ? "bg-accent text-accent-foreground"
                        : "hover:bg-secondary"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />
                        <p className="truncate text-sm font-medium">
                          {conv.title}
                        </p>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {conv._count.messages} mensajes ·{" "}
                        {formatRelativeDate(conv.updatedAt)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                      onClick={(e) => handleDeleteConversation(e, conv.id)}
                      aria-label="Eliminar conversación"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </Card>

        {/* Panel derecho: Hilo de conversación */}
        <Card className="flex min-h-0 flex-col lg:col-span-8 xl:col-span-9">
          <ScrollArea className="flex-1 p-4 sm:p-6">
            {loadingMessages ? (
              <div className="space-y-4">
                <Skeleton className="h-16 w-2/3" />
                <Skeleton className="ml-auto h-12 w-1/2" />
                <Skeleton className="h-24 w-3/4" />
              </div>
            ) : messages.length === 0 ? (
              <div className="mx-auto flex max-w-2xl flex-col items-center py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <Bot className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-xl font-semibold">
                  ¿En qué aspecto fonético te ayudo hoy?
                </h2>
                <p className="mt-1.5 max-w-lg text-sm text-muted-foreground">
                  Pregunta sobre correspondencias grafema-fonema (GPC), listas
                  CVC, enseñanza de heart words, intervención lectora o
                  comprensión literal.
                </p>

                <div className="mt-6 grid w-full gap-2.5 text-left sm:grid-cols-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="rounded-lg border bg-background p-3.5 text-xs leading-relaxed text-foreground transition-colors hover:border-primary hover:bg-accent/40"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl space-y-5">
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex items-start gap-3",
                        isUser && "flex-row-reverse"
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          isUser
                            ? "bg-primary text-primary-foreground"
                            : "bg-accent text-accent-foreground"
                        )}
                      >
                        {isUser ? (
                          <UserIcon className="h-4 w-4" />
                        ) : (
                          <Bot className="h-4 w-4" />
                        )}
                      </div>

                      <div
                        className={cn(
                          "max-w-[85%] rounded-xl px-4 py-3",
                          isUser
                            ? "bg-primary text-primary-foreground"
                            : "border bg-secondary/40 text-foreground"
                        )}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap text-sm leading-relaxed">
                            {msg.content}
                          </p>
                        ) : (
                          <FormattedMessageContent content={msg.content} />
                        )}
                      </div>
                    </div>
                  );
                })}

                {sending && (
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      PhonicsExpert AI está analizando tu consulta...
                    </div>
                  </div>
                )}

                <div ref={endRef} />
              </div>
            )}
          </ScrollArea>

          {/* Error + Composer */}
          <div className="border-t p-3 sm:p-4">
            {error && (
              <Alert variant="destructive" className="mb-3">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="mx-auto flex max-w-3xl items-end gap-2"
            >
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Escribe tu consulta sobre fonética sintética, decodables o intervención en lectura... (Enter para enviar)"
                className="min-h-[48px] max-h-36 resize-none"
                disabled={sending}
              />
              <Button
                type="submit"
                size="icon"
                className="h-12 w-12 shrink-0"
                disabled={sending || !input.trim()}
                aria-label="Enviar mensaje"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
