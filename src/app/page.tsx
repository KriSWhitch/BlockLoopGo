import { RunPanel } from "@/modes/endless/screens/RunPanel";

export default function HomePage() {
  return (
    <main className="min-h-[100svh] min-h-[100dvh] w-full">
      <h1 className="sr-only">Block Loop Go</h1>
      <div role="group" aria-label="Block Loop Go game"><RunPanel /></div>
    </main>
  );
}