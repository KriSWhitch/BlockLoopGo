import type { ReactNode } from "react";

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en"><body>
      <style>{`.fixture-canvas { width: 440px; height: 320px; --surface:#11191e; --track:#747d82; --ball:#ff765e; --obstacle:#fff0a8; --paint:#bff8e5; }
        [data-theme="light"] .fixture-canvas { --surface:#f4f6f7; --ball:#542136; }`}</style>
      {children}
    </body></html>
  );
}
