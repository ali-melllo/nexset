import BallMark from "@/components/BallMark";

// Pure CSS logo reveal on each full page load; it never blocks clicks and is skipped for reduced motion.
export default function Intro({ name }: { name: string }) {
  return (
    <div className="intro" aria-hidden="true" dir="ltr">
      <span className="intro-mark"><BallMark /></span>
      <span className="intro-name">{name}</span>
    </div>
  );
}
