import { NoShop } from "@/components/dashboard/no-shop";
import { PageHeader } from "@/components/dashboard/page-header";
import { SettingsForm } from "@/components/dashboard/settings-form";
import { sellerProfileById } from "@/server/queries";
import { formatPhone } from "@/lib/phone";
import { siteHost } from "@/server/auth";
import { sellerContext } from "@/server/seller";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { db, seller } = await sellerContext();
  const profile = seller && sellerProfileById(db, seller.id);
  if (!profile) return <NoShop />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" description="How your shop appears to buyers." />
      <SettingsForm
        host={siteHost()}
        initial={{
          name: profile.name,
          slug: profile.slug,
          bio: profile.bio ?? "",
          location: profile.location ?? "",
          phone: profile.phone ? formatPhone(profile.phone) : "",
          email: profile.email,
          avatarUrl: profile.avatarUrl,
          coverUrl: profile.coverUrl,
        }}
      />
    </div>
  );
}
