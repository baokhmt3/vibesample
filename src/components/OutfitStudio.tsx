"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Check,
  ImageUp,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { useAuth } from "@/components/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabaseBrowser";
import { useId, useMemo, useRef, useState } from "react";

type WardrobeCategory = "Áo" | "Quần" | "Váy" | "Phụ kiện";

type WardrobeItem = {
  key: string;
  name: string;
  category: WardrobeCategory;
  tone: "Kem" | "Trắng" | "Đen" | "Be" | "Nâu";
  color: string;
  imageUrl?: string; // transparent png (data URL) if uploaded
};

type PlacedItem = {
  id: string;
  itemKey: string;
  name: string;
  category: WardrobeCategory;
  color: string;
  imageUrl?: string;
  x: number;
  y: number;
  scale: number;
  rotate: number;
};

const WARDROBE: WardrobeItem[] = [
  { key: "ao-silk-cami", name: "Áo lụa hai dây", category: "Áo", tone: "Kem", color: "#f6f1e8" },
  { key: "ao-tee-structured", name: "Áo thun form đứng", category: "Áo", tone: "Trắng", color: "#ffffff" },
  { key: "ao-turtleneck", name: "Áo cổ lọ mỏng", category: "Áo", tone: "Đen", color: "#0b0b0c" },

  { key: "quan-trouser", name: "Quần tây ống suông", category: "Quần", tone: "Đen", color: "#111827" },
  { key: "quan-denim", name: "Quần jeans tối giản", category: "Quần", tone: "Nâu", color: "#2b2320" },
  { key: "quan-wide-cream", name: "Quần ống rộng kem", category: "Quần", tone: "Kem", color: "#efe7da" },

  { key: "vay-satin-midi", name: "Váy satin midi", category: "Váy", tone: "Be", color: "#d6c1a6" },
  { key: "vay-black-slip", name: "Váy slip đen", category: "Váy", tone: "Đen", color: "#0f172a" },
  { key: "vay-white-column", name: "Váy trắng dáng suông", category: "Váy", tone: "Trắng", color: "#fbfbfb" },

  { key: "pk-scarf", name: "Khăn lụa", category: "Phụ kiện", tone: "Be", color: "#b89b79" },
  { key: "pk-bag", name: "Túi mini", category: "Phụ kiện", tone: "Đen", color: "#111827" },
  { key: "pk-hoops", name: "Khuyên tròn", category: "Phụ kiện", tone: "Nâu", color: "#d6b47a" },
];

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function round(n: number, digits = 2) {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
}

function Swatch({ color }: { color: string }) {
  return (
    <span
      className="h-4 w-4 rounded-full ring-1 ring-border/70"
      style={{ background: color }}
      aria-hidden="true"
    />
  );
}

type DragData = { type: "wardrobe"; itemKey: string };

function DraggableWardrobeRow({ item }: { item: WardrobeItem }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `wardrobe:${item.key}`,
      data: { type: "wardrobe", itemKey: item.key } satisfies DragData,
    });

  const style = {
    transform: transform ? CSS.Translate.toString(transform) : undefined,
  } as const;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex cursor-grab items-center justify-between gap-3 rounded-2xl border border-border bg-surface/70 p-3 transition active:cursor-grabbing hover:bg-surface",
        isDragging ? "opacity-45" : "",
      )}
      {...attributes}
      {...listeners}
    >
      <div className="flex min-w-0 items-center gap-3">
        {item.imageUrl ? (
          <span className="h-8 w-8 overflow-hidden rounded-2xl ring-1 ring-border/70">
            <Image
              alt=""
              src={item.imageUrl}
              width={32}
              height={32}
              unoptimized
              className="h-full w-full object-contain bg-white/40"
            />
          </span>
        ) : (
          <Swatch color={item.color} />
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight">{item.name}</p>
          <p className="mt-0.5 text-xs text-foreground/55">
            {item.category} · {item.tone}
          </p>
        </div>
      </div>
      <div className="rounded-full border border-border bg-background/40 px-3 py-1 text-[11px] font-semibold text-foreground/60 transition group-hover:bg-background/60">
        Kéo
      </div>
    </div>
  );
}

function DroppableMirror({
  children,
  isActive,
}: {
  children: React.ReactNode;
  isActive: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "drop:mirror" });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative h-[640px] overflow-hidden rounded-3xl border border-border bg-white",
        isActive ? "ring-2 ring-accent/35" : "",
        isOver ? "ring-2 ring-accent/55" : "",
      )}
      aria-label="Virtual Mirror"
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
            <div className="rounded-full border border-black/10 bg-white/80 px-4 py-2 text-xs font-semibold tracking-[0.18em] text-black/60 backdrop-blur">
              THẢ ĐỂ THÊM
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function ToolbarButton({
  onClick,
  children,
  label,
}: {
  onClick?: () => void;
  children: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-4 py-2 text-sm font-semibold text-foreground/90 shadow-[0_1px_0_rgba(255,255,255,0.6)] backdrop-blur transition hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

export function OutfitStudio() {
  const { user } = useAuth();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const uid = useId();

  const [activeCategory, setActiveCategory] = useState<WardrobeCategory>("Áo");
  const [placed, setPlaced] = useState<PlacedItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [activeDragKey, setActiveDragKey] = useState<string | null>(null);
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [removeBgError, setRemoveBgError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [custom, setCustom] = useState<WardrobeItem[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const wardrobeFiltered = useMemo(
    () =>
      [...custom, ...WARDROBE].filter((w) => w.category === activeCategory),
    [activeCategory, custom],
  );

  const selected = useMemo(
    () => placed.find((p) => p.id === selectedId) ?? null,
    [placed, selectedId],
  );

  const wardrobeByKey = useMemo(() => {
    const all = [...custom, ...WARDROBE];
    return new Map(all.map((x) => [x.key, x] as const));
  }, [custom]);

  function placeItem(item: WardrobeItem, clientX?: number, clientY?: number) {
    const rect = mirrorRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = clamp((clientX ?? rect.left + rect.width / 2) - rect.left - 70, 12, rect.width - 160);
    const y = clamp((clientY ?? rect.top + rect.height / 2) - rect.top - 24, 12, rect.height - 120);

    const id = `${uid}-${item.key}-${crypto.randomUUID()}`;
    const next: PlacedItem = {
      id,
      itemKey: item.key,
      name: item.name,
      category: item.category,
      color: item.color,
      imageUrl: item.imageUrl,
      x,
      y,
      scale: 1,
      rotate: 0,
    };
    setPlaced((prev) => [...prev, next]);
    setSelectedId(id);
  }

  function onDragEnd(evt: DragEndEvent) {
    const data = evt.active.data.current as DragData | undefined;
    setActiveDragKey(null);
    if (!evt.over || evt.over.id !== "drop:mirror") return;
    if (!data || data.type !== "wardrobe") return;
    const item = wardrobeByKey.get(data.itemKey);
    if (!item) return;

    const e = evt.activatorEvent;
    const clientX = e instanceof PointerEvent ? e.clientX : undefined;
    const clientY = e instanceof PointerEvent ? e.clientY : undefined;
    placeItem(item, clientX, clientY);
  }

  function updateSelected(patch: Partial<PlacedItem>) {
    if (!selectedId) return;
    setPlaced((prev) => prev.map((p) => (p.id === selectedId ? { ...p, ...patch } : p)));
  }

  function removeSelected() {
    if (!selectedId) return;
    setPlaced((prev) => prev.filter((p) => p.id !== selectedId));
    setSelectedId(null);
  }

  async function saveLook() {
    setNotice(null);
    if (!supabase) {
      setNotice("Chưa cấu hình Supabase (.env.local).");
      return;
    }
    if (!user) {
      setNotice("Bạn cần đăng nhập để lưu bộ phối.");
      return;
    }
    const payload = {
      placed,
      palette: "kem-trang-den",
    };
    try {
      const { error } = await supabase.from("outfits").insert({
        name: `Look ${new Date().toLocaleString()}`,
        payload,
        user_id: user.id,
      });
      if (error) throw error;
      setSavedCount((n) => n + 1);
      setNotice("Đã lưu vào Supabase.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Lưu thất bại.");
    }
  }

  async function onUploadFile(file: File) {
    setRemoveBgError(null);
    setIsRemovingBg(true);
    try {
      const form = new FormData();
      form.set("image_file", file, file.name);
      const resp = await fetch("/api/remove-bg", { method: "POST", body: form });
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
      const key = `upl-${Date.now()}-${crypto.randomUUID()}`;
      const next: WardrobeItem = {
        key,
        name: file.name.replace(/\.[^/.]+$/, ""),
        category: activeCategory,
        tone: "Kem",
        color: "#f6f1e8",
        imageUrl: dataUrl,
      };
      setCustom((prev) => [next, ...prev]);
      setNotice("Đã thêm món đồ (nền đã được xoá). Kéo vào gương để phối.");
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
        if (data?.type === "wardrobe") setActiveDragKey(data.itemKey);
      }}
      onDragCancel={() => setActiveDragKey(null)}
      onDragEnd={onDragEnd}
    >
      <div className="mx-auto w-full max-w-6xl px-6 pb-10 pt-10 md:px-10">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-foreground/55">
            VIRTUAL OUTFIT MIXER
          </p>
          <h1 className="mt-3 font-[var(--font-display)] text-3xl font-semibold tracking-tight md:text-5xl">
            Phối đồ với gương ảo.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-foreground/60 md:text-base">
            Kéo thả món đồ vào khung trắng, sau đó chọn món đồ để phóng to/thu nhỏ và xoay.
            Màu sắc tối giản: kem · trắng · đen.
          </p>
        </div>

        <div className="hidden rounded-full border border-border bg-surface/60 px-4 py-2 text-sm text-foreground/70 backdrop-blur md:block">
          Đã lưu <span className="font-semibold text-foreground">{savedCount}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="rounded-3xl border border-border bg-surface/60 p-4 shadow-[var(--shadow)] backdrop-blur">
          <p className="px-2 text-xs font-semibold tracking-[0.18em] text-foreground/55">
            TỦ ĐỒ
          </p>

          <div className="mt-3 flex flex-wrap gap-2 px-2">
            {(["Áo", "Quần", "Váy", "Phụ kiện"] as WardrobeCategory[]).map((c) => {
              const isActive = c === activeCategory;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setActiveCategory(c)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                    isActive
                      ? "border-transparent bg-foreground text-background"
                      : "border-border bg-background/40 text-foreground/70 hover:bg-background/60",
                  )}
                >
                  {c}
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-border bg-background/30 p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-foreground/55">
                  TẢI ẢNH (XOÁ NỀN)
                </p>
                <p className="mt-1 text-xs text-foreground/55">
                  Ảnh sẽ được xử lý qua remove.bg và thêm vào tủ đồ.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-surface/70 px-3 py-2 text-xs font-semibold text-foreground/80 transition hover:bg-surface focus-within:ring-2 focus-within:ring-accent/40">
                {isRemovingBg ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImageUp className="h-4 w-4" />
                )}
                <span>{isRemovingBg ? "Đang xử lý…" : "Chọn ảnh"}</span>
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
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                {removeBgError}
              </p>
            ) : null}
          </div>

          <div className="mt-4 max-h-[520px] overflow-auto rounded-2xl border border-border bg-background/30 p-2">
            <div className="grid grid-cols-1 gap-2">
              {wardrobeFiltered.map((w) => (
                <DraggableWardrobeRow key={w.key} item={w} />
              ))}
            </div>
          </div>
        </aside>

        <section className="rounded-3xl border border-border bg-surface/50 p-4 shadow-[var(--shadow)] backdrop-blur">
          <div className="flex items-center justify-between px-2 pb-3">
            <p className="text-xs font-semibold tracking-[0.18em] text-foreground/55">
              VIRTUAL MIRROR
            </p>
            <div className="text-xs text-foreground/55">
              {placed.length} món trong gương
            </div>
          </div>

          <div ref={mirrorRef} onPointerDown={() => setSelectedId(null)}>
            <DroppableMirror isActive={!!activeDragKey}>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/[0.02] via-transparent to-black/[0.04]" />
            <div className="pointer-events-none absolute inset-0 [background:radial-gradient(900px_450px_at_70%_18%,rgba(167,139,107,0.10),transparent_60%)]" />

            <AnimatePresence initial={false}>
              {placed.map((p) => {
                const isSelected = p.id === selectedId;
                return (
                  <motion.div
                    key={p.id}
                    drag
                    dragConstraints={mirrorRef}
                    dragMomentum={false}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedId(p.id);
                    }}
                    onDragEnd={(_, info) => {
                      setPlaced((prev) =>
                        prev.map((x) =>
                          x.id === p.id
                            ? {
                                ...x,
                                x: clamp(x.x + info.offset.x, 0, 20000),
                                y: clamp(x.y + info.offset.y, 0, 20000),
                              }
                            : x,
                        ),
                      );
                    }}
                    className={cn(
                      "absolute left-0 top-0 select-none touch-none",
                      isSelected ? "z-20" : "z-10",
                    )}
                    style={{
                      x: p.x,
                      y: p.y,
                      rotate: p.rotate,
                      scale: p.scale,
                    }}
                  >
                    <div
                      className={cn(
                        "min-w-[160px] rounded-[28px] border bg-white/90 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.12)] backdrop-blur",
                        isSelected ? "border-black/30" : "border-black/10",
                      )}
                      style={{
                        background: "linear-gradient(180deg, rgba(255,255,255,0.96), rgba(255,255,255,0.82))",
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                              {p.imageUrl ? (
                                <span className="h-6 w-6 overflow-hidden rounded-xl ring-1 ring-black/10">
                                  <Image
                                    alt=""
                                    src={p.imageUrl}
                                    width={24}
                                    height={24}
                                    unoptimized
                                    className="h-full w-full object-contain bg-white"
                                  />
                                </span>
                              ) : (
                                <Swatch color={p.color} />
                              )}
                            <p className="truncate text-sm font-semibold text-black">{p.name}</p>
                          </div>
                          <p className="mt-1 text-xs text-black/60">{p.category}</p>
                        </div>
                        {isSelected ? (
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black text-white">
                            <Check className="h-4 w-4" />
                          </span>
                        ) : null}
                      </div>

                      {p.imageUrl ? (
                        <div className="mt-3 overflow-hidden rounded-2xl ring-1 ring-black/10">
                          <div className="grid place-items-center bg-white/90 p-2">
                            <Image
                              alt={`${p.name}`}
                              src={p.imageUrl}
                              width={220}
                              height={120}
                              unoptimized
                              className="max-h-20 w-auto object-contain"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3 h-10 rounded-2xl ring-1 ring-black/10" style={{ background: p.color }} />
                      )}
                      <p className="mt-3 text-[11px] font-semibold tracking-[0.16em] text-black/45">
                        KÉO ĐỂ DI CHUYỂN
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {placed.length === 0 ? (
              <div className="absolute inset-0 grid place-items-center p-8">
                <div className="max-w-md rounded-3xl border border-black/10 bg-white/80 p-7 text-center shadow-[0_18px_50px_rgba(0,0,0,0.08)] backdrop-blur">
                  <p className="text-xs font-semibold tracking-[0.18em] text-black/50">
                    HƯỚNG DẪN
                  </p>
                  <p className="mt-3 font-[var(--font-display)] text-2xl font-semibold tracking-tight text-black">
                    Kéo món đồ vào gương.
                  </p>
                  <p className="mt-2 text-sm leading-6 text-black/60">
                    Bên trái là danh sách món đồ có thể cuộn. Kéo thả vào khung trắng để bắt đầu phối.
                  </p>
                </div>
              </div>
            ) : null}
            </DroppableMirror>
          </div>

          <div className="mt-4 flex flex-col gap-3 rounded-3xl border border-border bg-surface/60 p-4 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-semibold text-foreground/80">
                {selected ? (
                  <>
                    Đang chọn: <span className="text-foreground">{selected.name}</span>
                    <span className="ml-2 text-xs font-medium text-foreground/55">
                      (Scale {round(selected.scale, 2)} · Rotate {Math.round(selected.rotate)}°)
                    </span>
                  </>
                ) : (
                  <span className="text-foreground/60">
                    Chọn một món đồ trong gương để chỉnh.
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="rounded-full border border-border bg-background/40 px-4 py-2 text-sm text-foreground/70 md:hidden">
                  Đã lưu <span className="font-semibold text-foreground">{savedCount}</span>
                </div>
              </div>
            </div>

            {notice ? (
              <div className="rounded-2xl border border-border bg-background/40 px-4 py-3 text-sm text-foreground/70">
                {notice}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <ToolbarButton
                  label="Lưu bộ phối"
                  onClick={() => void saveLook()}
                >
                  <Save className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  label="Gợi ý từ AI"
                  onClick={() => setAiOpen(true)}
                >
                  <Bot className="h-4 w-4" />
                </ToolbarButton>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!selected}
                  onClick={() => selected && updateSelected({ scale: clamp(selected.scale - 0.1, 0.5, 2.2) })}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                    selected
                      ? "border-border bg-background/40 text-foreground/80 hover:bg-background/60"
                      : "cursor-not-allowed border-border/60 bg-background/20 text-foreground/35",
                  )}
                >
                  <Minus className="h-4 w-4" /> Thu nhỏ
                </button>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={() => selected && updateSelected({ scale: clamp(selected.scale + 0.1, 0.5, 2.2) })}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                    selected
                      ? "border-border bg-background/40 text-foreground/80 hover:bg-background/60"
                      : "cursor-not-allowed border-border/60 bg-background/20 text-foreground/35",
                  )}
                >
                  <Plus className="h-4 w-4" /> Phóng to
                </button>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={() => selected && updateSelected({ rotate: selected.rotate - 10 })}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                    selected
                      ? "border-border bg-background/40 text-foreground/80 hover:bg-background/60"
                      : "cursor-not-allowed border-border/60 bg-background/20 text-foreground/35",
                  )}
                >
                  <RotateCcw className="h-4 w-4" /> Xoay trái
                </button>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={() => selected && updateSelected({ rotate: selected.rotate + 10 })}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                    selected
                      ? "border-border bg-background/40 text-foreground/80 hover:bg-background/60"
                      : "cursor-not-allowed border-border/60 bg-background/20 text-foreground/35",
                  )}
                >
                  <RotateCw className="h-4 w-4" /> Xoay phải
                </button>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={() => selected && updateSelected({ rotate: 0, scale: 1 })}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                    selected
                      ? "border-border bg-background/40 text-foreground/80 hover:bg-background/60"
                      : "cursor-not-allowed border-border/60 bg-background/20 text-foreground/35",
                  )}
                >
                  <RotateCw className="h-4 w-4 rotate-180" /> Reset
                </button>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={removeSelected}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                    selected
                      ? "border-border bg-background/40 text-foreground/80 hover:bg-background/60"
                      : "cursor-not-allowed border-border/60 bg-background/20 text-foreground/35",
                  )}
                >
                  <Trash2 className="h-4 w-4" /> Xoá
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      <AnimatePresence>
        {aiOpen ? (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-black/35 p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAiOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-[0.18em] text-foreground/55">
                    AI STYLIST (DEMO)
                  </p>
                  <p className="mt-2 font-[var(--font-display)] text-2xl font-semibold tracking-tight">
                    Gợi ý từ AI
                  </p>
                  <p className="mt-2 text-sm leading-6 text-foreground/60">
                    Đây là khung UI sẵn sàng để bạn tích hợp AI (OpenAI / local model).
                    Hiện tại mình hiển thị một gợi ý mẫu theo palette kem–đen–trắng.
                  </p>
                </div>
                <button
                  type="button"
                  className="rounded-full border border-border bg-background/40 px-3 py-1 text-sm font-semibold text-foreground/70 transition hover:bg-background/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                  onClick={() => setAiOpen(false)}
                >
                  Đóng
                </button>
              </div>

              <div className="mt-5 rounded-2xl border border-border bg-muted/40 p-4">
                <p className="text-sm font-semibold">Gợi ý nhanh</p>
                <ul className="mt-2 space-y-2 text-sm text-foreground/70">
                  <li>
                    - Chọn 1 món chủ đạo màu <span className="font-semibold">đen</span> để tạo “khung” (quần hoặc váy).
                  </li>
                  <li>
                    - Thêm 1 điểm <span className="font-semibold">kem</span> để làm mềm tổng thể (áo/ngoài).
                  </li>
                  <li>
                    - Phụ kiện giữ tối giản: nhỏ, ít chi tiết, ưu tiên “bóng nhẹ”.
                  </li>
                </ul>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAiOpen(false)}
                  className="rounded-full border border-border bg-background/40 px-4 py-2 text-sm font-semibold text-foreground/80 transition hover:bg-background/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                  Để sau
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAiOpen(false);
                    void saveLook();
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                  <Save className="h-4 w-4" /> Lưu ngay
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
      <DragOverlay>
        {activeDragKey ? (
          <div className="w-[260px] rounded-2xl border border-border bg-surface/85 p-4 shadow-[var(--shadow)] backdrop-blur">
            <p className="text-xs font-semibold tracking-[0.18em] text-foreground/55">
              DRAGGING
            </p>
            <p className="mt-2 text-sm font-semibold tracking-tight">
              {wardrobeByKey.get(activeDragKey)?.name ?? "Item"}
            </p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

