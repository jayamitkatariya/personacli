import { useMemo, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ArrowUpDown, Ellipsis, FileText, LayoutGrid, List } from "lucide-react";
import type { TreeNode } from "../../../../src/shared/types";
import { useStore } from "../../state/store";
import { api } from "../../lib/api";
import { filesUnder, formatUpdated, kindLabel, kindTint, type FlatFile } from "../../lib/kb";

export type SortKey = "modified" | "name";

function sortFiles(files: FlatFile[], sort: SortKey): FlatFile[] {
  const arr = [...files];
  if (sort === "name") arr.sort((a, b) => a.node.name.localeCompare(b.node.name));
  else arr.sort((a, b) => (b.node.mtime ?? 0) - (a.node.mtime ?? 0));
  return arr;
}

function RowMenu({ path }: { path: string }) {
  const openDoc = useStore((s) => s.openDoc);
  const pinFile = useStore((s) => s.pinFile);
  const unpinFile = useStore((s) => s.unpinFile);
  const pinned = useStore((s) => s.pins.files.some((f) => f.path === path));
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          onClick={(e) => e.stopPropagation()}
          title="File actions"
          className="rounded-md p-1.5 text-stone-300 transition-colors hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-700 dark:hover:text-stone-200"
        >
          <Ellipsis className="h-4 w-4" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          onClick={(e) => e.stopPropagation()}
          className="min-w-[170px] rounded-xl border border-stone-200/80 bg-white p-1 text-[13px] shadow-xl shadow-stone-900/5 z-50 dark:bg-stone-800 dark:border-stone-700"
        >
          {(
            [
              { label: "Open", fn: () => void openDoc(path) },
              pinned
                ? { label: "Unpin", fn: () => void unpinFile(path) }
                : { label: "Pin to pinboard", fn: () => void pinFile(path) },
              {
                label: "Duplicate",
                fn: () =>
                  void api.duplicateEntry(path).then(() => useStore.getState().refreshTree()),
              },
            ] as const
          ).map((item) => (
            <DropdownMenu.Item
              key={item.label}
              onSelect={() => item.fn()}
              className="cursor-pointer rounded-lg px-2.5 py-1.5 text-stone-700 outline-none hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700/60"
            >
              {item.label}
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator className="my-1 h-px bg-stone-100 dark:bg-stone-700" />
          <DropdownMenu.Item
            onSelect={() => {
              const name = path.split("/").pop() ?? path;
              if (confirm(`Delete "${name}"?`)) {
                void api.deleteEntry(path).then(() => {
                  useStore.getState().closeDoc(path);
                  useStore.getState().refreshTree();
                });
              }
            }}
            className="cursor-pointer rounded-lg px-2.5 py-1.5 text-red-600 outline-none hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export default function FilesTable({ tree, folder }: { tree: TreeNode[]; folder?: string | null }) {
  const openDoc = useStore((s) => s.openDoc);
  const [sort, setSort] = useState<SortKey>("modified");
  const [density, setDensity] = useState<"list" | "grid">("list");

  const files = useMemo(() => sortFiles(filesUnder(tree, folder ?? null), sort), [tree, folder, sort]);

  const open = (path: string) => {
    void openDoc(path);
  };

  return (
    <section>
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-stone-900 dark:text-stone-100">Files</h2>
          <p className="mt-0.5 text-[12.5px] text-stone-400 dark:text-stone-500">Your recent files and documents</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSort(sort === "modified" ? "name" : "modified")}
            title={sort === "modified" ? "Sorted by last modified — click for name" : "Sorted by name — click for modified"}
            className="kb-press flex items-center gap-1.5 rounded-full border border-stone-200/80 bg-white px-3 py-1.5 text-[12px] font-medium text-stone-600 shadow-sm hover:border-stone-300 dark:bg-stone-800 dark:border-stone-700 dark:text-stone-300"
          >
            {sort === "modified" ? "Last modified" : "Name"}
            <ArrowUpDown className="h-3 w-3 text-stone-400" />
          </button>
          <button
            onClick={() => setDensity(density === "list" ? "grid" : "list")}
            title={density === "list" ? "Switch to grid" : "Switch to list"}
            className="kb-press rounded-full border border-stone-200/80 bg-white p-2 text-stone-500 shadow-sm hover:border-stone-300 hover:text-stone-700 dark:bg-stone-800 dark:border-stone-700 dark:text-stone-400"
          >
            {density === "list" ? <List className="h-3.5 w-3.5" /> : <LayoutGrid className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {files.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed border-stone-200 bg-white/60 px-6 py-10 text-center text-[13px] text-stone-400 dark:bg-stone-800/40 dark:border-stone-700 dark:text-stone-500">
          No files here yet — create one with the + button above.
        </div>
      ) : density === "list" ? (
        <div className="mt-3 overflow-hidden rounded-2xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:bg-stone-800 dark:border-stone-700/60">
          <div className="grid grid-cols-[1fr_170px_130px_36px] items-center gap-3 border-b border-stone-100 px-4 py-2.5 text-[11.5px] font-medium text-stone-400 dark:border-stone-700/60 dark:text-stone-500">
            <span>Name</span>
            <span>Location</span>
            <span>Updated</span>
            <span />
          </div>
          {files.map(({ node }) => (
            <div
              key={node.path}
              onClick={() => open(node.path)}
              className="group grid cursor-pointer grid-cols-[1fr_170px_130px_36px] items-center gap-3 border-b border-stone-50 px-4 py-2.5 last:border-0 transition-colors hover:bg-stone-50/80 dark:border-stone-700/40 dark:hover:bg-stone-700/30"
              title={node.path}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${kindTint(node.name)}`}>
                  <FileText className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium text-stone-800 dark:text-stone-200">
                    {node.name}
                  </span>
                  <span className="block text-[11px] text-stone-400 dark:text-stone-500">
                    {kindLabel(node.name)}
                  </span>
                </span>
              </span>
              <span className="min-w-0 truncate text-[12px] text-stone-400 dark:text-stone-500">
                {node.path.includes("/") ? node.path.split("/").slice(0, -1).join(" / ") : "Notes"}
              </span>
              <span className="text-[12px] text-stone-500 dark:text-stone-400">{formatUpdated(node.mtime)}</span>
              <span className="flex justify-end">
                <RowMenu path={node.path} />
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {files.map(({ node }) => (
            <button
              key={node.path}
              onClick={() => open(node.path)}
              title={node.path}
              className="kb-lift rounded-2xl border border-stone-200/70 bg-white p-3 text-left dark:bg-stone-800 dark:border-stone-700/60"
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${kindTint(node.name)}`}>
                <FileText className="h-4 w-4" strokeWidth={2} />
              </span>
              <span className="mt-2 block truncate text-[13px] font-medium text-stone-800 dark:text-stone-200">
                {node.name}
              </span>
              <span className="mt-0.5 block text-[11.5px] text-stone-400 dark:text-stone-500">
                {formatUpdated(node.mtime)}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
