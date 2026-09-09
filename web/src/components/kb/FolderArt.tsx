import type { FolderArtVariant } from "../../lib/kb";

const BODY: Record<FolderArtVariant, string> = {
  graphite: "linear-gradient(160deg, #3f3d3b 0%, #262524 55%, #1c1b1a 100%)",
  violet: "linear-gradient(160deg, #a99bff 0%, #7d68f0 55%, #6a54e8 100%)",
  blue: "linear-gradient(160deg, #9cc8ff 0%, #5f9ff2 55%, #4a86e8 100%)",
  mint: "linear-gradient(160deg, #a5efce 0%, #6fdcab 55%, #54cf9c 100%)",
};

const BACK: Record<FolderArtVariant, string> = {
  graphite: "linear-gradient(160deg, #555250 0%, #353332 100%)",
  violet: "linear-gradient(160deg, #bfb3ff 0%, #8d7bf5 100%)",
  blue: "linear-gradient(160deg, #b5d6ff 0%, #74aef5 100%)",
  mint: "linear-gradient(160deg, #bdf5da 0%, #86e5ba 100%)",
};

export default function FolderArt({
  variant,
  starred,
}: {
  variant: FolderArtVariant;
  starred?: boolean;
}) {
  return (
    <div className="relative h-28 select-none" aria-hidden="true">
      {starred && (
        <span className="absolute right-1 top-0 z-20 text-[15px] leading-none text-indigo-600 drop-shadow-sm">
          ★
        </span>
      )}
      <div
        className="absolute bottom-2 left-1/2 z-10 h-[64px] w-[86%] -translate-x-1/2 rounded-t-lg rounded-b-md"
        style={{ background: BACK[variant], clipPath: "polygon(0 12%, 32% 12%, 40% 0, 100% 0, 100% 100%, 0 100%)" }}
      />
      <div
        className="absolute bottom-0 left-1/2 z-10 h-[68px] w-[86%] -translate-x-1/2 rounded-lg shadow-[0_10px_20px_-10px_rgba(0,0,0,0.35)]"
        style={{ background: BODY[variant] }}
      >
        <div className="absolute inset-x-3 top-2 h-px bg-white/40 rounded-full" />
      </div>
    </div>
  );
}
