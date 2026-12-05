import { notFound } from "next/navigation";
import { RecordEditor } from "../../../_components/RecordEditor";
import { isResource } from "../../../_components/editor-api";
export default async function EditPage({
  params,
}: {
  params: Promise<{ resource: string; id: string }>;
}) {
  const { resource, id } = await params;
  if (!isResource(resource)) notFound();
  return <RecordEditor resource={resource} id={id} />;
}
