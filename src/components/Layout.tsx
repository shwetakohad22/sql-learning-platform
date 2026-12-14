import type { ReactNode } from "react";
import { ROUTES, type Route } from "../router";

const LABELS: Record<Route, string> = {
  home: "Home",
  learn: "Learn",
  playground: "Playground",
  projects: "Projects",
  arena: "Arena",
};

export const Layout = ({ route, children }: { route: Route; children: ReactNode }) => (
  <div className="app">
    <header className="navbar">
      <span className="brand">🐘 PG Dojo</span>
      <nav>
        {ROUTES.map((r) => (
          <a key={r} href={`#/${r}`} className={r === route ? "active" : ""}>
            {LABELS[r]}
          </a>
        ))}
      </nav>
    </header>
    <main className="content">{children}</main>
  </div>
);
