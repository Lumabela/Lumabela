"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/shared/ui-bits";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import type { Academy } from "@/types";

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

export default function CreateAcademyPage() {
  const router = useRouter();
  const { user, academy, hydrated, refresh } = useStore();
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [brandColor, setBrandColor] = React.useState("#1E40AF");
  const [slugEdited, setSlugEdited] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!hydrated) return;
    if (!user) router.replace("/sign-in");
    else if (academy) router.replace("/studio/academy");
  }, [hydrated, user, academy, router]);

  const updateName = (value: string) => {
    setName(value);
    if (!slugEdited) setSlug(slugify(value));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanSlug = slugify(slug);
    if (cleanName.length < 2) {
      toast.error("Enter an academy name with at least 2 characters.");
      return;
    }
    if (cleanSlug.length < 2) {
      toast.error("Enter a valid public academy URL.");
      return;
    }
    setLoading(true);
    try {
      await api<Academy>("/academies", {
        method: "POST",
        body: JSON.stringify({
          name: cleanName,
          slug: cleanSlug,
          description: description.trim() || null,
          brand_color: brandColor,
        }),
      });
      await refresh();
      toast.success("Your academy has been created.");
      router.replace("/studio/academy");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create your academy. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!hydrated || !user || academy) {
    return <div className="py-12 text-center text-sm text-muted-foreground">Loading your workspace…</div>;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        eyebrow="Educator setup"
        title="Create your academy"
        description="Set up your learning space. You can change these details later."
      />
      <Card className="p-5 sm:p-7">
        <form onSubmit={submit} className="space-y-5">
          <div>
            <Label htmlFor="academy-name">Academy name</Label>
            <Input
              id="academy-name"
              value={name}
              onChange={(event) => updateName(event.target.value)}
              placeholder="e.g. Bright Future Academy"
              maxLength={120}
              required
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="academy-slug">Public URL</Label>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="shrink-0 text-xs text-muted-foreground">lumabela.com/</span>
              <Input
                id="academy-slug"
                value={slug}
                onChange={(event) => {
                  setSlugEdited(true);
                  setSlug(slugify(event.target.value));
                }}
                placeholder="your-academy"
                maxLength={60}
                required
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">Use lowercase letters, numbers and hyphens. Reserved names cannot be used.</p>
          </div>
          <div>
            <Label htmlFor="academy-description">Description <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea
              id="academy-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What will learners find at your academy?"
              maxLength={2000}
              rows={4}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="academy-color">Brand colour</Label>
            <Input
              id="academy-color"
              type="color"
              value={brandColor}
              onChange={(event) => setBrandColor(event.target.value)}
              className="mt-1.5 h-11 w-20 p-1"
            />
          </div>
          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => router.push("/studio")}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <Plus />}
              Create academy
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
