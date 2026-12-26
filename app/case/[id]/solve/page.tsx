"use client";

import { use } from "react";
import { Solve } from "@/components/solve/solve";

export default function SolvePage({ params }: { params: Promise<{ id: string }> }) {
  return <Solve id={use(params).id} />;
}
