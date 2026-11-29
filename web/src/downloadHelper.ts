import { Capacitor, registerPlugin } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";

export interface SavedFileResult {
  savedNative: boolean;
  fileName: string;
  location: string;
  fileUri?: string;
  mimeType?: string;
  folderPath?: string;
}

interface FileOpenerPlugin {
    openFile(options: {
      fileUri?: string;
      mimeType?: string;
    }): Promise<{ opened: string }>;
    openFolder(options: {
      folderPath?: string;
    }): Promise<{ opened: string }>;
  }

const FileOpener = registerPlugin<FileOpenerPlugin>("FileOpener");

function getMimeType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".xlsx")) {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  if (lower.endsWith(".csv")) return "text/csv";
  return "*/*";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read file data."));
    reader.readAsDataURL(blob);
  });
}

export async function saveFileLocally(
  fileName: string,
  source: string | Blob
): Promise < SavedFileResult > {
    const mimeType = getMimeType(fileName);

    if (Capacitor.isNativePlatform()) {
      let base64Data: string;
      if (typeof source === "string") {
        if (source.startsWith("data:")) {
          base64Data = source.includes(",") ? source.split(",")[1] : source;
        } else {
          const res = await fetch(source);
          const blob = await res.blob();
          base64Data = await blobToBase64(blob);
        }
      } else {
        base64Data = await blobToBase64(source);
      }

      const relativePath = `SSF-Kondotty/${fileName}`;
      const writeRes = await Filesystem.writeFile({
        path: relativePath,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });

    return {
      savedNative: true,
      fileName,
      location: `Documents/${relativePath}`,
      fileUri: writeRes.uri,
      mimeType,
      folderPath: "Documents/SSF-Kondotty",
    };
  }

    let href = "";
    let revokeAfter = false;
    if (typeof source === "string") {
      href = source;
    } else {
      href = URL.createObjectURL(source);
      revokeAfter = true;
    }

  const a = document.createElement("a");
    a.href = href;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();

    if (revokeAfter) {
      URL.revokeObjectURL(href);
    }

    return {
      savedNative: false,
      fileName,
      location: fileName,
      mimeType,
    };
  }

  export async function openSavedFile(info: SavedFileResult) {
    if (!Capacitor.isNativePlatform()) return;
    await FileOpener.openFile({
      fileUri: info.fileUri,
      mimeType: info.mimeType,
    });
  }

  export async function openSavedFolder(info: SavedFileResult) {
    if (!Capacitor.isNativePlatform()) return;
    await FileOpener.openFolder({
      folderPath: info.folderPath || "Documents/SSF-Kondotty",
    });
  }
