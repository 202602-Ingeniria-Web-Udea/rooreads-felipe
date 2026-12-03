import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  DecodableReaderView,
  type ReaderDecodableData,
} from "@/components/decodable-reader-view";
import type {
  ComprehensionQuestion,
  DecodablePage,
} from "@/lib/validators/decodable";

export default async function TeacherDecodableReaderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const decodable = await prisma.decodable.findUnique({
    where: { id },
    include: {
      createdBy: { select: { name: true } },
    },
  });

  if (!decodable) {
    notFound();
  }

  const readerData: ReaderDecodableData = {
    id: decodable.id,
    title: decodable.title,
    targetPhonics: decodable.targetPhonics,
    allowedPatterns: decodable.allowedPatterns,
    sightWords: decodable.sightWords,
    pages: decodable.pages as DecodablePage[],
    comprehensionQ: decodable.comprehensionQ as ComprehensionQuestion[],
    createdBy: decodable.createdBy,
  };

  return (
    <DecodableReaderView
      decodable={readerData}
      backHref="/teacher/decodables"
      backLabel="Volver a biblioteca"
    />
  );
}
