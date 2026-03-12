import { OutfitStudio } from "@/components/OutfitStudio";
import { AuthButton } from "@/components/AuthButton";
import { Sparkles } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto max-w-6xl px-6 pt-8 md:px-10">
        <nav className="flex items-center justify-between rounded-full border border-border bg-surface/60 px-4 py-3 shadow-[0_1px_0_rgba(255,255,255,0.7)] backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full border border-border bg-background">
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
            <div className="leading-tight">
              <p className="font-[var(--font-display)] text-lg font-semibold tracking-tight">
                Vibe
              </p>
              <p className="text-xs text-foreground/55">Outfit Studio</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-xs font-semibold tracking-[0.18em] text-foreground/50 md:block">
              KEM · TRẮNG · ĐEN
            </div>
            <AuthButton />
          </div>
        </nav>
      </header>

      <main>
        <OutfitStudio />
      </main>
    </div>
  );
}
