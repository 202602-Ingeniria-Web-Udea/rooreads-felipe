import { PrismaClient, Role, AssignmentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEFAULT_DECODABLE_SYSTEM_PROMPT,
  DEFAULT_PHONICS_EXPERT_SYSTEM_PROMPT,
} from "../src/lib/prompts";

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando seed de RooReads (Decodable Readers AI)...");

  const teacherPassword = await bcrypt.hash("Teacher123!", 10);
  const studentPassword = await bcrypt.hash("Student123!", 10);

  // 1. Configuración por defecto del asistente IA
  await prisma.assistantConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      assistantName: "PhonicsExpert AI",
      chatSystemPrompt: DEFAULT_PHONICS_EXPERT_SYSTEM_PROMPT,
      decodableSystemPrompt: DEFAULT_DECODABLE_SYSTEM_PROMPT,
      temperature: 0.4,
      maxHistoryMessages: 10,
    },
  });

  // 2. Usuario Maestro (ADMIN)
  const teacher = await prisma.user.upsert({
    where: { email: "maestro@rooreads.edu" },
    update: {},
    create: {
      email: "maestro@rooreads.edu",
      name: "Prof. Elena Morales",
      passwordHash: teacherPassword,
      role: Role.ADMIN,
    },
  });

  // 3. Usuarios Estudiantes (USER)
  const student1User = await prisma.user.upsert({
    where: { email: "sofia@rooreads.edu" },
    update: {},
    create: {
      email: "sofia@rooreads.edu",
      name: "Sofía Ramírez",
      passwordHash: studentPassword,
      role: Role.USER,
    },
  });

  const student2User = await prisma.user.upsert({
    where: { email: "tomas@rooreads.edu" },
    update: {},
    create: {
      email: "tomas@rooreads.edu",
      name: "Tomás Delgado",
      passwordHash: studentPassword,
      role: Role.USER,
    },
  });

  // 4. Curso inicial
  let course = await prisma.course.findFirst({
    where: {
      teacherId: teacher.id,
      name: "1st Grade - Phonics Group A",
    },
  });

  if (!course) {
    course = await prisma.course.create({
      data: {
        name: "1st Grade - Phonics Group A",
        gradeLevel: "1st Grade",
        teacherId: teacher.id,
      },
    });
  }

  // 5. Perfiles de estudiante
  const sofiaProfile = await prisma.studentProfile.upsert({
    where: { userId: student1User.id },
    update: {},
    create: {
      userId: student1User.id,
      courseId: course.id,
      phonicsLevel: "CVC Short A",
      notes: "Buena segmentación fonémica con consonantes m, s, t, p, c. Reforzar heart words.",
    },
  });

  const tomasProfile = await prisma.studentProfile.upsert({
    where: { userId: student2User.id },
    update: {},
    create: {
      userId: student2User.id,
      courseId: course.id,
      phonicsLevel: "CVC Short I & O",
      notes: "Ocasionalmente confunde 'b' y 'd'. Disfruta historias de animales y deportes.",
    },
  });

  // 6. Decodable inicial de demostración
  let sampleDecodable = await prisma.decodable.findFirst({
    where: {
      title: "Sam the Cat",
      createdById: teacher.id,
    },
  });

  if (!sampleDecodable) {
    sampleDecodable = await prisma.decodable.create({
      data: {
        title: "Sam the Cat",
        targetPhonics: "CVC Short A",
        allowedPatterns: ["CVC", "Short A", "m, s, t, p, c, n, h"],
        sightWords: ["the", "is", "a", "on"],
        pages: [
          {
            pageNumber: 1,
            text: "Sam is a cat. Sam has a tan hat.",
          },
          {
            pageNumber: 2,
            text: "Sam sat on the mat. The cat can nap on the mat.",
          },
          {
            pageNumber: 3,
            text: "A rat ran past the mat. Tap, tap, tap!",
          },
          {
            pageNumber: 4,
            text: "Sam ran to the pan. Sam is a glad cat!",
          },
        ],
        comprehensionQ: [
          {
            question: "What is Sam?",
            answer: "Sam is a cat.",
          },
          {
            question: "Where did Sam sit?",
            answer: "Sam sat on the mat.",
          },
          {
            question: "What ran past the mat?",
            answer: "A rat ran past the mat.",
          },
        ],
        createdById: teacher.id,
      },
    });
  }

  let sampleDecodable2 = await prisma.decodable.findFirst({
    where: {
      title: "Pip in the Mud",
      createdById: teacher.id,
    },
  });

  if (!sampleDecodable2) {
    sampleDecodable2 = await prisma.decodable.create({
      data: {
        title: "Pip in the Mud",
        targetPhonics: "CVC Short I & U",
        allowedPatterns: ["CVC", "Short I", "Short U"],
        sightWords: ["the", "is", "in", "a", "has"],
        pages: [
          {
            pageNumber: 1,
            text: "Pip is a big pup. Pip can dig in the pit.",
          },
          {
            pageNumber: 2,
            text: "Pip sits in the mud. Oh no! Mud is on Pip.",
          },
          {
            pageNumber: 3,
            text: "Pip hops in a tub. Rub, rub, rub the pup.",
          },
          {
            pageNumber: 4,
            text: "Pip is a fun pup in the sun.",
          },
        ],
        comprehensionQ: [
          {
            question: "Who is Pip?",
            answer: "Pip is a big pup.",
          },
          {
            question: "Where does Pip get mud?",
            answer: "Pip sits in the mud.",
          },
        ],
        createdById: teacher.id,
      },
    });
  }

  // 7. Asignaciones iniciales
  await prisma.assignment.upsert({
    where: {
      studentId_decodableId: {
        studentId: sofiaProfile.id,
        decodableId: sampleDecodable.id,
      },
    },
    update: {},
    create: {
      studentId: sofiaProfile.id,
      decodableId: sampleDecodable.id,
      status: AssignmentStatus.IN_PROGRESS,
    },
  });

  await prisma.assignment.upsert({
    where: {
      studentId_decodableId: {
        studentId: tomasProfile.id,
        decodableId: sampleDecodable2.id,
      },
    },
    update: {},
    create: {
      studentId: tomasProfile.id,
      decodableId: sampleDecodable2.id,
      status: AssignmentStatus.ASSIGNED,
    },
  });

  // 8. Conversación de ejemplo en Chat Experto para el docente
  const existingConv = await prisma.conversation.findFirst({
    where: { userId: teacher.id },
  });

  if (!existingConv) {
    await prisma.conversation.create({
      data: {
        title: "Diferencia entre decodable y leveled readers",
        userId: teacher.id,
        messages: {
          create: [
            {
              role: "user",
              content:
                "¿Cuál es la diferencia fundamental entre un libro decodificable y un libro nivelado tradicional?",
            },
            {
              role: "assistant",
              content:
                "La diferencia fundamental radica en **cómo el estudiante accede al texto**:\n\n1. **Libros decodificables (Decodable Readers)**: Están diseñados siguiendo una progresión explícita de fonética sintética (*Scope & Sequence*). El texto contiene casi exclusivamente palabras conformadas por correspondencias grafema-fonema (GPC) que el estudiante ya aprendió, más un conjunto mínimo de *heart words* (palabras irregulares de alta frecuencia). Esto fomenta el **mapeo ortográfico** y la decodificación real.\n\n2. **Libros nivelados (Leveled Readers)**: Suelen organizarse por longitud de oración y patrones repetitivos, incorporando vocabulario no enseñado que empuja al niño a adivinar palabras usando ilustraciones o contexto (*three-cueing*), un enfoque desaconsejado por la *Science of Reading* en la etapa inicial.",
            },
          ],
        },
      },
    });
  }

  console.log("Seed completado exitosamente.");
  console.log("Credenciales de prueba:");
  console.log("  Maestro (ADMIN): maestro@rooreads.edu / Teacher123!");
  console.log("  Estudiante 1 (USER): sofia@rooreads.edu / Student123!");
  console.log("  Estudiante 2 (USER): tomas@rooreads.edu / Student123!");
}

main()
  .catch((e) => {
    console.error("Error ejecutando seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
