import { useEffect, useState } from "react";
import { setRestartHook } from "./db/db";
import { seedStudent } from "./db/seed";
import { useRoute } from "./router";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { PlaygroundPage } from "./pages/PlaygroundPage";
import { ComingSoonPage } from "./pages/ComingSoonPage";

setRestartHook(seedStudent);

export default function App() {
  const [ready, setReady] = useState(false);
  const route = useRoute();

  useEffect(() => {
    seedStudent().then(() => setReady(true));
  }, []);

  if (!ready) return <p className="boot">Postgres boot ho raha hai…</p>;

  return (
    <Layout route={route}>
      {route === "home" && <HomePage />}
      {route === "learn" && <ComingSoonPage title="Learn" phase={3} />}
      {route === "playground" && <PlaygroundPage />}
      {route === "projects" && <ComingSoonPage title="Projects" phase={6} />}
      {route === "arena" && <ComingSoonPage title="Arena" phase={5} />}
    </Layout>
  );
}
