import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminUser, requireAuthenticatedUser } from "@/lib/auth";

const AssignExistingSchema = z.object({
  studentId: z.string().uuid(),
  decodableId: z.string().uuid(),
});

export async function GET() {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  try {
    if (user.role === "ADMIN") {
      const decodables = await prisma.decodable.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          createdBy: { select: { id: true, name: true } },
          assignments: {
            include: {
              student: {
                include: {
                  user: { select: { id: true, name: true, email: true } },
                  course: { select: { id: true, name: true } },
                },
              },
            },
          },
        },
      });
      return NextResponse.json({ decodables });
    }

    // Rol USER: solo devuelve sus libros asignados
    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      include: {
        course: { select: { id: true, name: true, gradeLevel: true } },
        assignments: {
          orderBy: { assignedAt: "desc" },
          include: {
            decodable: true,
          },
        },
      },
    });

    if (!studentProfile) {
      return NextResponse.json({ assignments: [], studentProfile: null });
    }

    return NextResponse.json({
      studentProfile: {
        id: studentProfile.id,
        phonicsLevel: studentProfile.phonicsLevel,
        course: studentProfile.course,
      },
      assignments: studentProfile.assignments,
    });
  } catch (error) {
    console.error("Error obteniendo decodables:", error);
    return NextResponse.json(
      { error: "Error al cargar la biblioteca." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Solo los docentes pueden asignar libros." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = AssignExistingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Selecciona un estudiante y un libro válidos." },
        { status: 400 }
      );
    }

    const assignment = await prisma.assignment.upsert({
      where: {
        studentId_decodableId: {
          studentId: parsed.data.studentId,
          decodableId: parsed.data.decodableId,
        },
      },
      update: {},
      create: {
        studentId: parsed.data.studentId,
        decodableId: parsed.data.decodableId,
        status: "ASSIGNED",
      },
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    console.error("Error asignando decodable:", error);
    return NextResponse.json(
      { error: "No fue posible asignar el libro." },
      { status: 500 }
    );
  }
}
