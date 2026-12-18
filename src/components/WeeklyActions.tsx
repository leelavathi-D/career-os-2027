"use client";
import * as React from "react";
import { ClipboardEdit } from "lucide-react";
import { Button } from "@/components/ui";
import { RecordDialog } from "@/components/resource/RecordDialog";

export function WeeklyActions({ row, overrides }: { row: Record<string, unknown> | null; overrides: Record<string, unknown> }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}><ClipboardEdit className="h-4 w-4" />{row ? "Edit assessment" : "Write assessment"}</Button>
      <RecordDialog resourceKey="weekly" open={open} onClose={() => setOpen(false)} row={row} overrides={row ? undefined : overrides} title="Weekly assessment" />
    </>
  );
}
