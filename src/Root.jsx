import { useState } from "react";
import Landing from "./Landing.jsx";
import App from "./App.jsx";

export default function Root() {
  const [view, setView] = useState("landing"); // "landing" | "app"

  const openApp = (e) => {
    e?.preventDefault?.();
    setView("app");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  if (view === "app") return <App onBack={() => setView("landing")} />;
  return <Landing onOpenApp={openApp} />;
}
