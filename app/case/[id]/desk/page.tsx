"use client";

import { use } from "react";
import { Desk } from "@/components/desk/desk";

export default function DeskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <Desk key={id} id={id} />;
}
