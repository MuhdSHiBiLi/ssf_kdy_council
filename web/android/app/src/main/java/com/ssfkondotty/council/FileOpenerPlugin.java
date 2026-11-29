package com.ssfkondotty.council;

import android.content.Intent;
import android.net.Uri;
import android.provider.DocumentsContract;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;

@CapacitorPlugin(name = "FileOpener")
public class FileOpenerPlugin extends Plugin {

    @PluginMethod
    public void openSavedLocation(PluginCall call) {
        String fileUriStr = call.getString("fileUri", "");
        String mimeType = call.getString("mimeType", "*/*");
        String folderPath = call.getString("folderPath", "Documents/SSF-Kondotty");

        // Open the downloaded file directly in the same task stack so Back returns to the app
        try {
            if (fileUriStr != null && !fileUriStr.isEmpty()) {
                Uri parsed = Uri.parse(fileUriStr);
                String path = parsed.getPath();
                if (path != null) {
                    File file = new File(path);
                    if (file.exists()) {
                        Uri contentUri = FileProvider.getUriForFile(
                                getContext(),
                                getContext().getPackageName() + ".fileprovider",
                                file
                        );
                        Intent fileIntent = new Intent(Intent.ACTION_VIEW);
                        fileIntent.setDataAndType(contentUri, mimeType);
                        fileIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        getActivity().startActivity(fileIntent);
                        call.resolve(new JSObject().put("opened", "file"));
                        return;
                    }
                }
            }
        } catch (Exception ignored) {
            // Fall through to folder view if no viewer exists for this mime type
        }

        try {
            Uri docUri = DocumentsContract.buildDocumentUri(
                    "com.android.externalstorage.documents",
                    "primary:" + folderPath
            );
            Intent folderIntent = new Intent(Intent.ACTION_VIEW);
            folderIntent.setDataAndType(docUri, "vnd.android.document/directory");
            folderIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(folderIntent);
            call.resolve(new JSObject().put("opened", "folder"));
        } catch (Exception e) {
            call.reject("Could not open file or folder: " + e.getMessage());
        }
    }
}
