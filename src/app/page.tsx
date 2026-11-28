import { GameHost } from "@/features/endless-run/GameHost";

export default function HomePage() {
  return (
    <main className="game-page">
      <header className="page-header">
        <p className="eyebrow">ENDLESS MODE</p>
        <h1>Block Loop Go</h1>
      </header>
      <GameHost />
    </main>
  );
}