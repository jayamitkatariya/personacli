import { useMemo, useRef, useState } from "react";
import {
  PenLine,
  Plus,
  Search,
  Settings as SettingsIcon,
  FolderOpen,
  Folder,
  ChevronRight,
  ChevronDown,
  Circle,
  Sunrise,
  FilePlus,
  FolderPlus,
  Hash,
  Pin,
  PinOff,
  File,
  FileQuestion,
  SquareCheck,
  MessageCircle,
  Timer,
  Trash2,
} from "lucide-react";
import { useStore, type View } from "../state/store";
import type { ModuleKey, TreeNode } from "../../../src/shared/types";
import FileTree from "./FileTree";
import JournalModule from "./JournalModule";
import { api } from "../lib/api";

const MIN_SIDEBAR_WIDTH = 240;
const MAX_SIDEBAR_WIDTH = 420;
const DEFAULT_SIDEBAR_WIDTH = 280;
const WIDTH_KEY = "persona.sidebar-width";

function storedSidebarWidth(): number {
  if (typeof window === "undefined") return DEFAULT_SIDEBAR_WIDTH;
  const parsed = parseInt(localStorage.getItem(WIDTH_KEY) ?? "", 10);
  if (!Number.isFinite(parsed)) return DEFAULT_SIDEBAR_WIDTH;
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, parsed));
}

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const diff = Date.now() - then;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "now";
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const d = Math.floor(hr / 24);
  return `${d}d`;
}

export default function Sidebar() {
  const open = useStore((s) => s.sidebarOpen);
  const openSettings = useStore((s) => s.openSettings);
  const openPalette = useStore((s) => s.openPalette);
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const tree = useStore((s) => s.tree);
  const refreshTree = useStore((s) => s.refreshTree);
  const settings = useStore((s) => s.settings);
  const [browserTab, setBrowserTab] = useState<"folders" | "tags">("folders");
  const [filter, setFilter] = useState("");

  const [width, setWidth] = useState<number>(storedSidebarWidth);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const startWidth = useRef(width);

  const onResizePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    startX.current = e.clientX;
    startWidth.current = width;
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onResizePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const next = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, startWidth.current + e.clientX - startX.current));
    setWidth(next);
  };

  const onResizePointerUp = (e: React.PointerEvent) => {
    if (!dragging) return;
    setDragging(false);
    localStorage.setItem(WIDTH_KEY, String(width));
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  };

  const resetWidth = () => {
    setWidth(DEFAULT_SIDEBAR_WIDTH);
    localStorage.setItem(WIDTH_KEY, String(DEFAULT_SIDEBAR_WIDTH));
  };

  if (!open) return null;

  return (
    <aside
      style={{ width: Math.max(260, width) }}
      className={`shrink-0 border-r border-stone-200/60 dark:border-stone-800 bg-white/80 dark:bg-stone-900 backdrop-blur flex flex-col relative ${
        dragging ? "select-none" : ""
      }`}
    >
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        title="Drag to resize · double-click to reset"
        onPointerDown={onResizePointerDown}
        onPointerMove={onResizePointerMove}
        onPointerUp={onResizePointerUp}
        onDoubleClick={resetWidth}
        className={`absolute top-0 right-0 bottom-0 w-1.5 -mr-1.5 cursor-col-resize z-10 group ${
          dragging ? "bg-indigo-400/60" : "hover:bg-indigo-400/40"
        }`}
      >
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 h-8 rounded-full bg-stone-300 dark:bg-stone-600 group-hover:bg-indigo-400" />
      </div>
      <SidebarCollectionHeader
        workspace={settings?.workspace ?? ""}
        onNew={() => {
          const name = prompt("New folder name:", "New folder");
          if (!name) return;
          void api
            .createEntry(name, "folder")
            .then(() => refreshTree())
            .catch((e) => alert((e as Error).message));
        }}
      />

      <div className="px-3 pb-2">
        <button
          onClick={() => openPalette("search")}
          className="kb-press flex w-full items-center gap-2 rounded-xl border border-stone-200/80 bg-stone-50 px-3 py-2 text-left text-[12.5px] text-stone-400 hover:border-stone-300 hover:bg-white dark:bg-stone-800/60 dark:border-stone-700/60 dark:hover:bg-stone-800"
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span className="flex-1">Search knowledge…</span>
          <kbd className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-stone-400 shadow-sm border border-stone-200 dark:bg-stone-900 dark:border-stone-700">
            ⌘K
          </kbd>
        </button>
      </div>

      <div className="px-3 pb-2">
        <div className="flex rounded-xl bg-stone-100 p-1 dark:bg-stone-800">
          {(
            [
              { id: "folders", label: "Folders" },
              { id: "tags", label: "Tags" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setBrowserTab(t.id)}
              className={`flex-1 rounded-lg py-1.5 text-[12.5px] font-medium transition-all ${
                browserTab === t.id
                  ? "bg-white text-indigo-600 shadow-sm dark:bg-stone-700 dark:text-indigo-300"
                  : "text-stone-400 hover:text-stone-600 dark:hover:text-stone-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <ModuleNav />

      <PinboardSection />

      <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-3">
        {browserTab === "folders" ? (
          view === "write" ? (
            <WriteSidebarContent />
          ) : (view === "chat" || view === "today") ? (
            <ChatSidebarContent />
          ) : (
            <TasksSidebarContent />
          )
        ) : (
          <SidebarTags tree={tree} filter={filter} onFilter={setFilter} />
        )}
      </div>

      <SidebarFooter
        view={view}
        setView={setView}
        openSettings={openSettings}
      />
    </aside>
  );
}

function SidebarCollectionHeader({ workspace, onNew }: { workspace: string; onNew: () => void }) {
  const name = workspace.split("/").filter(Boolean).pop() ?? "Knowledge Base";
  return (
    <div className="flex items-center gap-1.5 px-3 pt-3.5 pb-2">
      <button
        className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1 py-1 text-left transition-colors hover:bg-stone-100 dark:hover:bg-stone-800"
        title="Current collection"
      >
        <span className="truncate text-[15px] font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          {name || "Knowledge Base"}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-stone-400" />
      </button>
      <button
        onClick={onNew}
        title="New folder"
        className="rounded-lg border border-stone-200 p-1.5 text-stone-500 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-stone-700 dark:hover:border-indigo-700"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function SidebarFooter({
  view,
  setView,
  openSettings,
}: {
  view: View;
  setView: (v: View) => void;
  openSettings: () => void;
}) {
  const toggleSidebar = useStore((s) => s.toggleSidebar);
  return (
    <div className="border-t border-stone-200/60 dark:border-stone-800 px-3 py-2">
      <div className="flex items-center gap-1">
        {(
          [
            { id: "write", label: "Notes", icon: PenLine },
            { id: "tasks", label: "Tasks", icon: SquareCheck },
            { id: "chat", label: "Chat", icon: MessageCircle },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = view === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              title={t.label}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11.5px] font-medium transition-colors ${
                active
                  ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                  : "text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={2} />
              {t.label}
            </button>
          );
        })}
        <button
          onClick={openSettings}
          title="Settings (⌘,)"
          className="p-2 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
        >
          <SettingsIcon className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={toggleSidebar}
          title="Toggle sidebar (⌘⇧B)"
          className="p-2 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Module nav (toggleable sidebar surfaces)                              */
/* -------------------------------------------------------------------- */

const MODULE_DEFS: { key: ModuleKey; icon: typeof Timer; label: string; view: View | null }[] = [
  { key: "focus", icon: Timer, label: "Focus", view: null },
  { key: "today", icon: Sunrise, label: "Today", view: "today" },
];

function ModuleNav() {
  const modules = useStore((s) => s.modules);
  const setView = useStore((s) => s.setView);
  const openFocus = useStore((s) => s.openFocus);

  const hasJournal = modules.journal !== false;
  const visible = MODULE_DEFS.filter((m) => modules[m.key] !== false);

  if (visible.length === 0 && !hasJournal) return null;

  return (
    <div className="px-2 pb-2 shrink-0 border-b border-stone-200/80 dark:border-stone-800">
      {hasJournal && <JournalModule />}
      {visible.length > 0 && (
        <div className="space-y-0.5 pt-1.5">
          {visible.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.key}
                onClick={() => (m.view ? setView(m.view) : openFocus())}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12.5px] text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700/60"
              >
                <Icon className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500 shrink-0" strokeWidth={1.8} />
                <span className="text-left">{m.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Pinboard (permanent — visible on every sidebar tab)                   */
/* -------------------------------------------------------------------- */

function PinboardSection() {
  const pins = useStore((s) => s.pins);
  const setView = useStore((s) => s.setView);
  const openDoc = useStore((s) => s.openDoc);
  const unpinFile = useStore((s) => s.unpinFile);
  const unpinTask = useStore((s) => s.unpinTask);

  const hasPins = pins.files.length + pins.tasks.length + pins.missing.length > 0;
  if (!hasPins) return null;

  return (
    <div className="px-2 pb-1 shrink-0 max-h-[40%] overflow-y-auto border-b border-stone-200/80 dark:border-stone-800">
      <SectionHeader title="Pinboard" icon={<Pin className="w-3 h-3 text-blue-500" />} />
      <div className="space-y-0.5 pt-0.5">
        {pins.files.map((file) => (
          <div
            key={`file:${file.path}`}
            className="group flex items-center gap-2 pl-2.5 pr-1 py-1 rounded-md hover:bg-stone-50 dark:hover:bg-stone-700/60 cursor-pointer"
            onClick={() => {
              setView("write");
              void openDoc(file.path);
            }}
            title={file.path}
          >
            <File className="w-3 h-3 text-stone-400 dark:text-stone-500 shrink-0" strokeWidth={1.8} />
            <span className="flex-1 text-left truncate text-[12.5px] text-stone-700 dark:text-stone-300">
              {file.name}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                void unpinFile(file.path);
              }}
              title="Unpin"
              className="p-0.5 rounded text-stone-300 transition-colors hover:bg-stone-200/70 hover:text-stone-500 dark:text-stone-600 dark:hover:bg-stone-700 dark:hover:text-stone-400 shrink-0"
            >
              <PinOff className="w-3 h-3" />
            </button>
          </div>
        ))}
        {pins.tasks.map((task) => (
          <div
            key={`task:${task.id}`}
            className="group flex items-center gap-2 pl-2.5 pr-1 py-1 rounded-md hover:bg-stone-50 dark:hover:bg-stone-700/60 cursor-pointer"
            onClick={() => setView("tasks")}
            title={task.title}
          >
            {task.status === "done" ? (
              <SquareCheck className="w-3 h-3 text-emerald-500 shrink-0" />
            ) : (
              <Circle className="w-3 h-3 text-stone-300 dark:text-stone-500 shrink-0" strokeWidth={2} />
            )}
            <span
              className={`flex-1 text-left truncate text-[12.5px] ${
                task.status === "done"
                  ? "text-stone-400 dark:text-stone-500 line-through"
                  : "text-stone-700 dark:text-stone-300"
              }`}
            >
              {task.title}
            </span>
            {task.project && <span className="text-[10px] text-blue-600 shrink-0">#{task.project}</span>}
            <button
              onClick={(e) => {
                e.stopPropagation();
                void unpinTask(task.id);
              }}
              title="Unpin"
              className="p-0.5 rounded text-stone-300 transition-colors hover:bg-stone-200/70 hover:text-stone-500 dark:text-stone-600 dark:hover:bg-stone-700 dark:hover:text-stone-400 shrink-0"
            >
              <PinOff className="w-3 h-3" />
            </button>
          </div>
        ))}
        {pins.missing.map((pin) => (
          <div
            key={`missing:${pin.type}:${pin.ref}`}
            className="group flex items-center gap-2 pl-2.5 pr-1 py-1 rounded-md hover:bg-stone-50 dark:hover:bg-stone-700/60"
            title={`${pin.type === "file" ? "File" : "Task"} no longer exists — unpin to remove`}
          >
            <FileQuestion className="w-3 h-3 text-stone-300 dark:text-stone-600 shrink-0" />
            <span className="flex-1 text-left truncate text-[12.5px] text-stone-400 dark:text-stone-500 italic">
              {pin.ref.split("/").pop()}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                void (pin.type === "file" ? unpinFile(pin.ref) : unpinTask(pin.ref));
              }}
              title="Unpin"
              className="p-0.5 rounded text-stone-300 transition-colors hover:bg-stone-200/70 hover:text-stone-500 dark:text-stone-600 dark:hover:bg-stone-700 dark:hover:text-stone-400 shrink-0"
            >
              <PinOff className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Chat sidebar                                                          */
/* -------------------------------------------------------------------- */

function dateGroupLabel(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const startOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const today = startOf(now);
  const yesterday = today - 86400000;
  const weekAgo = today - 6 * 86400000;
  if (d.getTime() >= today) return "Today";
  if (d.getTime() >= yesterday) return "Yesterday";
  if (d.getTime() >= weekAgo) return "This week";
  return "Older";
}

function ChatSidebarContent() {
  const setView = useStore((s) => s.setView);
  const startNewChat = useStore((s) => s.startNewChat);
  const loadChat = useStore((s) => s.loadChat);
  const chats = useStore((s) => s.chats);
  const currentChatId = useStore((s) => s.currentChatId);
  const tree = useStore((s) => s.tree);
  const tasks = useStore((s) => s.tasks);
  const renameChat = useStore((s) => s.renameChat);
  const deleteChat = useStore((s) => s.deleteChat);

  const [q, setQ] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return chats;
    return chats.filter((c) => c.title.toLowerCase().includes(needle) || c.preview.toLowerCase().includes(needle));
  }, [chats, q]);

  const groups = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const c of filtered) {
      const label = dateGroupLabel(c.updatedAt);
      const arr = map.get(label);
      if (arr) arr.push(c);
      else map.set(label, [c]);
    }
    const order = ["Today", "Yesterday", "This week", "Older"];
    return order.filter((k) => map.has(k)).map((k) => ({ label: k, items: map.get(k)! }));
  }, [filtered]);

  const todoTasks = useMemo(() => tasks.filter((t) => t.status === "todo").slice(0, 5), [tasks]);

  const projects = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const node of tree) {
      if (node.type === "folder") {
        map.set(node.path, { name: node.name, count: countFiles(node) });
      }
    }
    if (!map.size) {
      for (const t of tasks) {
        const key = t.project ?? "Personal";
        const entry = map.get(key);
        if (entry) entry.count++;
        else map.set(key, { name: key, count: 1 });
      }
    }
    return Array.from(map.entries()).map(([id, v]) => ({ id, ...v }));
  }, [tree, tasks]);

  const openProject = (id: string) => {
    setView("write");
    const store = useStore.getState();
    if (store.expanded[id]) return;
    const parts = id.split("/");
    for (let i = 1; i <= parts.length; i++) {
      const p = parts.slice(0, i).join("/");
      if (!useStore.getState().expanded[p]) useStore.getState().toggleExpand(p);
    }
  };

  const beginRename = (id: string, title: string) => {
    setEditingId(id);
    setDraft(title);
  };
  const commitRename = () => {
    if (editingId && draft.trim()) void renameChat(editingId, draft);
    setEditingId(null);
  };

  return (
    <div className="px-2 space-y-3">
      <div className="space-y-0.5">
        <button
          onClick={() => startNewChat()}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700/60"
        >
          <Plus className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 dark:text-stone-500" />
          <span>New Chat</span>
        </button>
        <button
          onClick={() => setView("today")}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700/60"
        >
          <Sunrise className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          <span>Today&apos;s Stuff</span>
        </button>
      </div>

      <div className="relative">
        <Search className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search chats…"
          className="w-full pl-7 pr-2 py-1 rounded-md border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-700/50 text-[12px] outline-none focus:border-blue-400 focus:bg-white dark:focus:bg-stone-800"
        />
      </div>

      {filtered.length === 0 && q && <p className="text-[11px] text-stone-400 px-2.5">No chats match “{q}”.</p>}

      {groups.map((g) => (
        <div key={g.label}>
          <SectionHeader title={g.label} />
          <div className="space-y-0.5 pt-0.5">
            {g.items.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center gap-1 px-1.5 py-0.5 rounded-md hover:bg-stone-50 dark:hover:bg-stone-700/60 ${
                  currentChatId === c.id ? "bg-stone-100 dark:bg-stone-700/60" : ""
                }`}
              >
                <MessageCircle className="w-3 h-3 text-stone-400 dark:text-stone-500 shrink-0" strokeWidth={1.8} />
                {editingId === c.id ? (
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitRename();
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    className="flex-1 min-w-0 text-[12.5px] bg-white dark:bg-stone-800 border border-blue-300 dark:border-blue-600 rounded px-1 py-0.5 outline-none"
                  />
                ) : (
                  <button
                    onClick={() => void loadChat(c.id)}
                    title={c.preview}
                    className={`flex-1 min-w-0 text-left truncate text-[12.5px] ${
                      currentChatId === c.id ? "text-blue-700 dark:text-blue-300" : "text-stone-600 dark:text-stone-400"
                    }`}
                  >
                    {c.title}
                  </button>
                )}
                <span className="text-[10px] text-stone-300 dark:text-stone-600 shrink-0">
                  {relativeTime(new Date(c.updatedAt).toISOString())}
                </span>
                {editingId !== c.id && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      onClick={() => beginRename(c.id, c.title)}
                      title="Rename"
                      className="p-1 rounded hover:bg-stone-200 dark:hover:bg-stone-600 text-stone-400 hover:text-stone-700"
                    >
                      <PenLine className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => void api.exportChat(c.id).catch(() => {})}
                      title="Export as Markdown"
                      className="p-1 rounded hover:bg-stone-200 dark:hover:bg-stone-600 text-stone-400 hover:text-stone-700"
                    >
                      <FolderOpen className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete “${c.title}”?`)) void deleteChat(c.id);
                      }}
                      title="Delete"
                      className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-stone-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <SectionHeader title="Projects" icon={<FolderOpen className="w-3 h-3" />} />
      <div className="space-y-0.5">
        {projects.map((p) => (
          <button
            key={p.id}
            onClick={() => openProject(p.id)}
            className="w-full flex items-center gap-2 px-2.5 py-1 rounded-md text-[12.5px] text-stone-600 dark:text-stone-400 dark:text-stone-500 hover:bg-stone-50 dark:hover:bg-stone-700/60/60"
          >
            <Folder className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500" strokeWidth={1.8} />
            <span className="flex-1 text-left truncate">{p.name}</span>
            <span className="text-[10px] text-stone-400 dark:text-stone-500">{p.count}</span>
          </button>
        ))}
      </div>

      {todoTasks.length > 0 && (
        <>
          <SectionHeader title="Recent" />
          <div className="space-y-0.5">
            {todoTasks.map((t) => (
              <button
                key={t.id}
                onClick={() => setView("tasks")}
                className="w-full flex items-center gap-2 px-2.5 py-1 rounded-md text-[12px] text-stone-600 dark:text-stone-400 dark:text-stone-500 hover:bg-stone-50 dark:hover:bg-stone-700/60/60"
              >
                <Circle className="w-3 h-3 text-stone-300 dark:text-stone-600 dark:text-stone-400 dark:text-stone-500 shrink-0" strokeWidth={2} />
                <span className="flex-1 text-left truncate">{t.title}</span>
                <span className="text-[10px] text-stone-400 dark:text-stone-500">{relativeTime(t.updated)}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Write sidebar                                                          */
/* -------------------------------------------------------------------- */

function WriteSidebarContent() {
  const [filter, setFilter] = useState("");
  const [creating, setCreating] = useState<"file" | "folder" | null>(null);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="px-2 space-y-0.5 shrink-0">
        <button
          onClick={() => setCreating("file")}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700/60"
        >
          <FilePlus className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />
          <span>New file</span>
        </button>
        <button
          onClick={() => setCreating("folder")}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700/60"
        >
          <FolderPlus className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />
          <span>New folder</span>
        </button>
      </div>

      <div className="px-2 pt-2 shrink-0">
        <SectionHeader title="Workspace" />
      </div>

      {!creating && (
        <div className="px-2 pb-1 shrink-0 relative">
          <Search className="w-3.5 h-3.5 absolute left-[18px] top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
          <input
            value={filter}
            placeholder="Filter…"
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setFilter("");
            }}
            className="w-full pl-7 pr-2 py-1 rounded-md border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-700/50 text-[12px] outline-none focus:border-blue-400 focus:bg-white dark:focus:bg-stone-800"
          />
        </div>
      )}

      <FileTree
        filter={filter}
        creating={creating}
        onCreateDone={(path) => {
          setCreating(null);
          if (path.includes(".")) void useStore.getState().openDoc(path);
        }}
        onCancelCreate={() => setCreating(null)}
      />
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Tasks sidebar                                                          */
/* -------------------------------------------------------------------- */

function TasksSidebarContent() {
  const tasks = useStore((s) => s.tasks);
  const setView = useStore((s) => s.setView);
  const setProjectFilter = useStore((s) => s.setTaskProjectFilter);
  const projects = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) if (t.project) set.add(t.project);
    return ["All", ...Array.from(set).sort()];
  }, [tasks]);
  return (
    <div className="px-2 space-y-3">
      <SectionHeader title="Projects" icon={<Hash className="w-3 h-3" />} />
      <div className="space-y-0.5">
        {projects.map((p) => (
          <button
            key={p}
            onClick={() => {
              setProjectFilter(p === "All" ? null : p);
              setView("tasks");
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1 rounded-md text-[12.5px] text-stone-600 dark:text-stone-400 dark:text-stone-500 hover:bg-stone-50 dark:hover:bg-stone-700/60/60"
          >
            <Folder className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500" />
            <span className="flex-1 text-left">{p}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Helpers                                                                */
/* -------------------------------------------------------------------- */

function SidebarTags({
  tree,
  filter,
  onFilter,
}: {
  tree: TreeNode[];
  filter: string;
  onFilter: (q: string) => void;
}) {
  const openPalette = useStore((s) => s.openPalette);
  const tags = useMemo(() => {
    const map = new Map<string, number>();
    const walk = (nodes: TreeNode[]) => {
      for (const n of nodes) {
        if (n.type === "file") {
          const ext = n.name.includes(".") ? (n.name.split(".").pop() ?? "").toLowerCase() : "note";
          map.set(ext, (map.get(ext) ?? 0) + 1);
        } else if (n.children) walk(n.children);
      }
    };
    walk(tree);
    const needle = filter.trim().toLowerCase();
    return [...map.entries()]
      .filter(([tag]) => !needle || tag.includes(needle))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20);
  }, [tree, filter]);

  return (
    <div className="space-y-1 px-1">
      <p className="px-2 pt-1 text-[11px] font-medium uppercase tracking-wider text-stone-400 dark:text-stone-500">
        Browse by type
      </p>
      <div className="px-1 pb-1">
        <input
          value={filter}
          onChange={(e) => onFilter(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onFilter("")}
          placeholder="Filter tags…"
          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-[11.5px] text-stone-500 outline-none placeholder:text-stone-300 hover:border-stone-200 focus:border-indigo-300 focus:bg-white dark:hover:border-stone-700 dark:focus:bg-stone-800"
        />
      </div>
      <button
        onClick={() => openPalette("search")}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
      >
        <Hash className="h-3.5 w-3.5 text-stone-400" />
        All files
      </button>
      {tags.map(([tag, count]) => (
        <button
          key={tag}
          onClick={() => openPalette("search")}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
          title={`Search .${tag} files`}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-stone-100 text-[9px] font-bold uppercase text-stone-500 dark:bg-stone-700 dark:text-stone-300">
            {tag.slice(0, 2)}
          </span>
          <span className="flex-1 text-left">.{tag}</span>
          <span className="rounded-full bg-stone-100 px-1.5 text-[10px] text-stone-400 dark:bg-stone-700">
            {count}
          </span>
        </button>
      ))}
      {tags.length === 0 && (
        <p className="px-2.5 py-2 text-[12px] text-stone-400">No tags yet — add a note first.</p>
      )}
    </div>
  );
}

function SectionHeader({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 px-2.5 pt-2">
      {icon}
      <span className="text-[11px] font-medium uppercase tracking-wider text-stone-400 dark:text-stone-500">
        {title}
      </span>
    </div>
  );
}

function countFiles(node: TreeNode): number {
  if (node.type === "file") return 1;
  return (node.children ?? []).reduce((sum, c) => sum + countFiles(c), 0);
}
