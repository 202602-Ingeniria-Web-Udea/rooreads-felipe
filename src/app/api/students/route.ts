import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";
import { CreateStudentSchema } from "@/lib/validators/decodable";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Acceso restringido a docentes." }, { status: 403 });
  }

  try {
    const students = await prisma.studentProfile.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, name: true, gradeLevel: true } },
        assignments: {
          orderBy: { assignedAt: "desc" },
          include: {
            decodable: {
              select: { id: true, title: true, targetPhonics: true },
            },
          },
        },
      },
    });

    return NextResponse.json({ students });
  } catch (error) {
    console.error("Error listando estudiantes:", error);
    return NextResponse.json(
      { error: "Error al obtener estudiantes." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Acceso restringido a docentes." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = CreateStudentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const course = await prisma.course.findUnique({
      where: { id: parsed.data.courseId },
    });

    if (!course) {
      return NextResponse.json({ error: "Curso no encontrado." }, { status: 404 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      include: { studentProfile: true },
    });

    if (existingUser?.studentProfile) {
      return NextResponse.json(
        { error: "Este correo ya tiene un perfil de estudiante activo." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const student = await prisma.$transaction(async (tx) => {
      const user =
        existingUser ??
        (await tx.user.create({
          data: {
            name: parsed.data.name.trim(),
            email,
            passwordHash,
            role: "USER",
          },
        }));

      return tx.studentProfile.create({
        data: {
          userId: user.id,
          courseId: course.id,
          phonicsLevel: parsed.data.phonicsLevel.trim(),
          notes: parsed.data.notes?.trim() || null,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          course: { select: { id: true, name: true, gradeLevel: true } },
        },
      });
    });

    return NextResponse.json({ student }, { status: 201 });
  } catch (error) {
    console.error("Error creando estudiante:", error);
    return NextResponse.json(
      { error: "No fue posible registrar al estudiante." },
      { status: 500 }
    );
  }
}
