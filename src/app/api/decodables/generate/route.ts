import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";
import {
  DecodableGenerationSchema,
  GenerateDecodableRequestSchema,
} from "@/lib/validators/decodable";
import { generateWithAI } from "@/lib/ai-provider";
import { DEFAULT_DECODABLE_SYSTEM_PROMPT } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Solo los docentes (ADMIN) pueden generar libros decodificables." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsedReq = GenerateDecodableRequestSchema.safeParse(body);

    if (!parsedReq.success) {
      return NextResponse.json(
        { error: parsedReq.error.issues[0]?.message || "Parámetros inválidos." },
        { status: 400 }
      );
    }

    const { studentId, targetPhonics, allowedPatterns, allowedSightWords, theme } =
      parsedReq.data;

    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: { user: true, course: true },
    });

    if (!student) {
      return NextResponse.json(
        { error: "Estudiante no encontrado." },
        { status: 404 }
      );
    }

    const config = await prisma.assistantConfig.findUnique({
      where: { id: "default" },
    });

    const systemPrompt =
      config?.decodableSystemPrompt || DEFAULT_DECODABLE_SYSTEM_PROMPT;

    const userPrompt = `Genera un decodable reader en inglés con las siguientes especificaciones exactas:
- Estudiante: ${student.user.name} (${student.course.gradeLevel})
- Nivel fonético actual del estudiante: ${student.phonicsLevel}
- Patrón fonético objetivo a practicar: ${targetPhonics}
- Patrones y consonantes permitidos: ${
      allowedPatterns.length > 0 ? allowedPatterns.join(", ") : targetPhonics
    }
- Sight words permitidas: ${
      allowedSightWords.length > 0 ? allowedSightWords.join(", ") : "the, is, a"
    }
- Temática sugerida: ${theme || "animales o vida cotidiana"}

Importante: Salida estructurada exclusivamente en formato JSON válido sin texto extra ni bloques markdown.`;

    const aiResponse = await generateWithAI({
      systemPrompt,
      userPrompt,
      formatJson: true,
      temperature: config?.temperature ?? 0.35,
    });

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(aiResponse.content);
    } catch {
      return NextResponse.json(
        {
          error:
            "El modelo de IA no devolvió un JSON válido. Intenta generar nuevamente.",
        },
        { status: 502 }
      );
    }

    const validatedStory = DecodableGenerationSchema.safeParse(rawJson);
    if (!validatedStory.success) {
      return NextResponse.json(
        {
          error:
            "La historia generada no cumplió la estructura decodificable esperada. Intenta de nuevo.",
          details: validatedStory.error.issues,
        },
        { status: 422 }
      );
    }

    const story = validatedStory.data;

    const result = await prisma.$transaction(async (tx) => {
      const decodable = await tx.decodable.create({
        data: {
          title: story.title,
          targetPhonics: story.targetPhonics,
          allowedPatterns:
            allowedPatterns.length > 0 ? allowedPatterns : [targetPhonics],
          sightWords: story.sightWordsUsed,
          pages: story.pages,
          comprehensionQ: story.comprehensionQuestions,
          createdById: admin.id,
        },
      });

      const assignment = await tx.assignment.create({
        data: {
          studentId: student.id,
          decodableId: decodable.id,
          status: "ASSIGNED",
        },
      });

      return { decodable, assignment };
    });

    return NextResponse.json(
      {
        ...result,
        meta: {
          provider: aiResponse.provider,
          model: aiResponse.model,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error generando decodable:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Error al procesar la generación del decodable.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
