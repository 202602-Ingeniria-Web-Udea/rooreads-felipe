import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedUser } from "@/lib/auth";
import {
  DecodableReaderView,
  type ReaderDecodableData,
} from "@/components/decodable-reader-view";
import type {
  ComprehensionQuestion,
  DecodablePage,
} from "@/lib/validators/decodable";

export default async function StudentReaderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
  });

  if (!profile) {
    redirect("/student/library");
  }

  const assignment = await prisma.assignment.findUnique({
    where: {
      studentId_decodableId: {
        studentId: profile.id,
        decodableId: id,
      },
    },
    include: {
      decodable: {
        include: {
          createdBy: { select: { name: true } },
        },
      },
    },
  });

  if (!assignment) {
    notFound();
  }

  const decodable = assignment.decodable;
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
      assignment={{
        id: assignment.id,
        status: assignment.status,
      }}
      backHref="/student/library"
      backLabel="Volver a mi biblioteca"
    />
  );
}
