import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  Image as ImageIcon,
} from "lucide-react";
import {
  listSavedFiles,
  openSavedFileOrFolder,
  SavedFileResult,
  SavedFolderFile,
} from "../downloadHelper";

interface DownloadSuccessModalProps {
  info: SavedFileResult | null;
  onClose: () => void;
}

function formatBytes(bytes?: number) {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DownloadSuccessModal({
  info,
  onClose,
}: DownloadSuccessModalProps) {
  const [folderViewOpen, setFolderViewOpen] = useState(false);
  const [folderFiles, setFolderFiles] = useState<SavedFolderFile[]>([]);
  const [loadingFolder, setLoadingFolder] = useState(false);

  useEffect(() => {
    if (!info) {
      setFolderViewOpen(false);
      setFolderFiles([]);
    }
  }, [info]);

  useEffect(() => {
    if (!folderViewOpen) return;
    window.history.pushState({ savedFolderOpen: true }, "");
    const onPopState = () => {
      setFolderViewOpen(false);
      onClose();
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, [folderViewOpen, onClose]);

  if (!info) return null;

  const handleOpenFile = async () => {
    try {
      await openSavedFileOrFolder(info);
    } catch {
      // Ignore if no viewer is available
    } finally {
      onClose();
    }
  };

  const handleOpenFolder = async () => {
    setFolderViewOpen(true);
    setLoadingFolder(true);
    try {
      const files = await listSavedFiles();
      setFolderFiles(files);
    } catch {
      setFolderFiles([]);
    } finally {
      setLoadingFolder(false);
    }
  };

  const handleOpenListedFile = async (file: SavedFolderFile) => {
    try {
      await openSavedFileOrFolder({
        savedNative: true,
        fileName: file.name,
        location: `Documents/SSF-Kondotty/${file.name}`,
        fileUri: file.uri,
        mimeType: file.mimeType,
        folderPath: "Documents/SSF-Kondotty",
      });
    } catch {
      // Ignore if no viewer is available
    }
  };

  const closeAll = () => {
    setFolderViewOpen(false);
    onClose();
  };

  if (folderViewOpen) {
    return (
      <div className="fixed inset-0 z-[60] flex flex-col bg-canvas">
        <header className="flex items-center justify-between gap-3 px-4 py-3.5 bg-surface border-b border-line">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={closeAll}
              className="p-2 -ml-1 rounded-xl border border-line bg-canvas text-ink hover:bg-surface cursor-pointer shrink-0"
              aria-label="Back to app"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink truncate">
                Saved Files
              </p>
              <p className="text-[11px] font-mono text-emerald-brand truncate">
                Documents/SSF-Kondotty
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAll}
            className="px-3 py-1.5 rounded-xl bg-emerald-brand text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            Back to App
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loadingFolder ? (
            <p className="text-xs text-ink-muted text-center py-8">
              Loading saved files...
            </p>
          ) : folderFiles.length === 0 ? (
            <p className="text-xs text-ink-muted text-center py-8">
              No saved files found in Documents/SSF-Kondotty.
            </p>
          ) : (
            folderFiles.map((file) => {
              const isImage = file.mimeType.startsWith("image/");
              return (
                <button
                  key={file.uri || file.name}
                  type="button"
                  onClick={() => handleOpenListedFile(file)}
                  className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface border border-line hover:border-emerald-brand/40 text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-emerald-brand/10 text-emerald-brand flex items-center justify-center shrink-0">
                      {isImage ? (
                        <ImageIcon className="w-4 h-4" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {file.name}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {formatBytes(file.size) || "Tap to open"}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-ink-muted shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-sm bg-surface border border-line rounded-2xl p-6 shadow-xl text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-brand/10 text-emerald-brand flex items-center justify-center">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-display text-lg font-bold text-ink">
            Downloaded Successfully
          </h3>
          <p className="text-xs font-semibold text-ink break-all">
            {info.fileName}
          </p>
          <p className="text-xs text-ink-muted leading-relaxed break-all">
            Saved to{" "}
            <span className="font-mono text-emerald-brand font-semibold">
              {info.location}
            </span>
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-2 rounded-xl border border-line bg-canvas hover:bg-surface text-xs font-semibold text-ink cursor-pointer"
          >
            OK
          </button>
          {info.savedNative && (
            <>
              <button
                type="button"
                onClick={handleOpenFile}
                className="py-2.5 px-2 rounded-xl border border-emerald-brand/40 bg-emerald-brand/10 hover:bg-emerald-brand/15 text-emerald-brand text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Open File</span>
              </button>
              <button
                type="button"
                onClick={handleOpenFolder}
                className="py-2.5 px-2 rounded-xl bg-emerald-brand hover:bg-emerald-hover text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Open Folder</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
