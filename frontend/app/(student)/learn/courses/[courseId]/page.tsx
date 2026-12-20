"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { Download, ExternalLink, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadingScreen, PageHeader } from "@/components/shared/ui-bits";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import type { Material } from "@/types";

export default function StudentCoursePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const router = useRouter();
  const { enrolments } = useStore();
  const enrolment = enrolments.find((item) => item.course_id === courseId);
  const [materials, setMaterials] = React.useState<Material[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [retryCount, setRetryCount] = React.useState(0);

  React.useEffect(() => {
    if (!enrolment || enrolment.status !== "active") {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setLoadError(null);
    api<Material[]>(`/courses/${courseId}/materials`)
      .then((result) => { if (active) setMaterials(result); })
      .catch((error) => {
        if (active) setLoadError(error instanceof Error ? error.message : "Could not load course materials.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [courseId, enrolment, retryCount]);

  const download = async (material: Material) => {
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    try {
      const { signed_url } = await api<{ signed_url: string }>(`/materials/${material.id}/download-url`);
      if (popup) popup.location.href = signed_url;
      else window.location.assign(signed_url);
    } catch (error) {
      popup?.close();
      toast.error(error instanceof Error ? error.message : "Could not download material.");
    }
  };

  if (loading) return <LoadingScreen />;
  if (!enrolment || enrolment.status !== "active") {
    return (
      <div>
        <PageHeader title="Course access unavailable" description="Course materials are available after your enrolment is active." />
        <Button variant="outline" onClick={() => router.push("/learn/courses")}>Back to my courses</Button>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Course materials" description="Access the learning resources shared by your educator." />
      {loadError ? (
        <Card className="flex flex-col gap-3 p-5 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p role="alert">{loadError}</p>
          <Button size="sm" variant="outline" onClick={() => setRetryCount((count) => count + 1)}>Retry</Button>
        </Card>
      ) : materials.length === 0 ? (
        <Card className="p-5 text-sm text-muted-foreground">Your educator has not added any materials yet.</Card>
      ) : (
        <div className="grid gap-3">
          {materials.map((material) => (
            <Card key={material.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="h-5 w-5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <h2 className="truncate font-medium">{material.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {material.material_type === "file" ? material.file_name ?? "File" : "External resource"}
                    {material.scheduled_at && ` · Scheduled ${new Date(material.scheduled_at).toLocaleString()}`}
                  </p>
                </div>
              </div>
              {material.material_type === "file" ? (
                <Button size="sm" variant="outline" onClick={() => void download(material)}>
                  <Download /> Download
                </Button>
              ) : material.external_url ? (
                <Button asChild size="sm" variant="outline">
                  <a href={material.external_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink /> Open link
                  </a>
                </Button>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
