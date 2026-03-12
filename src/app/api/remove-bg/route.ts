import { NextResponse } from "next/server";

export const runtime = "nodejs";

function safeJsonParse(text: string): unknown | null {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function extractRemoveBgMessage(bodyText: string): string | null {
  const parsed = safeJsonParse(bodyText);
  if (!parsed || typeof parsed !== "object") return null;

  // remove.bg often returns: { errors: [{ title: "...", code: "...", detail: "..." }] }
  const errors = (parsed as { errors?: unknown }).errors;
  if (Array.isArray(errors) && errors.length > 0 && errors[0] && typeof errors[0] === "object") {
    const first = errors[0] as { title?: unknown; detail?: unknown; code?: unknown };
    const parts = [
      typeof first.title === "string" ? first.title : null,
      typeof first.detail === "string" ? first.detail : null,
      typeof first.code === "string" ? `code=${first.code}` : null,
    ].filter(Boolean);
    if (parts.length) return parts.join(" — ");
  }

  // Sometimes: { error: "..." }
  const error = (parsed as { error?: unknown }).error;
  if (typeof error === "string" && error.trim()) return error;

  return null;
}

export async function POST(req: Request) {
  const apiKey = process.env.REMOVE_BG_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing REMOVE_BG_API_KEY" },
      { status: 500 },
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const image = form.get("image_file");
  if (!(image instanceof File)) {
    return NextResponse.json(
      { error: 'Expected multipart field "image_file"' },
      { status: 400 },
    );
  }

  const outgoing = new FormData();
  outgoing.set("image_file", image, image.name || "upload.png");
  outgoing.set("size", "auto");

  const resp = await fetch("https://api.remove.bg/v1.0/removebg", {
    method: "POST",
    headers: {
      "X-Api-Key": apiKey,
    },
    body: outgoing,
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    const message = extractRemoveBgMessage(text);
    return NextResponse.json(
      {
        error: message ?? "remove.bg failed",
        status: resp.status,
        details: text ? text.slice(0, 3000) : undefined,
      },
      { status: resp.status },
    );
  }

  const arrayBuffer = await resp.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return NextResponse.json({
    mime: "image/png",
    base64,
  });
}

