import { backupFilename } from "./brand";
import { View, Platform } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import * as Media from "expo-media-library/legacy";
import { File, Paths } from "expo-file-system";
import { getDocumentAsync } from "expo-document-picker";

type ViewRef = React.ComponentRef<typeof View>;

/** Capture a rendered sheet at exact pixel dimensions (native). */
export async function captureImage(view: ViewRef, w: number, h: number) {
  return captureRef(view, { format: "png", quality: 1, width: w, height: h });
}

export async function shareImageFile(uri: string) {
  if (!(await Sharing.isAvailableAsync())) throw Error("Sharing is unavailable on this device.");
  await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "ShufflePlay team sheet" });
}

export async function saveImageFile(uri: string, _name?: string) {
  if (
    Platform.OS === "ios" &&
    !(await Media.requestPermissionsAsync(true)).granted
  )
    throw Error("Allow photo access or use Share PNG.");
  await Media.saveToLibraryAsync(uri);
}

export async function cleanupFile(uri: string) {
  try {
    if (uri.startsWith("file://")) new File(uri).delete();
  } catch {
    /* cache files are reclaimed by the OS; never fail the share over cleanup */
  }
}

function toBase64(bytes: Uint8Array) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i],
      b = i + 1 < bytes.length ? bytes[i + 1] : 0,
      c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += alphabet[a >> 2];
    out += alphabet[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? alphabet[((b & 15) << 2) | (c >> 6)] : "=";
    out += i + 2 < bytes.length ? alphabet[c & 63] : "=";
  }
  return out;
}

/** Build a PDF (one sheet per page) from captured PNGs and open the share sheet. */
export async function sharePdf(uris: string[], w: number, h: number) {
  const { printToFileAsync } = await import("expo-print");
  const imgs: string[] = [];
  for (const uri of uris) {
    const buf = new Uint8Array(await new File(uri).arrayBuffer());
    imgs.push(`data:image/png;base64,${toBase64(buf)}`);
  }
  const html =
    `<html><head><style>@page{margin:0}body{margin:0}` +
    `img{width:100%;height:100%;page-break-after:always;display:block}</style></head><body>` +
    imgs.map((src) => `<img src="${src}"/>`).join("") +
    `</body></html>`;
  const { uri } = await printToFileAsync({ html, width: w / 2, height: h / 2 });
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "ShufflePlay team sheet (PDF)" });
  cleanupFile(uri);
}

export async function output(view: ViewRef, save: boolean) {
  const uri = await captureRef(view, { format: "png", quality: 1 });
  if (!save) return shareImageFile(uri);
  await saveImageFile(uri);
}
export async function backup(text: string) {
  const file = new File(Paths.cache, backupFilename);
  file.create({ overwrite: true });
  file.write(text);
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    UTI: "public.json",
  });
}
export async function restore() {
  const doc = await getDocumentAsync({ type: "application/json" });
  if (!doc.canceled) return new File(doc.assets[0].uri).text();
}
