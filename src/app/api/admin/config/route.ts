import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";
import { AssistantConfigUpdateSchema } from "@/lib/validators/decodable";
import {
  DEFAULT_DECODABLE_SYSTEM_PROMPT,
  DEFAULT_PHONICS_EXPERT_SYSTEM_PROMPT,
} from "@/lib/prompts";
import { getAIProviderStatus } from "@/lib/ai-provider";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  }

  try {
    let config = await prisma.assistantConfig.findUnique({
      where: { id: "default" },
    });

    if (!config) {
      config = await prisma.assistantConfig.create({
        data: {
          id: "default",
          assistantName: "PhonicsExpert AI",
          chatSystemPrompt: DEFAULT_PHONICS_EXPERT_SYSTEM_PROMPT,
          decodableSystemPrompt: DEFAULT_DECODABLE_SYSTEM_PROMPT,
          temperature: 0.4,
          maxHistoryMessages: 10,
        },
      });
    }

    return NextResponse.json({
      config,
      providerStatus: getAIProviderStatus(),
    });
  } catch (error) {
    console.error("Error obteniendo configuración del asistente:", error);
    return NextResponse.json(
      { error: "Error al cargar la configuración del asistente." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = AssistantConfigUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Configuración inválida." },
        { status: 400 }
      );
    }

    const config = await prisma.assistantConfig.upsert({
      where: { id: "default" },
      update: parsed.data,
      create: {
        id: "default",
        ...parsed.data,
      },
    });

    return NextResponse.json({
      config,
      providerStatus: getAIProviderStatus(),
    });
  } catch (error) {
    console.error("Error guardando configuración del asistente:", error);
    return NextResponse.json(
      { error: "No fue posible guardar la configuración." },
      { status: 500 }
    );
  }
}
