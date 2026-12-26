import { redirect } from "next/navigation";

/** The old address of "Solve with AI". */
export default async function OldChatPage({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/case/${(await params).id}/solve`);
}
