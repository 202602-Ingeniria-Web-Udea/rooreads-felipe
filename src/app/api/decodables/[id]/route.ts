import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser, requireAuthenticatedUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const decodable = await prisma.decodable.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    });

    if (!decodable) {
      return NextResponse.json({ error: "Libro no encontrado." }, { status: 404 });
    }

    if (user.role === "ADMIN") {
      return NextResponse.json({ decodable, assignment: null });
    }

    // Rol USER: verificar que esté asignado al estudiante
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
    }

    const assignment = await prisma.assignment.findUnique({
      where: {
        studentId_decodableId: {
          studentId: profile.id,
          decodableId: decodable.id,
        },
      },
    });

    if (!assignment) {
      return NextResponse.json(
        { error: "Este libro no está asignado a tu perfil." },
        { status: 403 }
      );
    }

    return NextResponse.json({ decodable, assignment });
  } catch (error) {
    console.error("Error obteniendo libro:", error);
    return NextResponse.json(
      { error: "Error al cargar el libro." },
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
    return NextResponse.json(
      { error: "Solo los docentes pueden eliminar libros." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    await prisma.decodable.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error eliminando decodable:", error);
    return NextResponse.json(
      { error: "No fue posible eliminar el libro." },
      { status: 500 }
    );
  }
}
