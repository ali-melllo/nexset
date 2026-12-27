import SpotPhotos from "@/components/SpotPhotos";
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  return <><SpotPhotos id={(await params).id} />{children}</>;
}
