import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";
import { ChatMessageRequestSchema } from "@/lib/validators/decodable";
import { chatWithAI, getAIProviderStatus, type ChatTurn } from "@/lib/ai-provider";
import { DEFAULT_PHONICS_EXPERT_SYSTEM_PROMPT } from "@/lib/prompts";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "El Chat Experto en Fonética está reservado para docentes (ADMIN)." },
      { status: 403 }
    );
  }

  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId: admin.id },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { messages: true } },
      },
    });

    return NextResponse.json({
      conversations,
      providerStatus: getAIProviderStatus(),
    });
  } catch (error) {
    console.error("Error listando conversaciones:", error);
    return NextResponse.json(
      { error: "No fue posible cargar el historial de conversaciones." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "El Chat Experto en Fonética está reservado para docentes (ADMIN)." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = ChatMessageRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Mensaje inválido." },
        { status: 400 }
      );
    }

    const { conversationId, message } = parsed.data;
    const trimmedMessage = message.trim();

    let convId = conversationId;
    if (convId) {
      const existing = await prisma.conversation.findUnique({
        where: { id: convId },
      });
      if (!existing || existing.userId !== admin.id) {
        return NextResponse.json(
          { error: "Conversación no encontrada o sin permisos." },
          { status: 404 }
        );
      }
    } else {
      const title =
        trimmedMessage.length > 48
          ? `${trimmedMessage.slice(0, 48)}...`
          : trimmedMessage;
      const newConv = await prisma.conversation.create({
        data: {
          title,
          userId: admin.id,
        },
      });
      convId = newConv.id;
    }

    const userMessage = await prisma.message.create({
      data: {
        conversationId: convId,
        role: "user",
        content: trimmedMessage,
      },
    });

    const config = await prisma.assistantConfig.findUnique({
      where: { id: "default" },
    });

    const historyLimit = config?.maxHistoryMessages ?? 10;
    const recentMessages = await prisma.message.findMany({
      where: { conversationId: convId },
      orderBy: { createdAt: "desc" },
      take: historyLimit,
    });
    const orderedHistory: ChatTurn[] = recentMessages.reverse().map((m) => ({
      role: m.role as ChatTurn["role"],
      content: m.content,
    }));

    const aiResponse = await chatWithAI({
      systemPrompt:
        config?.chatSystemPrompt || DEFAULT_PHONICS_EXPERT_SYSTEM_PROMPT,
      messages: orderedHistory,
      temperature: config?.temperature ?? 0.4,
    });

    const assistantMessage = await prisma.message.create({
      data: {
        conversationId: convId,
        role: "assistant",
        content: aiResponse.content,
      },
    });

    await prisma.conversation.update({
      where: { id: convId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json(
      {
        conversationId: convId,
        userMessage,
        message: assistantMessage,
        meta: {
          provider: aiResponse.provider,
          model: aiResponse.model,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error en /api/chat:", error);
    const msg =
      error instanceof Error ? error.message : "Error interno al consultar la IA.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
