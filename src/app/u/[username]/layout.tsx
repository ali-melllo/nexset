import PublicCourts from "@/components/PublicCourts";
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ username: string }> }) {
  return <>{children}<PublicCourts username={decodeURIComponent((await params).username)} /></>;
}
