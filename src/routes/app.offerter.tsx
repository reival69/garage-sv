import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/base/PageHeader";
import { EmptyState } from "@/components/base/EmptyState";

export const Route = createFileRoute("/app/offerter")({
  component: () => (
    <div>
      <PageHeader title="Offerter" description="Skickade och väntande offerter." />
      <EmptyState
        icon={FileText}
        title="Det finns inga offerter"
        description="Ingen offert har skapats ännu."
      />
    </div>
  ),
});
