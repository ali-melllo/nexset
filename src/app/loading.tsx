import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
export default function Loading() { return <div className="mx-auto max-w-3xl space-y-4"><HeadingSkeleton /><ListSkeleton count={3} className="h-40" /></div>; }
