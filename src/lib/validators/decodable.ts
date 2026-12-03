import { z } from "zod";

export const DecodablePageSchema = z.object({
  pageNumber: z.number().int().positive(),
  text: z.string().min(5),
});

export const ComprehensionQuestionSchema = z.object({
  question: z.string().min(5),
  answer: z.string().min(2),
});

export const DecodableGenerationSchema = z.object({
  title: z.string().min(2),
  targetPhonics: z.string().min(2),
  sightWordsUsed: z.array(z.string()),
  pages: z.array(DecodablePageSchema).min(3).max(8),
  comprehensionQuestions: z.array(ComprehensionQuestionSchema).min(2).max(4),
});

export type DecodableStory = z.infer<typeof DecodableGenerationSchema>;
export type DecodablePage = z.infer<typeof DecodablePageSchema>;
export type ComprehensionQuestion = z.infer<typeof ComprehensionQuestionSchema>;

export const GenerateDecodableRequestSchema = z.object({
  studentId: z.string().uuid("Selecciona un estudiante válido."),
  targetPhonics: z.string().min(2, "Define el patrón fonético objetivo.").max(120),
  allowedPatterns: z.array(z.string().min(1)).optional().default([]),
  allowedSightWords: z.array(z.string().min(1)).optional().default(["the", "is", "a"]),
  theme: z.string().max(160).optional().default("animales y vida cotidiana"),
});

export const CreateCourseSchema = z.object({
  name: z.string().min(2, "El nombre del curso es obligatorio.").max(100),
  gradeLevel: z.string().min(2, "Indica el grado académico.").max(60),
});

export const CreateStudentSchema = z.object({
  name: z.string().min(2, "El nombre es obligatorio.").max(80),
  email: z.string().email("Ingresa un correo electrónico válido."),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres.")
    .max(64),
  courseId: z.string().uuid("Selecciona un curso válido."),
  phonicsLevel: z.string().min(2, "Indica el nivel fonético inicial.").max(100),
  notes: z.string().max(500).optional(),
});

export const UpdateStudentSchema = z.object({
  phonicsLevel: z.string().min(2).max(100).optional(),
  courseId: z.string().uuid().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export const RegisterSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres.").max(80),
  email: z.string().email("Correo electrónico inválido."),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres.")
    .max(64),
  role: z.enum(["ADMIN", "USER"]).optional().default("USER"),
});

export const ChatMessageRequestSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1, "Escribe un mensaje.").max(4000),
});

export const AssistantConfigUpdateSchema = z.object({
  assistantName: z.string().min(2).max(80),
  chatSystemPrompt: z.string().min(40),
  decodableSystemPrompt: z.string().min(40),
  temperature: z.number().min(0).max(1),
  maxHistoryMessages: z.number().int().min(2).max(30),
});
