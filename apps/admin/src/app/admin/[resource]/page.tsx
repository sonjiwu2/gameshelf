import { notFound } from "next/navigation";
import { ResourceList } from "../_components/ResourceList";
import { isResource } from "../_components/editor-api";
export default async function ListPage({
  params,
}: {
  params: Promise<{ resource: string }>;
}) {
  const { resource } = await params;
  if (!isResource(resource)) notFound();
  return <ResourceList resource={resource} />;
}
