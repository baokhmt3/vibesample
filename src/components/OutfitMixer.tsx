"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useDraggable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import Image from "next/image";
import {
  Bookmark,
  Check,
  Crown,
  Footprints,
  ImageUp,
  Layers,
  Loader2,
  RefreshCcw,
  Shirt,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";

type Category = "Top" | "Bottom" | "Outerwear" | "Shoes" | "Accessory";

type Garment = {
  id: string;
  name: string;
  category: Category;
  tone: "Ivory" | "Ink" | "Taupe" | "Stone" | "Sand" | "Espresso";
  color: string; // hex
  tag: string;
};

type DragData =
  | { type: "garment"; garmentId: string; fromCategory: Category }
  | { type: "uploaded"; imageUrl: string; targetCategory: Category };

type UploadedPiece = {
  id: string;
  category: Category;
  name: string;
  imageUrl: string; // png with transparent bg
};

const CATEGORIES: Array<{ key: Category; icon: React.ReactNode }> = [
  { key: "Top", icon: <Shirt className="h-4 w-4" /> },
  { key: "Bottom", icon: <Layers className="h-4 w-4" /> },
  { key: "Outerwear", icon: <Sparkles className="h-4 w-4" /> },
  { key: "Shoes", icon: <Footprints className="h-4 w-4" /> },
  { key: "Accessory", icon: <Crown className="h-4 w-4" /> },
];

const GARMENTS: Garment[] = [
  {
    id: "top-silk-cami",
    name: "Silk Cami",
    category: "Top",
    tone: "Ivory",
    color: "#f6f1e8",
    tag: "liquid sheen",
  },
  {
    id: "top-structured-tee",
    name: "Structured Tee",
    category: "Top",
    tone: "Stone",
    color: "#d8d2c9",
    tag: "clean lines",
  },
  {
    id: "top-knit-turtleneck",
    name: "Fine Knit Turtleneck",
    category: "Top",
    tone: "Ink",
    color: "#111827",
    tag: "soft drape",
  },
  {
    id: "bottom-tailored-trouser",
    name: "Tailored Trouser",
    category: "Bottom",
    tone: "Espresso",
    color: "#2b2320",
    tag: "sharp crease",
  },
  {
    id: "bottom-satin-midi",
    name: "Satin Midi Skirt",
    category: "Bottom",
    tone: "Sand",
    color: "#d6c1a6",
    tag: "movement",
  },
  {
    id: "bottom-denim-straight",
    name: "Straight Denim",
    category: "Bottom",
    tone: "Ink",
    color: "#0f172a",
    tag: "minimal wash",
  },
  {
    id: "outer-trench",
    name: "Belted Trench",
    category: "Outerwear",
    tone: "Taupe",
    color: "#a78b6b",
    tag: "cinched",
  },
  {
    id: "outer-blazer",
    name: "Wool Blazer",
    category: "Outerwear",
    tone: "Ink",
    color: "#0b0b0c",
    tag: "atelier",
  },
  {
    id: "outer-coat",
    name: "Wrap Coat",
    category: "Outerwear",
    tone: "Stone",
    color: "#c9c1b6",
    tag: "warm weight",
  },
  {
    id: "shoes-loafer",
    name: "Leather Loafer",
    category: "Shoes",
    tone: "Espresso",
    color: "#241b18",
    tag: "polished",
  },
  {
    id: "shoes-heel",
    name: "Sculptural Heel",
    category: "Shoes",
    tone: "Ink",
    color: "#111827",
    tag: "evening",
  },
  {
    id: "shoes-sneaker",
    name: "Minimal Sneaker",
    category: "Shoes",
    tone: "Ivory",
    color: "#f2ede5",
    tag: "off-duty",
  },
  {
    id: "acc-gold-hoops",
    name: "Gold Hoops",
    category: "Accessory",
    tone: "Sand",
    color: "#d6b47a",
    tag: "glow",
  },
  {
    id: "acc-scarf",
    name: "Silk Scarf",
    category: "Accessory",
    tone: "Taupe",
    color: "#b89b79",
    tag: "knot",
  },
  {
    id: "acc-bag",
    name: "Mini Bag",
    category: "Accessory",
    tone: "Ink",
    color: "#0f172a",
    tag: "compact",
  },
];

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function GarmentSwatch({ color }: { color: string }) {
  return (
    <span
      className="h-4 w-4 rounded-full ring-1 ring-border/70"
      style={{ background: color }}
      aria-hidden="true"
    />
  );
}

function IconButton({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-4 py-2 text-sm text-foreground/90 shadow-[0_1px_0_rgba(255,255,255,0.6)] backdrop-blur transition hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      {children}
      <span className="font-medium">{label}</span>
    </button>
  );
}

function formatLookName(selected: Record<Category, Garment | null>) {
  const parts = (Object.keys(selected) as Category[])
    .map((k) => selected[k]?.tone)
    .filter(Boolean);
  if (parts.length === 0) return "Untitled Look";
  return `${parts.slice(0, 3).join(" · ")}${parts.length > 3 ? " · …" : ""}`;
}

function DraggableGarmentCard({
  garment,
  selectedId,
  onPick,
}: {
  garment: Garment;
  selectedId: string | null;
  onPick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `garment:${garment.id}`,
      data: { type: "garment", garmentId: garment.id, fromCategory: garment.category } satisfies DragData,
    });

  const style = {
    transform: transform ? CSS.Translate.toString(transform) : undefined,
  } as const;

  const isSelected = selectedId === garment.id;

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onPick}
      style={style}
      className={cn(
        "group relative touch-none select-none overflow-hidden rounded-2xl border bg-surface/60 p-4 text-left transition",
        isSelected
          ? "border-accent/60 shadow-[0_0_0_2px_color-mix(in_oklab,var(--accent)_28%,transparent)]"
          : "border-border hover:bg-surface",
        isDragging ? "opacity-40" : "",
      )}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <GarmentSwatch color={garment.color} />
            <p className="text-sm font-semibold tracking-tight">{garment.name}</p>
          </div>
          <p className="mt-1 text-xs text-foreground/55">
            {garment.tone} · {garment.tag}
          </p>
        </div>
        <AnimatePresence initial={false}>
          {isSelected ? (
            <motion.span
              key="check"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-background"
              aria-label="Selected"
            >
              <Check className="h-4 w-4" />
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 opacity-0 transition group-hover:opacity-100"
        style={{
          background:
            "linear-gradient(to top, color-mix(in oklab, var(--foreground) 6%, transparent), transparent)",
        }}
      />
    </button>
  );
}

function DroppableLookFrame({
  children,
  isActive,
}: {
  children: React.ReactNode;
  isActive: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: "drop:lookframe",
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative aspect-[3/4] w-full overflow-hidden rounded-[2rem] border border-border bg-background shadow-[0_18px_50px_rgba(0,0,0,0.10)]",
        isActive ? "ring-2 ring-accent/35" : "",
        isOver ? "ring-2 ring-accent/55" : "",
      )}
    >
      {children}
      <AnimatePresence>
        {isOver ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 grid place-items-center"
          >
            <div className="rounded-full border border-border bg-surface/70 px-4 py-2 text-xs font-semibold tracking-[0.18em] text-foreground/70 backdrop-blur">
              DROP TO APPLY
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function OutfitMixer() {
  const [activeCategory, setActiveCategory] = useState<Category>("Top");
  const [selected, setSelected] = useState<Record<Category, Garment | null>>({
    Top: GARMENTS.find((g) => g.id === "top-silk-cami") ?? null,
    Bottom: GARMENTS.find((g) => g.id === "bottom-satin-midi") ?? null,
    Outerwear: GARMENTS.find((g) => g.id === "outer-trench") ?? null,
    Shoes: GARMENTS.find((g) => g.id === "shoes-loafer") ?? null,
    Accessory: GARMENTS.find((g) => g.id === "acc-gold-hoops") ?? null,
  });
  const [savedCount, setSavedCount] = useState(0);
  const [activeDragGarmentId, setActiveDragGarmentId] = useState<string | null>(
    null,
  );
  const [uploaded, setUploaded] = useState<Record<Category, UploadedPiece | null>>(
    {
      Top: null,
      Bottom: null,
      Outerwear: null,
      Shoes: null,
      Accessory: null,
    },
  );
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [removeBgError, setRemoveBgError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  const filtered = useMemo(
    () => GARMENTS.filter((g) => g.category === activeCategory),
    [activeCategory],
  );

  const lookName = formatLookName(selected);

  function pick(category: Category, garment: Garment) {
    setSelected((prev) => ({ ...prev, [category]: garment }));
  }

  function randomize() {
    const next: Record<Category, Garment | null> = { ...selected };
    for (const category of CATEGORIES.map((c) => c.key)) {
      const list = GARMENTS.filter((g) => g.category === category);
      next[category] = list[Math.floor(Math.random() * list.length)] ?? null;
    }
    setSelected(next);
  }

  function clear(category: Category) {
    setSelected((prev) => ({ ...prev, [category]: null }));
    setUploaded((prev) => ({ ...prev, [category]: null }));
  }

  const activeGarment = useMemo(
    () => (activeDragGarmentId ? GARMENTS.find((g) => g.id === activeDragGarmentId) ?? null : null),
    [activeDragGarmentId],
  );

  async function onUploadFile(file: File) {
    setRemoveBgError(null);
    setIsRemovingBg(true);
    try {
      const form = new FormData();
      form.set("image_file", file, file.name);

      const resp = await fetch("/api/remove-bg", {
        method: "POST",
        body: form,
      });

      const json = (await resp.json()) as
        | { mime: string; base64: string }
        | { error: string; details?: string };

      if (!resp.ok || "error" in json) {
        if ("error" in json) {
          const msg = json.details ? `${json.error}: ${json.details}` : json.error;
          throw new Error(msg);
        }
        throw new Error("remove.bg failed");
      }

      const dataUrl = `data:${json.mime};base64,${json.base64}`;
      const id = `upl:${activeCategory}:${Date.now()}`;
      setUploaded((prev) => ({
        ...prev,
        [activeCategory]: {
          id,
          category: activeCategory,
          name: file.name.replace(/\.[^/.]+$/, ""),
          imageUrl: dataUrl,
        },
      }));
    } catch (e) {
      setRemoveBgError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setIsRemovingBg(false);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={(evt) => {
        const data = evt.active.data.current as DragData | undefined;
        if (data?.type === "garment") setActiveDragGarmentId(data.garmentId);
      }}
      onDragCancel={() => setActiveDragGarmentId(null)}
      onDragEnd={(evt) => {
        const data = evt.active.data.current as DragData | undefined;
        setActiveDragGarmentId(null);

        if (!evt.over) return;
        if (evt.over.id !== "drop:lookframe") return;
        if (!data) return;

        if (data.type === "garment") {
          const garment = GARMENTS.find((g) => g.id === data.garmentId);
          if (!garment) return;
          pick(garment.category, garment);
          setActiveCategory(garment.category);
        }
      }}
    >
      <section className="w-full">
        <div className="mx-auto w-full max-w-6xl px-6 pb-20 pt-8 md:px-10">
          <div className="grid gap-6 md:grid-cols-[1.1fr_1.3fr]">
          <div className="rounded-3xl border border-border bg-surface/70 p-5 shadow-[var(--shadow)] backdrop-blur">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-foreground/50">
                  VIRTUAL OUTFIT MIXER
                </p>
                <h2 className="mt-2 font-[var(--font-display)] text-2xl font-semibold tracking-tight md:text-3xl">
                  Compose a look in layers.
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-foreground/60">
                  Tap a category, pick a piece, and watch the silhouette update
                  with subtle motion—like a fitting room, minus the mirror.
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <div className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground/70">
                  Saved{" "}
                  <span className="font-semibold text-foreground">{savedCount}</span>
                </div>
                <div className="text-[11px] text-foreground/45">
                  {lookName}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <IconButton
                label="Randomize"
                onClick={randomize}
              >
                <RefreshCcw className="h-4 w-4" />
              </IconButton>
              <IconButton
                label="Save look"
                onClick={() => setSavedCount((n) => n + 1)}
              >
                <Bookmark className="h-4 w-4" />
              </IconButton>
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-gradient-to-b from-muted/40 to-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-[0.18em] text-foreground/50">
                  CATEGORIES
                </p>
                <div className="text-xs text-foreground/55">
                  {activeCategory}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {CATEGORIES.map(({ key, icon }) => {
                  const isActive = key === activeCategory;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveCategory(key)}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                        isActive
                          ? "border-transparent bg-foreground text-background"
                          : "border-border bg-surface/60 text-foreground/75 hover:bg-surface",
                      )}
                    >
                      <span className={cn("opacity-90", isActive && "opacity-100")}>
                        {icon}
                      </span>
                      <span className="font-medium">{key}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-border bg-surface/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-[0.18em] text-foreground/50">
                    UPLOAD (REMOVE.BG)
                  </p>
                  <p className="mt-1 text-xs text-foreground/55">
                    Upload your garment image. Background is removed automatically.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background/40 px-4 py-2 text-sm font-medium text-foreground/80 transition hover:bg-background/60 focus-within:ring-2 focus-within:ring-accent/40">
                  {isRemovingBg ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImageUp className="h-4 w-4" />
                  )}
                  <span>{isRemovingBg ? "Processing…" : "Choose image"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={isRemovingBg}
                    onChange={(e) => {
                      const f = e.currentTarget.files?.[0];
                      if (f) void onUploadFile(f);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>

              {removeBgError ? (
                <p className="mt-3 text-xs text-red-600 dark:text-red-400">
                  {removeBgError}
                </p>
              ) : null}

              {uploaded[activeCategory] ? (
                <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-background/40 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-foreground/70">
                      Ready in {activeCategory}
                    </p>
                    <button
                      type="button"
                      onClick={() => setUploaded((p) => ({ ...p, [activeCategory]: null }))}
                      className="rounded-full border border-border bg-surface/60 px-3 py-1 text-xs font-medium text-foreground/70 transition hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="mt-3 grid place-items-center rounded-xl border border-border bg-surface/30 p-4">
                    <Image
                      alt={uploaded[activeCategory]?.name ?? "Uploaded garment"}
                      src={uploaded[activeCategory]!.imageUrl}
                      width={520}
                      height={520}
                      unoptimized
                      className="max-h-40 w-auto"
                    />
                  </div>
                  <p className="mt-3 text-xs text-foreground/45">
                    Tip: drag & drop onto the preview to apply.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold tracking-[0.18em] text-foreground/50">
                  PIECES
                </p>
                <p className="text-xs text-foreground/55">{filtered.length} options</p>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {filtered.map((g) => {
                  return (
                    <DraggableGarmentCard
                      key={g.id}
                      garment={g}
                      selectedId={selected[g.category]?.id ?? null}
                      onPick={() => pick(g.category, g)}
                    />
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-foreground/45">
                Drag a piece and drop it onto the look preview to apply.
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-surface/50 p-5 shadow-[var(--shadow)] backdrop-blur">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-foreground/50">
                  LOOK PREVIEW
                </p>
                <h3 className="mt-2 font-[var(--font-display)] text-2xl font-semibold tracking-tight md:text-3xl">
                  {lookName}
                </h3>
                <p className="mt-2 text-sm text-foreground/60">
                  Layer order is automatic. Clear any category to explore negative
                  space.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
              <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-muted/40 to-surface p-6">
                <div className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(800px_400px_at_70%_20%,color-mix(in_oklab,var(--accent)_20%,transparent),transparent_60%)]" />

                <div className="relative mx-auto w-full max-w-sm">
                  <DroppableLookFrame isActive={!!activeGarment}>
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-foreground/[0.03]" />

                    <motion.div
                      className="absolute left-1/2 top-[10%] h-[78%] w-[60%] -translate-x-1/2 rounded-[999px] border border-border/70 bg-muted/60"
                      initial={false}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.35 }}
                      aria-hidden="true"
                    />

                    <Layer
                      label="Outerwear"
                      color={selected.Outerwear?.color ?? null}
                      y="22%"
                      h="30%"
                      w="66%"
                    />
                    <Layer
                      label="Top"
                      color={selected.Top?.color ?? null}
                      y="28%"
                      h="26%"
                      w="56%"
                    />
                    <Layer
                      label="Bottom"
                      color={selected.Bottom?.color ?? null}
                      y="52%"
                      h="32%"
                      w="54%"
                    />
                    <Layer
                      label="Shoes"
                      color={selected.Shoes?.color ?? null}
                      y="82%"
                      h="10%"
                      w="46%"
                      radius="18px"
                    />
                    <Layer
                      label="Accessory"
                      color={selected.Accessory?.color ?? null}
                      y="18%"
                      h="8%"
                      w="40%"
                      radius="999px"
                      accent
                    />

                    <ImageLayer
                      label="Outerwear"
                      imageUrl={uploaded.Outerwear?.imageUrl ?? null}
                      y="18%"
                      h="36%"
                      w="72%"
                    />
                    <ImageLayer
                      label="Top"
                      imageUrl={uploaded.Top?.imageUrl ?? null}
                      y="24%"
                      h="32%"
                      w="60%"
                    />
                    <ImageLayer
                      label="Bottom"
                      imageUrl={uploaded.Bottom?.imageUrl ?? null}
                      y="50%"
                      h="36%"
                      w="62%"
                    />
                    <ImageLayer
                      label="Shoes"
                      imageUrl={uploaded.Shoes?.imageUrl ?? null}
                      y="80%"
                      h="14%"
                      w="56%"
                    />
                    <ImageLayer
                      label="Accessory"
                      imageUrl={uploaded.Accessory?.imageUrl ?? null}
                      y="12%"
                      h="16%"
                      w="52%"
                    />
                  </DroppableLookFrame>

                  <div className="mt-4 flex items-center justify-between text-xs text-foreground/55">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-2 w-2 rounded-full bg-accent" />
                      <span>Muted accent</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShuffleHint />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-surface/60 p-5">
                <p className="text-xs font-semibold tracking-[0.18em] text-foreground/50">
                  SELECTED
                </p>
                <div className="mt-3 space-y-2">
                  {CATEGORIES.map(({ key }) => {
                    const g = selected[key];
                    const upl = uploaded[key];
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between rounded-2xl border border-border bg-background/40 p-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground/60">
                            {key.toUpperCase()}
                          </p>
                          <div className="mt-1 flex items-center gap-2">
                            {upl ? (
                              <span className="h-4 w-4 overflow-hidden rounded-full ring-1 ring-border/70">
                                <Image
                                  alt=""
                                  src={upl.imageUrl}
                                  width={32}
                                  height={32}
                                  unoptimized
                                  className="h-full w-full object-cover"
                                />
                              </span>
                            ) : g ? (
                              <GarmentSwatch color={g.color} />
                            ) : null}
                            <p className="truncate text-sm font-medium">
                              {upl?.name ?? g?.name ?? "—"}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => clear(key)}
                          className="rounded-full border border-border bg-surface/60 px-3 py-1 text-xs font-medium text-foreground/70 transition hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                        >
                          Clear
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 rounded-2xl border border-border bg-muted/40 p-4 text-sm text-foreground/65">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-accent" />
                    <p className="font-medium text-foreground/80">
                      Styling note
                    </p>
                  </div>
                  <p className="mt-2 leading-6">
                    Keep one piece “quiet” (stone, ivory), and let a single
                    element—outerwear or accessory—carry the mood.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </section>

      <DragOverlay>
        {activeGarment ? (
          <div className="w-[260px] rounded-2xl border border-border bg-surface/85 p-4 shadow-[var(--shadow)] backdrop-blur">
            <div className="flex items-center gap-2">
              <GarmentSwatch color={activeGarment.color} />
              <p className="text-sm font-semibold tracking-tight">{activeGarment.name}</p>
            </div>
            <p className="mt-1 text-xs text-foreground/55">
              {activeGarment.category} · {activeGarment.tone}
            </p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function ShuffleHint() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-3 py-1">
      <RefreshCcw className="h-3.5 w-3.5" />
      <span className="text-[11px] font-medium">Shuffle</span>
    </span>
  );
}

function Layer({
  label,
  color,
  y,
  h,
  w,
  radius,
  accent,
}: {
  label: string;
  color: string | null;
  y: string;
  h: string;
  w: string;
  radius?: string;
  accent?: boolean;
}) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {color ? (
        <motion.div
          key={`${label}-${color}`}
          initial={{ opacity: 0, y: 6, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.99 }}
          transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          className="absolute left-1/2 -translate-x-1/2"
          style={{
            top: y,
            height: h,
            width: w,
          }}
          aria-label={label}
        >
          <div
            className={cn(
              "h-full w-full ring-1 ring-border/70",
              accent ? "shadow-[0_18px_50px_rgba(167,139,107,0.18)]" : "",
            )}
            style={{
              borderRadius: radius ?? "28px",
              background: `linear-gradient(180deg, color-mix(in oklab, ${color} 92%, white), ${color})`,
            }}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function ImageLayer({
  label,
  imageUrl,
  y,
  h,
  w,
}: {
  label: string;
  imageUrl: string | null;
  y: string;
  h: string;
  w: string;
}) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {imageUrl ? (
        <motion.div
          key={`${label}-${imageUrl}`}
          initial={{ opacity: 0, y: 8, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.985 }}
          transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          className="absolute left-1/2 -translate-x-1/2"
          style={{
            top: y,
            height: h,
            width: w,
          }}
          aria-label={`${label} image`}
        >
          <Image
            alt={`${label} uploaded`}
            src={imageUrl}
            fill
            unoptimized
            className="object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,0.14)]"
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

