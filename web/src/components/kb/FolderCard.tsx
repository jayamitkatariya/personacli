import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Ellipsis, Star } from "lucide-react";
import type { TreeNode } from "../../../../src/shared/types";
import { useStore } from "../../state/store";
import { api } from "../../lib/api";
import FolderArt from "./FolderArt";
import { countFiles, variantFor } from "../../lib/kb";

export default function FolderCard({
  folder,
  active,
  onOpen,
}: {
  folder: TreeNode;
  active?: boolean;
  onOpen: (path: string) => void;
}) {
  const pins = useStore((s) => s.pins.files);
  const pinnedPaths = new Set(pins.map((f) => f.path));
  const childrenPaths = new Set<string>();
  const collect = (n: TreeNode) => {
    childrenPaths.add(n.path);
    (n.children ?? []).forEach(collect);
  };
  collect(folder);
  const starred = [...pinnedPaths].some((p) => p === folder.path || childrenPaths.has(p) || p.startsWith(folder.path + "/"));
  const [menuOpen, setMenuOpen] = useState(false);
  const files = countFiles(folder);
  const variant = variantFor(folder.path);

  const act = (fn: () => void) => () => {
    setMenuOpen(false);
    fn();
  };

  return (
    <div
      className={`kb-lift group relative flex w-full cursor-pointer flex-col rounded-2xl border bg-white p-3 text-left dark:bg-stone-800 ${
        active
          ? "border-indigo-400 ring-2 ring-indigo-100 dark:border-indigo-500 dark:ring-indigo-950"
          : "border-stone-200/70 dark:border-stone-700/60"
      }`}
      onClick={() => onOpen(folder.path)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen(folder.path);
      }}
    >
      <div className="rounded-xl bg-stone-50/80 px-2 pt-2 pb-1 dark:bg-stone-900/40">
        <FolderArt variant={variant} starred={starred} />
      </div>
      <div className="flex items-end justify-between px-1 pt-2.5 pb-0.5">
        <div className="min-w-0">
          <div className="truncate text-[13.5px] font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            {folder.name}
          </div>
          <div className="mt-0.5 text-[11.5px] text-stone-400 dark:text-stone-500">
            {files} {files === 1 ? "File" : "Files"}
          </div>
        </div>
        <DropdownMenu.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenu.Trigger asChild>
            <button
              onClick={(e) => e.stopPropagation()}
              title="Folder actions"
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
              <DropdownMenu.Item
                onSelect={act(() => onOpen(folder.path))}
                className="cursor-pointer rounded-lg px-2.5 py-1.5 text-stone-700 outline-none hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700/60"
              >
                Open folder
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={act(() => {
                  const name = prompt("Rename folder to:", folder.name);
                  if (name && name !== folder.name) {
                    void api
                      .renameEntry(folder.path, name)
                      .then((r) => {
                        useStore.getState().retargetDocs(folder.path, r.path);
                        onOpen(r.path);
                        return useStore.getState().refreshTree();
                      })
                      .catch((e) => alert((e as Error).message));
                  }
                })}
                className="cursor-pointer rounded-lg px-2.5 py-1.5 text-stone-700 outline-none hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700/60"
              >
                Rename
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={act(() => {
                  void api
                    .duplicateEntry(folder.path)
                    .then(() => useStore.getState().refreshTree())
                    .catch((e) => alert((e as Error).message));
                })}
                className="cursor-pointer rounded-lg px-2.5 py-1.5 text-stone-700 outline-none hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700/60"
              >
                Duplicate
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={act(() => {
                  const store = useStore.getState();
                  if (starred) {
                    for (const p of pinnedPaths) {
                      if (p === folder.path || p.startsWith(folder.path + "/")) void store.unpinFile(p);
                    }
                  } else {
                    const first: TreeNode | undefined = (function find(n: TreeNode): TreeNode | undefined {
                      if (n.type === "file") return n;
                      for (const c of n.children ?? []) {
                        const hit = find(c);
                        if (hit) return hit;
                      }
                      return undefined;
                    })(folder);
                    if (first) void store.pinFile(first.path);
                    else alert("Add a file to this folder first, then star it.");
                  }
                })}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-stone-700 outline-none hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700/60"
              >
                <Star className={`h-3.5 w-3.5 ${starred ? "fill-amber-400 text-amber-400" : "text-stone-400"}`} />
                {starred ? "Unstar" : "Star"}
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-stone-100 dark:bg-stone-700" />
              <DropdownMenu.Item
                onSelect={act(() => {
                  if (confirm(`Delete "${folder.name}" and everything inside?`)) {
                    void api.deleteEntry(folder.path).then(() => {
                      const store = useStore.getState();
                      store.closeDocsUnder(folder.path);
                      store.refreshTree();
                    });
                  }
                })}
                className="cursor-pointer rounded-lg px-2.5 py-1.5 text-red-600 outline-none hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                Delete
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </div>
  );
}
