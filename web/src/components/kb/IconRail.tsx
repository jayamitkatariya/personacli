import { PenLine, SquareCheck, Sparkles, Sunrise, Settings as SettingsIcon, Moon, Sun } from "lucide-react";
import { useStore } from "../../state/store";
import { api } from "../../lib/api";

function RailButton({
  title,
  active,
  onClick,
  children,
}: {
  title: string;
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
        active
          ? "bg-indigo-100 text-indigo-600 shadow-sm dark:bg-indigo-950 dark:text-indigo-300"
          : "text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:text-stone-500 dark:hover:bg-stone-800 dark:hover:text-stone-200"
      }`}
    >
      {children}
    </button>
  );
}

export default function IconRail() {
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const openSettings = useStore((s) => s.openSettings);
  const theme = useStore((s) => s.settings?.theme ?? "system");
  const reloadSettings = useStore((s) => s.reloadSettings);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    void api.saveSettings({ theme: next }).then(() => reloadSettings());
  };

  return (
    <nav className="flex w-[60px] shrink-0 flex-col items-center gap-1 border-r border-stone-200/60 bg-white py-3 dark:bg-stone-900 dark:border-stone-800">
      <button
        title="Persona notes"
        onClick={() => setView("write")}
        className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-[15px] font-bold text-white shadow-sm dark:bg-white dark:text-stone-900"
      >
        P
      </button>
      <RailButton title="Notes (⌘1)" active={view === "write"} onClick={() => setView("write")}>
        <PenLine className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </RailButton>
      <RailButton title="Tasks (⌘2)" active={view === "tasks"} onClick={() => setView("tasks")}>
        <SquareCheck className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </RailButton>
      <RailButton title="Chat (⌘3)" active={view === "chat"} onClick={() => setView("chat")}>
        <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </RailButton>
      <RailButton title="Today" active={view === "today"} onClick={() => setView("today")}>
        <Sunrise className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </RailButton>
      <div className="flex-1" />
      <RailButton title="Settings (⌘,)" onClick={() => openSettings()}>
        <SettingsIcon className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </RailButton>
      <RailButton title={theme === "dark" ? "Switch to light" : "Switch to dark"} onClick={toggleTheme}>
        {theme === "dark" ? (
          <Sun className="h-[18px] w-[18px]" strokeWidth={1.9} />
        ) : (
          <Moon className="h-[18px] w-[18px]" strokeWidth={1.9} />
        )}
      </RailButton>
      <button
        title="Chat with Persona"
        onClick={() => setView("chat")}
        className={`kb-press mt-1 flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold ${
          view === "chat"
            ? "bg-indigo-600 text-white shadow-md"
            : "bg-gradient-to-br from-violet-400 to-indigo-500 text-white hover:shadow-md"
        }`}
      >
        AI
      </button>
    </nav>
  );
}
