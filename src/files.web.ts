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
/** Web has no file-producing print API: open a print window (Save as PDF). */
export async function sharePdf(uris: string[], _w: number, _h: number) {
  const win = window.open("", "_blank");
  if (!win) throw Error("Allow popups or use Save PNG, then print from your browser.");
  win.document.write(
    `<html><head><title>ShufflePlay team sheet</title><style>@page{margin:0}body{margin:0}img{width:100%;page-break-after:always}</style></head><body>` +
      uris.map((src) => `<img src="${src}"/>`).join("") +
      `</body></html>`,
  );
  win.document.close();
  win.onload = () => win.print();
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
