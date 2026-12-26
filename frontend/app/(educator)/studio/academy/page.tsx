"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, StatusBadge } from "@/components/shared/ui-bits";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import type { Academy, BankDetails } from "@/types";

export default function AcademyPage() {
  const { academy, refresh } = useStore();
  const [saving, setSaving] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [createForm, setCreateForm] = React.useState({ name: "", slug: "" });
  const [createErrors, setCreateErrors] = React.useState<Record<string, string>>({});
  const [form, setForm] = React.useState({
    name: "",
    description: "",
    brand_color: "#1E40AF",
    bank_name: "",
    account_number: "",
    account_name: "",
  });

  React.useEffect(() => {
    if (!academy) return;
    setForm({
      name: academy.name,
      description: academy.description ?? "",
      brand_color: academy.brand_color ?? "#1E40AF",
      bank_name: academy.bank_details?.bank_name ?? "",
      account_number: academy.bank_details?.account_number ?? "",
      account_name: academy.bank_details?.account_name ?? "",
    });
  }, [academy]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api<Academy>("/academies/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name,
          description: form.description || null,
          brand_color: form.brand_color,
        }),
      });
      if (form.bank_name && form.account_number && form.account_name) {
        await api<BankDetails>("/academies/me/bank-details", {
          method: "PUT",
          body: JSON.stringify({
            bank_name: form.bank_name,
            account_number: form.account_number,
            account_name: form.account_name,
          }),
        });
      }
      await refresh();
      toast.success("Academy saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save academy.");
    } finally {
      setSaving(false);
    }
  };

  const createAcademy = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (createForm.name.trim().length < 2) nextErrors.name = "Enter an academy name.";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(createForm.slug)) nextErrors.slug = "Use lowercase letters, numbers and hyphens.";
    setCreateErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setCreating(true);
    try {
      await api<Academy>("/academies", {
        method: "POST",
        body: JSON.stringify({ name: createForm.name.trim(), slug: createForm.slug }),
      });
      await refresh();
      toast.success("Academy created");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create academy.");
    } finally {
      setCreating(false);
    }
  };

  if (!academy) {
    return (
      <div>
        <PageHeader eyebrow="My Academy" title="Create your academy" description="Create an academy before adding courses." />
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">No academy is linked to this account yet. Create one to continue.</p>
          <form onSubmit={createAcademy} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="create-name">Academy name</Label>
              <Input id="create-name" className="mt-1.5" value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })} />
              {createErrors.name && <p className="mt-1 text-sm text-destructive">{createErrors.name}</p>}
            </div>
            <div>
              <Label htmlFor="create-slug">Public slug</Label>
              <Input id="create-slug" className="mt-1.5" value={createForm.slug} onChange={(event) => setCreateForm({ ...createForm, slug: event.target.value.toLowerCase() })} />
              {createErrors.slug && <p className="mt-1 text-sm text-destructive">{createErrors.slug}</p>}
            </div>
            <Button type="submit" className="sm:col-span-2" disabled={creating}>
              {creating ? <Loader2 className="animate-spin" /> : null} Create academy
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <form onSubmit={save}>
      <PageHeader eyebrow="My Academy" title="Academy settings" description="Academy details and direct bank-transfer details." actions={<><StatusBadge status={academy.status} /><Button type="submit" disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Save />} Save</Button></>} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <div><Label htmlFor="name">Academy name</Label><Input id="name" className="mt-1.5" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div>
          <div><Label htmlFor="description">Description</Label><Textarea id="description" rows={5} className="mt-1.5" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
          <div><Label htmlFor="color">Brand colour</Label><Input id="color" type="color" className="mt-1.5 h-10" value={form.brand_color} onChange={(event) => setForm({ ...form, brand_color: event.target.value })} /></div>
          <Button type="button" variant="outline" onClick={async () => { try { await api("/academies/me", { method: "PATCH", body: JSON.stringify({ status: academy.status === "published" ? "draft" : "published" }) }); await refresh(); toast.success("Publish status updated"); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update status."); } }}>{academy.status === "published" ? "Unpublish academy" : "Publish academy"}</Button>
        </Card>
        <Card className="space-y-4 p-5">
          <h2 className="font-semibold">Bank details</h2>
          <p className="text-sm text-muted-foreground">Required before a paid course can be published.</p>
          <div><Label htmlFor="bank">Bank name</Label><Input id="bank" className="mt-1.5" value={form.bank_name} onChange={(event) => setForm({ ...form, bank_name: event.target.value })} /></div>
          <div><Label htmlFor="account-number">Account number</Label><Input id="account-number" className="mt-1.5" value={form.account_number} onChange={(event) => setForm({ ...form, account_number: event.target.value })} /></div>
          <div><Label htmlFor="account-name">Account name</Label><Input id="account-name" className="mt-1.5" value={form.account_name} onChange={(event) => setForm({ ...form, account_name: event.target.value })} /></div>
        </Card>
      </div>
    </form>
  );
}
