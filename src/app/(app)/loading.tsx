import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="grid min-h-[50dvh] place-items-center" role="status" aria-label="Loading">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}
