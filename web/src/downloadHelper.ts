import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";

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
): Promise<{ savedNative: boolean; location: string }> {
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
    await Filesystem.writeFile({
      path: relativePath,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });

    return { savedNative: true, location: `Documents/${relativePath}` };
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

  return { savedNative: false, location: fileName };
}
