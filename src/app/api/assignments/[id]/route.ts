import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedUser } from "@/lib/auth";

const UpdateStatusSchema = z.object({
  status: z.enum(["ASSIGNED", "IN_PROGRESS", "COMPLETED"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = UpdateStatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Estado inválido." }, { status: 400 });
    }

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: { student: true },
    });

    if (!assignment) {
      return NextResponse.json(
        { error: "Asignación no encontrada." },
        { status: 404 }
      );
    }

    if (user.role !== "ADMIN" && assignment.student.userId !== user.id) {
      return NextResponse.json(
        { error: "No tienes permiso para actualizar esta lectura." },
        { status: 403 }
      );
    }

    const updated = await prisma.assignment.update({
      where: { id },
      data: {
        status: parsed.data.status,
        completedAt: parsed.data.status === "COMPLETED" ? new Date() : null,
      },
    });

    return NextResponse.json({ assignment: updated });
  } catch (error) {
    console.error("Error actualizando asignación:", error);
    return NextResponse.json(
      { error: "No fue posible actualizar el progreso de lectura." },
      { status: 500 }
    );
  }
}
