import History from "@/components/History";
import MyCourts from "@/components/MyCourts";
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}<MyCourts /><History /></>; }
