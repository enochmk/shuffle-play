import { backupFilename } from "./brand";
import { View } from "react-native";
import { toPng } from "html-to-image";
type ViewRef = React.ComponentRef<typeof View>;
function download(href: string, name: string) {
  let a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
}
async function pngDataUrl(view: ViewRef, w?: number) {
  const el = view as unknown as HTMLElement;
  const ratio = w && el.clientWidth ? w / el.clientWidth : 2;
  return toPng(el, { pixelRatio: ratio, cacheBust: true });
}
/** Capture a rendered sheet at exact pixel dimensions (web). */
export async function captureImage(view: ViewRef, w: number, _h: number) {
  return pngDataUrl(view, w);
}
export async function shareImageFile(uri: string) {
  if (navigator.share) {
    const blob = await (await fetch(uri)).blob();
    const file = new File([blob], "teams.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
  }
  download(uri, "teams.png");
}
export async function saveImageFile(uri: string, name = "teams.png") {
  download(uri, name);
}
export function cleanupFile(_uri: string) {
  /* data URLs need no cleanup */
}
/** Print the captured pages without opening a separate browser window. */
export async function sharePdf(uris: string[], _w: number, _h: number) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;left:-10000px;width:1px;height:1px;border:0";
  document.body.appendChild(frame);
  try {
    const win = frame.contentWindow;
    if (!win) throw Error("Printing is unavailable. Try Save PNG.");
    const doc = win.document;
    doc.title = "ShufflePlay team sheet";
    const style = doc.createElement("style");
    style.textContent = "@page{margin:0}body{margin:0}img{display:block;width:100%}img+img{break-before:page}";
    doc.head.appendChild(style);
    await Promise.all(uris.map((src) => {
      const image = doc.createElement("img");
      image.src = src;
      doc.body.appendChild(image);
      return image.decode();
    }));
    win.addEventListener("afterprint", () => frame.remove(), { once: true });
    win.print();
    // Some browsers omit afterprint on cancellation.
    window.setTimeout(() => frame.remove(), 120000);
  } catch (error) {
    frame.remove();
    throw error;
  }
}
export async function output(view: ViewRef, save: boolean) {
  const src = await pngDataUrl(view);
  if (!save && navigator.share) {
    const files = [
      new File([await (await fetch(src)).blob()], "teams.png", {
        type: "image/png",
      }),
    ];
    if (navigator.canShare?.({ files })) return navigator.share({ files });
  }
  download(src, "teams.png");
}
export async function backup(s: string) {
  download(
    "data:application/json;charset=utf-8," + encodeURIComponent(s),
    backupFilename,
  );
}
export function restore() {
  return new Promise<string | undefined>((resolve) => {
    let input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async () => resolve(await input.files?.[0]?.text());
    input.oncancel = () => resolve(undefined);
    input.click();
  });
}
