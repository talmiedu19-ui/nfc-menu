import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PublicMenu } from "@/components/menu/PublicMenu";
import { InactiveBusiness } from "@/components/menu/InactiveBusiness";
import { getPublicMenu } from "@/lib/menu-service";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicMenu(slug);
  if (result.kind !== "ok") return { title: "תפריט דיגיטלי" };
  return {
    title: `${result.menu.business.name} | תפריט`,
    description: result.menu.business.description ?? undefined,
  };
}

export default async function MenuPage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await getPublicMenu(slug);

  if (result.kind === "not_found") notFound();
  if (result.kind === "redirect") redirect(`/${result.slug}`);
  if (result.kind === "inactive") {
    return <InactiveBusiness name={result.businessName} />;
  }
  return <PublicMenu menu={result.menu} />;
}
