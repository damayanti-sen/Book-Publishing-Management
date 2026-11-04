import { createFileRoute, useRouter } from "@tanstack/react-router";
import { pageHead } from '@/lib/page-head';
import { useState } from "react";
import { toast } from "sonner";

import { Notice, PageHeader } from "@/components/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { displayName, useAccess } from "@/lib/access";
import { roleLabel } from "@/lib/roles";
import { getMyAccess, updateMyProfile } from "@/functions/db.functions";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => pageHead('Your Account', 'Your publishing account details.'),
  loader: () => getMyAccess(),
  component: ProfilePage,
});

function ProfilePage() {
  const profile = Route.useLoaderData();
  const access = useAccess();
  const router = useRouter();

  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address);
  const [saving, setSaving] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await updateMyProfile({ data: { full_name: fullName, phone, address } });
      await router.invalidate();
      toast.success("Your details are saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Your account"
        title={displayName(profile)}
        description="Update the details the publishing team sees on your manuscripts and contracts."
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
        <form onSubmit={save} className="max-w-xl space-y-5">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full name</Label>
            <Input
              id="full_name"
              value={fullName}
              required
              onChange={(event) => setFullName(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Optional"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              rows={3}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Optional"
            />
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </form>

        <aside className="space-y-4">
          <div className="rounded-md border border-border bg-card p-5">
            <h2 className="font-display text-base font-semibold">Sign-in</h2>
            <p className="mt-2 text-sm text-muted-foreground">{profile.email || access.email}</p>
          </div>
          <div className="rounded-md border border-border bg-card p-5">
            <h2 className="font-display text-base font-semibold">Your role</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {profile.roles.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No role has been set yet. An admin can assign one.
                </p>
              ) : (
                profile.roles.map((role) => (
                  <Badge key={role} variant="outline">
                    {roleLabel(role)}
                  </Badge>
                ))
              )}
            </div>
          </div>
          <Notice>
            Your role decides which modules you can open. Ask an administrator if you need a
            different one.
          </Notice>
        </aside>
      </div>
    </>
  );
}
