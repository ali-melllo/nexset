import EventCourts from "@/components/EventCourts";
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  return <>{children}<EventCourts id={(await params).id} /></>;
}
