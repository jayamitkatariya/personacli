import type { TreeNode } from "../../../src/shared/types";

export type FolderArtVariant = "graphite" | "violet" | "blue" | "mint";

const VARIANTS: FolderArtVariant[] = ["graphite", "violet", "blue", "mint"];

export function variantFor(path: string): FolderArtVariant {
  let h = 0;
  for (let i = 0; i < path.length; i++) h = (h * 31 + path.charCodeAt(i)) >>> 0;
  return VARIANTS[h % VARIANTS.length] ?? "blue";
}

export function countFiles(node: TreeNode): number {
  if (node.type === "file") return 1;
  return (node.children ?? []).reduce((sum, c) => sum + countFiles(c), 0);
}

export interface FlatFile {
  node: TreeNode;
  folder: string;
}

export function flattenFiles(nodes: TreeNode[], prefix = ""): FlatFile[] {
  const out: FlatFile[] = [];
  for (const node of nodes) {
    if (node.type === "file") out.push({ node, folder: prefix });
    else if (node.children) out.push(...flattenFiles(node.children, node.path));
  }
  return out;
}

export function topFolders(tree: TreeNode[]): TreeNode[] {
  return tree.filter((n) => n.type === "folder");
}

export function findFolder(tree: TreeNode[], path: string): TreeNode | null {
  for (const node of tree) {
    if (node.path === path && node.type === "folder") return node;
    if (node.children) {
      const hit = findFolder(node.children, path);
      if (hit) return hit;
    }
  }
  return null;
}

export function filesUnder(tree: TreeNode[], folder: string | null): FlatFile[] {
  if (!folder) return flattenFiles(tree);
  const node = findFolder(tree, folder);
  if (!node || !node.children) return [];
  return flattenFiles(node.children, node.path);
}

const EXT_LABEL: Record<string, string> = {
  md: "Markdown",
  markdown: "Markdown",
  txt: "Text",
  pdf: "PDF",
  docx: "Word",
  doc: "Word",
  pptx: "Slides",
  ppt: "Slides",
  csv: "Data",
  json: "Data",
};

export function extOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export function kindLabel(name: string): string {
  return EXT_LABEL[extOf(name)] ?? "Note";
}

export function kindTint(name: string): string {
  const ext = extOf(name);
  if (ext === "pdf") return "bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400";
  if (ext === "doc" || ext === "docx") return "bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400";
  if (ext === "ppt" || ext === "pptx") return "bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400";
  if (ext === "csv" || ext === "json") return "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400";
  return "bg-stone-200/70 text-stone-500 dark:bg-stone-700 dark:text-stone-300";
}

export function formatUpdated(mtime?: number): string {
  if (!mtime) return "—";
  const d = new Date(mtime > 1e12 ? mtime : mtime * 1000);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
