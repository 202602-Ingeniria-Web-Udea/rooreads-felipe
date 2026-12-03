import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";

const UpdateUserRoleSchema = z.object({
  role: z.enum(["ADMIN", "USER"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = UpdateUserRoleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Rol inválido." }, { status: 400 });
    }

    if (id === admin.id && parsed.data.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No puedes revocar tu propio rol de administrador." },
        { status: 400 }
      );
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role: parsed.data.role },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Error actualizando rol de usuario:", error);
    return NextResponse.json(
      { error: "No fue posible actualizar el rol." },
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
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    if (id === admin.id) {
      return NextResponse.json(
        { error: "No puedes eliminar tu propia cuenta activa." },
        { status: 400 }
      );
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error eliminando usuario:", error);
    return NextResponse.json(
      { error: "No fue posible eliminar el usuario." },
      { status: 500 }
    );
  }
}
