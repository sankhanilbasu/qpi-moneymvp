import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, Camera, Mail, Pause, Pencil, Play, Store, Trash2, Wallet } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell, Card } from "@/components/AppShell";
import { IdUpload } from "@/components/IdUpload";
import { TrustRing } from "@/components/TrustRing";
import { OfferPrice } from "@/components/OfferPrice";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/app-state";
import { categories, formatPrice, initialsOf } from "@/lib/discovery";
import { heldTotal } from "@/lib/escrow";
import { useMyTrust } from "@/lib/marketplace";
import { deleteOffer, saveOffer, updateUser, useSandbox } from "@/lib/sandbox-store";
import { uploadPhoto } from "@/lib/media";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — QPi.money" },
      { name: "description", content: "Your Trust score, storefront, wallet and credentials." },
      { property: "og:title", content: "Profile — QPi.money" },
      { property: "og:description", content: "Your Trust score, storefront, wallet and credentials." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Profile,
});

function Profile() {
  const navigate = useNavigate();
  const { user, storefront, offers, wallet, commitments } = useSandbox();
  const trust = useMyTrust();
  const name = user?.name ?? "Guest";
  const photoInput = useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  async function pickPhoto(file: File) {
    setUploadingPhoto(true);
    try {
      updateUser({ avatar: await uploadPhoto(file, 512) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Photo upload failed. Please try again.");
    } finally {
      setUploadingPhoto(false);
    }
  }
  return (
    <AppShell title="Profile">
      <section className="flex flex-col items-center gap-1 py-4">
        <TrustRing name={name} initials={initialsOf(name)} input={trust} avatar={user?.avatar} source="Your sandbox activity" showHelp large />
        <p className="mt-1 font-semibold">{name}</p>
        <span className="text-xs text-muted-foreground">{commitments.filter(c => c.status === "completed").length} completed · {trust.completedTransactions ? "Built from your activity" : "Starting from the bureau seed"}</span>
      </section>
      <Card className="mb-4 flex flex-col items-start gap-3">
        <div>
          <h2 className="text-sm font-semibold">Profile photo</h2>
          <p className="mt-1 text-xs text-muted-foreground">{user?.avatar ? "You can change your photo anytime." : "Skipped your photo during sign-up? Add it here anytime."}</p>
        </div>
        <input ref={photoInput} type="file" accept="image/*" className="sr-only" aria-label="Profile photo" disabled={uploadingPhoto || !user} onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void pickPhoto(file);
        }} />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={uploadingPhoto || !user} onClick={() => photoInput.current?.click()}>
            <Camera className="h-4 w-4" />{uploadingPhoto ? "Uploading photo…" : user?.avatar ? "Change profile photo" : "Add profile photo"}
          </Button>
          {user?.avatar && <Button type="button" variant="ghost" size="sm" className="text-destructive" disabled={uploadingPhoto} onClick={() => {
            if (confirm("Delete your profile photo?")) updateUser({ avatar: undefined });
          }}><Trash2 className="h-4 w-4" />Delete profile photo</Button>}
        </div>
        {uploadingPhoto && <p role="status" className="text-xs text-muted-foreground">Uploading your profile photo…</p>}
      </Card>
      <Link to="/wallet"><Card className="bg-gradient-copper text-primary-foreground">
        <div className="flex items-center gap-2 text-sm opacity-90"><Wallet className="h-4 w-4" /> Wallet · Sandbox</div>
        <p className="mt-2 text-3xl font-semibold tabular-nums">{formatPrice(wallet.balance)}</p>
        <p className="text-xs opacity-80">{formatPrice(heldTotal(wallet))} in escrow · view history</p>
      </Card></Link>

      <div className="mb-2 mt-5 flex items-center justify-between"><h2 className="text-sm font-semibold text-muted-foreground">Storefront</h2>{storefront && <Button asChild size="sm" variant="link"><Link to="/create">Add offer</Link></Button>}</div>
      {!storefront ? <Card className="flex flex-col items-start gap-2"><p className="flex items-center gap-2 text-sm"><Store className="h-4 w-4 text-primary" />Anyone can sell on QPi.</p><Button asChild size="sm"><Link to="/create">Set up a storefront</Link></Button></Card> : <>
        <Card className="mb-2"><p className="font-medium">{storefront.name}</p><p className="text-xs text-muted-foreground">{categories.find(c => c.id === storefront.category)?.label} · {storefront.description}</p></Card>
        {!offers.length && <p className="text-sm text-muted-foreground">No offers yet.</p>}
        <div className="flex flex-col gap-2">{offers.map(o => (
          <Card key={o.id} className="flex items-center gap-3 py-3">
            {o.photo && <img src={o.photo} alt="" className="h-12 w-12 rounded-lg object-cover" />}
            <div className="min-w-0 flex-1"><p className="truncate font-medium">{o.title}</p><OfferPrice offer={o} /><p className="text-xs text-muted-foreground">{o.paused ? "Paused" : "Live"}</p></div>
            <Button asChild size="icon" variant="ghost" aria-label={`Edit ${o.title}`}><Link to="/create" search={{ edit: o.id }}><Pencil /></Link></Button>
            <Button size="icon" variant="ghost" aria-label={o.paused ? `Resume ${o.title}` : `Pause ${o.title}`} onClick={() => saveOffer({ ...o, paused: !o.paused })}>{o.paused ? <Play /> : <Pause />}</Button>
            <Button size="icon" variant="ghost" aria-label={`Delete ${o.title}`} onClick={() => { if (confirm(`Delete "${o.title}"?`)) deleteOffer(o.id); }}><Trash2 /></Button>
          </Card>
        ))}</div>
      </>}

      <h2 className="mb-2 mt-5 text-sm font-semibold text-muted-foreground">Credentials</h2>
      <div className="flex flex-col gap-2">
        <Card className="flex items-center gap-2 py-3 text-sm"><Mail className="h-4 w-4 text-primary" />{user?.email}<span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground"><BadgeCheck className="h-3.5 w-3.5" />Sandbox</span></Card>
        <IdUpload />
      </div>
      <Button variant="outline" onClick={() => { void signOut().then(() => navigate({ to: "/", replace: true })); }} className="mt-6 h-12 w-full rounded-xl font-medium">Log out</Button>
    </AppShell>
  );
}
