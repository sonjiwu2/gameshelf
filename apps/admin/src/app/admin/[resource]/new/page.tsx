import { notFound } from "next/navigation";
import { RecordEditor } from "../../_components/RecordEditor";
import { isResource } from "../../_components/editor-api";
export default async function NewPage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<{ gameId?: string }>;
}) {
  const { resource } = await params;
  if (!isResource(resource)) notFound();
  return (
    <RecordEditor
      resource={resource}
      initialGameId={(await searchParams).gameId}
    />
  );
}
