import { useRef, useState, type ComponentRef } from "react";
import { Linking, Platform, View } from "react-native";
import { setStringAsync } from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { notice } from "./state";
import { captureImage, cleanupFile, saveImageFile, shareImageFile, sharePdf } from "./files";
import { APP_LINKS, telegramLink, whatsAppAppLink, whatsAppTextLink, xLink } from "./shareCore";

const CAPTURE_WAIT_MS = 90;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type PageSize = { width: number; height: number };

/**
 * Capture + share/save/copy actions for the export sheet.
 * Owns the busy/capture state and the off-screen page refs.
 */
export function useExportActions(args: {
  pages: PageSize[];
  message: string;
  hapticsEnabled: boolean;
}) {
  const { pages, message, hapticsEnabled } = args;
  const [busy, setBusy] = useState("");
  const [captureOn, setCaptureOn] = useState(false);
  const refs = useRef<(ComponentRef<typeof View> | null)[]>([]);

  async function captureAll() {
    setCaptureOn(true);
    await wait(CAPTURE_WAIT_MS);
    await wait(CAPTURE_WAIT_MS);
    const uris: string[] = [];
    try {
      for (let i = 0; i < pages.length; i++) {
        const ref = refs.current[i];
        if (!ref) throw Error("Preview not ready — try again.");
        uris.push(await captureImage(ref, pages[i].width, pages[i].height));
      }
      return uris;
    } finally {
      setCaptureOn(false);
      refs.current = [];
    }
  }
  function haptic(ok: boolean) {
    if (!hapticsEnabled) return;
    if (ok) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  }
  async function run(label: string, fn: () => Promise<void>) {
    if (busy) return;
    setBusy(label);
    try {
      await fn();
      haptic(true);
    } catch (e) {
      haptic(false);
      notice(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  }
  const savedPagesNote = (n: number) => `Saved ${n} page${n > 1 ? "s" : ""} to your ${Platform.OS === "web" ? "downloads" : "photos"}.`;
  async function saveAll(uris: string[]) {
    for (let i = 0; i < uris.length; i++) await saveImageFile(uris[i], `teams${uris.length > 1 ? `-${i + 1}` : ""}.png`);
  }
  async function withCaptured(fn: (uris: string[]) => Promise<void>) {
    const uris = await captureAll();
    try {
      await fn(uris);
    } finally {
      uris.forEach(cleanupFile);
    }
  }
  async function tryOpen(urls: string[]) {
    for (const u of urls) {
      try {
        await Linking.openURL(u);
        return true;
      } catch {
        /* try the next fallback */
      }
    }
    return false;
  }

  function sharePng() {
    run("Preparing image…", () => withCaptured(async (uris) => {
      await shareImageFile(uris[0]);
      if (uris.length > 1) {
        await saveAll(uris.slice(1));
        notice(`Page 1 shared. The other ${uris.length - 1} pages were saved to your ${Platform.OS === "web" ? "downloads" : "photos"}.`);
      }
    }));
  }
  function savePng() {
    run("Saving image…", () => withCaptured(async (uris) => {
      await saveAll(uris);
      notice(savedPagesNote(uris.length));
    }));
  }
  function exportPdf() {
    run("Preparing PDF…", () => withCaptured(async (uris) => {
      await sharePdf(uris, pages[0].width, pages[0].height);
    }));
  }
  function social(id: string) {
    run("Preparing image…", () => withCaptured(async (uris) => {
      if (id === "more" || id === "facebook") {
        await shareImageFile(uris[0]);
        if (uris.length > 1) {
          await saveAll(uris.slice(1));
          notice(savedPagesNote(uris.length - 1));
        }
        return;
      }
      // Apps that cannot receive an image from another app: save it first,
      // then open the app so the user can attach it. Never post for them.
      await saveAll(uris);
      const saved = savedPagesNote(uris.length);
      if (id === "whatsapp") {
        await tryOpen([whatsAppAppLink(message), whatsAppTextLink(message), APP_LINKS.whatsapp]);
        notice(`${saved} Attach it in WhatsApp with the \u{1F4CE} button.`);
      } else if (id === "whatsappStatus") {
        await tryOpen([APP_LINKS.whatsapp]);
        notice(`${saved} In WhatsApp open Status \u2192 My Status and choose the saved image. Tip: Story size fits best.`);
      } else if (id === "instagram") {
        const opened = await tryOpen([APP_LINKS.instagram]);
        notice(
          opened
            ? `${saved} In Instagram open Stories and choose it from your gallery.`
            : `${saved} Instagram isn't available — install it, then post the saved image as a Story.`,
        );
      } else if (id === "snapchat") {
        const opened = await tryOpen([APP_LINKS.snapchat]);
        notice(
          opened
            ? `${saved} In Snapchat open Memories/Camera Roll and add the saved image to your Story.`
            : `${saved} Snapchat isn't available — install it, then add the saved image from your Camera Roll.`,
        );
      } else if (id === "x") {
        await tryOpen([xLink(message)]);
        notice(`${saved} Attach the saved image to your post.`);
      } else if (id === "telegram") {
        await tryOpen([telegramLink(message)]);
        notice(`${saved} Attach the saved image to your Telegram message.`);
      }
    }));
  }
  function copyText() {
    run("Copying…", async () => {
      await setStringAsync(message);
      notice("Copied — paste it into WhatsApp or any chat.");
    });
  }
  function shareText() {
    run("Preparing text…", async () => {
      const { Share } = await import("react-native");
      await Share.share({ message });
    });
  }

  return { busy, captureOn, refs, sharePng, savePng, exportPdf, social, copyText, shareText };
}
