import { useMemo, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ArrowRight, Plus, Search } from "lucide-react";
import type { TreeNode } from "../../../../src/shared/types";
import { useStore } from "../../state/store";
import { api } from "../../lib/api";
import FolderCard from "./FolderCard";
import FilesTable from "./FilesTable";
import { countFiles, findFolder, topFolders } from "../../lib/kb";

/**
 * The Write view's home state: folder cards + files table in the screenshot's
 * language. Selecting a card drills into that folder; selecting a file opens
 * it in the editor. No new app section — this lives inside Write.
 */
export default function FolderBrowser() {
  const tree = useStore((s) => s.tree);
  const settings = useStore((s) => s.settings);
  const openPalette = useStore((s) => s.openPalette);
  const refreshTree = useStore((s) => s.refreshTree);
  const [folder, setFolder] = useState<string | null>(null);

  const folders = useMemo(() => topFolders(tree), [tree]);
  const active = folder ? findFolder(tree, folder) : null;
  const effective = folder && !active ? null : folder;
  const current = effective ? findFolder(tree, effective) : null;

  const workspaceName = useMemo(() => {
    const parts = (settings?.workspace ?? "").split("/").filter(Boolean);
    return parts.length ? (parts[parts.length - 1] ?? "Notes") : "Notes";
  }, [settings?.workspace]);

  const title = current ? current.name : workspaceName;
  const subtitle = current
    ? `${countFiles(current)} files in this folder`
    : "Organize and access your knowledge";

  const visible = useMemo(() => {
    if (!current?.children) return folders;
    const subs = current.children.filter((c: TreeNode) => c.type === "folder");
    return subs.length ? subs : folders;
  }, [current, folders]);

  const create = (type: "file" | "folder") => {
    const base = effective ? `${effective}/` : "";
    const name = prompt(
      type === "file" ? "New file name:" : "New folder name:",
      type === "file" ? "Untitled.md" : "New folder",
    );
    if (!name) return;
    const finalName = type === "file" && !name.includes(".") ? `${name}.md` : name;
    void api
      .createEntry(base + finalName, type)
      .then((r) => {
        void refreshTree();
        if (type === "file") void useStore.getState().openDoc(r.path);
        else setFolder(r.path);
      })
      .catch((e) => alert((e as Error).message));
  };

  return (
    <div className="h-full overflow-y-auto bg-[#FAFAF8] dark:bg-stone-950">
      <div className="mx-auto max-w-[1080px] px-6 pb-16 pt-4">
        <header className="flex items-center gap-2">
          <button
            onClick={() => setFolder(null)}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[16px] font-semibold tracking-tight text-stone-900 transition-colors hover:bg-stone-100 dark:text-stone-100 dark:hover:bg-stone-800"
            title={effective ? "Back to everything" : "Current collection"}
          >
            {title}
            <span className="text-stone-300 dark:text-stone-600">▾</span>
          </button>
          <div className="flex-1" />
          <button
            onClick={() => openPalette("search")}
            title="Search (⌘K)"
            className="kb-press flex h-9 w-9 items-center justify-center rounded-full border border-stone-200/80 bg-white text-stone-500 shadow-sm hover:border-stone-300 hover:text-stone-700 dark:bg-stone-800 dark:border-stone-700 dark:text-stone-400"
          >
            <Search className="h-4 w-4" strokeWidth={2} />
          </button>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                title="Create new"
                className="kb-press flex h-9 w-9 items-center justify-center rounded-full bg-stone-900 text-white shadow-md dark:bg-white dark:text-stone-900"
              >
                <Plus className="h-4 w-4" strokeWidth={2.4} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                className="min-w-[180px] rounded-xl border border-stone-200/80 bg-white p-1 text-[13px] shadow-xl shadow-stone-900/5 z-50 dark:bg-stone-800 dark:border-stone-700"
              >
                <DropdownMenu.Item
                  onSelect={() => create("file")}
                  className="cursor-pointer rounded-lg px-2.5 py-2 text-stone-700 outline-none hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700/60"
                >
                  New note
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => create("folder")}
                  className="cursor-pointer rounded-lg px-2.5 py-2 text-stone-700 outline-none hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700/60"
                >
                  New folder
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => {
                    useStore.getState().setView("tasks");
                    useStore.getState().focusTaskComposer();
                  }}
                  className="cursor-pointer rounded-lg px-2.5 py-2 text-stone-700 outline-none hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700/60"
                >
                  New task
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </header>

        <section className="mt-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-[20px] font-semibold tracking-tight text-stone-900 dark:text-stone-100">Folders</h2>
              <p className="mt-0.5 text-[12.5px] text-stone-400 dark:text-stone-500">{subtitle}</p>
            </div>
            {effective && (
              <button
                onClick={() => setFolder(null)}
                className="kb-press flex items-center gap-1.5 rounded-full border border-stone-200/80 bg-white px-3.5 py-1.5 text-[12px] font-medium text-stone-600 shadow-sm hover:border-stone-300 hover:text-stone-900 dark:bg-stone-800 dark:border-stone-700 dark:text-stone-300"
              >
                View all <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {visible.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-stone-200 bg-white/70 p-8 text-center dark:bg-stone-800/40 dark:border-stone-700">
              <p className="text-[14px] font-medium text-stone-600 dark:text-stone-300">This space is empty.</p>
              <p className="mt-1 text-[12.5px] text-stone-400">Create a folder to start organizing your knowledge.</p>
              <button
                onClick={() => create("folder")}
                className="mt-4 rounded-full bg-stone-900 px-4 py-2 text-[12.5px] font-medium text-white hover:bg-stone-700 dark:bg-white dark:text-stone-900"
              >
                New folder
              </button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {visible.map((f) => (
                <FolderCard key={f.path} folder={f} active={effective === f.path} onOpen={setFolder} />
              ))}
            </div>
          )}
        </section>

        <div className="mt-8">
          <FilesTable tree={tree} folder={effective} />
        </div>
      </div>
    </div>
  );
}
