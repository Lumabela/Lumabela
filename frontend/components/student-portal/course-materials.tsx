"use client";

import { useEffect, useState } from "react";
import { ExternalLink, FileText, Link2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Enrolment, Material } from "@/types";

export function CourseMaterials({ enrolment }: { enrolment: Enrolment }) {
  const [materials, setMaterials] = useState<Material[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);

  useEffect(() => {
    if (enrolment.status !== "active") return;
    let cancelled = false;
    api<Material[]>(`/courses/${enrolment.course_id}/materials`)
      .then((data) => {
        if (!cancelled) setMaterials(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load materials.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enrolment.course_id, enrolment.status]);

  if (enrolment.status === "pending") {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        Waiting for the educator to verify your payment. Materials will appear here once approved.
      </p>
    );
  }

  if (enrolment.status === "rejected") {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        This enrolment was rejected. Contact the educator or enrol again from the academy page.
      </p>
    );
  }

  if (error) {
    return <p className="mt-3 text-sm text-destructive">{error}</p>;
  }

  if (materials === null) {
    return (
      <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading materials...
      </p>
    );
  }

  if (materials.length === 0) {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        No materials have been added to this course yet.
      </p>
    );
  }

  async function openMaterial(material: Material) {
    if (material.material_type === "link") {
      if (material.external_url) {
        window.open(material.external_url, "_blank", "noopener,noreferrer");
      }
      return;
    }
    setOpeningId(material.id);
    try {
      const { signed_url } = await api<{ signed_url: string }>(
        `/materials/${material.id}/download-url`,
      );
      window.open(signed_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open material.");
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <ul className="mt-4 space-y-2">
      {materials.map((material) => (
        <li
          key={material.id}
          className="flex items-center justify-between gap-3 rounded-lg border p-3"
        >
          <span className="flex min-w-0 items-center gap-2 text-sm">
            {material.material_type === "link" ? (
              <Link2 className="h-4 w-4 shrink-0 text-primary" />
            ) : (
              <FileText className="h-4 w-4 shrink-0 text-primary" />
            )}
            <span className="truncate font-medium">{material.title}</span>
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={openingId === material.id}
            onClick={() => openMaterial(material)}
          >
            {openingId === material.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ExternalLink className="h-4 w-4" />
            )}
            Open
          </Button>
        </li>
      ))}
    </ul>
  );
}
