import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";
import { CreateCourseSchema } from "@/lib/validators/decodable";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Acceso restringido a docentes." }, { status: 403 });
  }

  try {
    const courses = await prisma.course.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        teacher: { select: { id: true, name: true, email: true } },
        students: {
          orderBy: { createdAt: "asc" },
          include: {
            user: { select: { id: true, name: true, email: true } },
            assignments: {
              orderBy: { assignedAt: "desc" },
              include: {
                decodable: {
                  select: {
                    id: true,
                    title: true,
                    targetPhonics: true,
                    createdAt: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ courses });
  } catch (error) {
    console.error("Error listando cursos:", error);
    return NextResponse.json(
      { error: "Error al cargar los cursos." },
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
    const parsed = CreateCourseSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const course = await prisma.course.create({
      data: {
        name: parsed.data.name.trim(),
        gradeLevel: parsed.data.gradeLevel.trim(),
        teacherId: admin.id,
      },
      include: {
        students: true,
      },
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (error) {
    console.error("Error creando curso:", error);
    return NextResponse.json(
      { error: "No fue posible crear el curso." },
      { status: 500 }
    );
  }
}
