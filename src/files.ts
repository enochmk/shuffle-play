import { backupFilename } from "./brand";
import { View, Platform } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import * as Media from "expo-media-library/legacy";
import { File, Paths } from "expo-file-system";
import { getDocumentAsync } from "expo-document-picker";
export async function output(
  view: React.ComponentRef<typeof View>,
  save: boolean,
) {
  const uri = await captureRef(view, { format: "png", quality: 1 });
  if (!save) return Sharing.shareAsync(uri, { mimeType: "image/png" });
  if (
    Platform.OS === "ios" &&
    !(await Media.requestPermissionsAsync(true)).granted
  )
    throw Error("Allow photo access or use Share PNG.");
  await Media.saveToLibraryAsync(uri);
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
