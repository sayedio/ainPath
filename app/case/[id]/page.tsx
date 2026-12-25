"use client";

import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CaseLoading, CaseMissing } from "@/components/case-loading";
import { useCase } from "@/hooks/use-case";

/** Opens a case where the buyer left it. */
export default function CaseHome({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data, error } = useCase(id);
  const to = data && (data.analysis ? "roadmap" : data.evidence.length ? "confirm" : data.consent ? "documents" : "story");
  useEffect(() => {
    if (to) router.replace(`/case/${id}/${to}`);
  }, [id, to, router]);
  return error ? <CaseMissing /> : <CaseLoading />;
}
