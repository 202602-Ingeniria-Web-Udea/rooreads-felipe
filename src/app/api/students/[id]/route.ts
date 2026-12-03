import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";
import { UpdateStudentSchema } from "@/lib/validators/decodable";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Acceso restringido a docentes." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = UpdateStudentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const updated = await prisma.studentProfile.update({
      where: { id },
      data: {
        ...(parsed.data.phonicsLevel
          ? { phonicsLevel: parsed.data.phonicsLevel.trim() }
          : {}),
        ...(parsed.data.courseId ? { courseId: parsed.data.courseId } : {}),
        ...(parsed.data.notes !== undefined
          ? { notes: parsed.data.notes?.trim() || null }
          : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, name: true, gradeLevel: true } },
      },
    });

    return NextResponse.json({ student: updated });
  } catch (error) {
    console.error("Error actualizando estudiante:", error);
    return NextResponse.json(
      { error: "No fue posible actualizar el perfil del estudiante." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Acceso restringido a docentes." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    await prisma.studentProfile.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error eliminando perfil de estudiante:", error);
    return NextResponse.json(
      { error: "No fue posible eliminar el estudiante." },
      { status: 500 }
    );
  }
}
