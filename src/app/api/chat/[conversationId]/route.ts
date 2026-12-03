import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ conversationId: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Acceso restringido a docentes (ADMIN)." },
      { status: 403 }
    );
  }

  try {
    const { conversationId } = await context.params;
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!conversation || conversation.userId !== admin.id) {
      return NextResponse.json(
        { error: "Conversación no encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({ conversation });
  } catch (error) {
    console.error("Error obteniendo conversación:", error);
    return NextResponse.json(
      { error: "No fue posible cargar los mensajes." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ conversationId: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Acceso restringido a docentes (ADMIN)." },
      { status: 403 }
    );
  }

  try {
    const { conversationId } = await context.params;
    const existing = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!existing || existing.userId !== admin.id) {
      return NextResponse.json(
        { error: "Conversación no encontrada." },
        { status: 404 }
      );
    }

    await prisma.conversation.delete({ where: { id: conversationId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error eliminando conversación:", error);
    return NextResponse.json(
      { error: "No fue posible eliminar la conversación." },
      { status: 500 }
    );
  }
}
