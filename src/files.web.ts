import { backupFilename } from "./brand";
import { View } from "react-native";
import { toPng } from "html-to-image";
function download(href: string, name: string) {
  let a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
}
export async function output(
  view: React.ComponentRef<typeof View>,
  save: boolean,
) {
  const src = await toPng(view as unknown as HTMLElement, { pixelRatio: 2 });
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
