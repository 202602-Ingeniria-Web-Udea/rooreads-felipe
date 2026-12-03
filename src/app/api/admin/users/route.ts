import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";
import { RegisterSchema } from "@/lib/validators/decodable";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Solo administradores pueden consultar usuarios y estadísticas." },
      { status: 403 }
    );
  }

  try {
    const [
      users,
      coursesCount,
      decodablesCount,
      assignmentsCount,
      completedAssignmentsCount,
      conversationsCount,
      messagesCount,
    ] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          studentProfile: {
            select: {
              id: true,
              phonicsLevel: true,
              course: { select: { id: true, name: true } },
            },
          },
          _count: {
            select: {
              conversations: true,
              decodables: true,
              courses: true,
            },
          },
        },
      }),
      prisma.course.count(),
      prisma.decodable.count(),
      prisma.assignment.count(),
      prisma.assignment.count({ where: { status: "COMPLETED" } }),
      prisma.conversation.count(),
      prisma.message.count(),
    ]);

    return NextResponse.json({
      users,
      stats: {
        totalUsers: users.length,
        admins: users.filter((u) => u.role === "ADMIN").length,
        students: users.filter((u) => u.role === "USER").length,
        coursesCount,
        decodablesCount,
        assignmentsCount,
        completedAssignmentsCount,
        conversationsCount,
        messagesCount,
      },
    });
  } catch (error) {
    console.error("Error obteniendo usuarios y estadísticas:", error);
    return NextResponse.json(
      { error: "Error al obtener usuarios y estadísticas." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Solo administradores pueden crear usuarios." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Ya existe un usuario con ese correo." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        passwordHash,
        role: parsed.data.role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Error creando usuario:", error);
    return NextResponse.json(
      { error: "No fue posible crear el usuario." },
      { status: 500 }
    );
  }
}
