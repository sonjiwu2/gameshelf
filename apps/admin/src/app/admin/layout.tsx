import type { ReactNode } from "react";
import { EditorShell } from "./_components/EditorShell";
import "./admin.css";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <EditorShell>{children}</EditorShell>;
}
