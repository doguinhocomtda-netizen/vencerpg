package com.dojomemoria.app;

import android.content.Intent;
import android.net.Uri;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

public class DojoChromeClient extends WebChromeClient {
    private final MainActivity host;

    public DojoChromeClient(MainActivity host) {
        this.host = host;
    }

    @Override
    public boolean onShowFileChooser(WebView wv, ValueCallback<Uri[]> cb, WebChromeClient.FileChooserParams params) {
        if (host.fileUploadCallback != null) {
            host.fileUploadCallback.onReceiveValue(null);
        }
        host.fileUploadCallback = cb;
        // .json/.txt/.csv: o Android costuma marcar esses arquivos como "genéricos" e o filtro por tipo
        // os deixa cinza no seletor. Para eles, abrimos o seletor sem filtro (*/*); mídia segue com o filtro.
        boolean anyFile = false;
        String[] acc = params.getAcceptTypes();
        if (acc != null) for (String a : acc) {
            if (a == null) continue;
            String t = a.trim().toLowerCase();
            if (t.startsWith(".") || t.contains("json") || t.startsWith("text/")) anyFile = true;
        }
        Intent intent;
        if (anyFile) {
            intent = new Intent(Intent.ACTION_GET_CONTENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*");
        } else {
            intent = params.createIntent();
        }
        try {
            host.startActivityForResult(intent, MainActivity.FILE_CHOOSER_REQ);
        } catch (Exception e) {
            host.fileUploadCallback = null;
            return false;
        }
        return true;
    }

    // v11.2 · gravação do protégé: o WebView pede o microfone; o app pede a permissão ao Android se faltar.
    @Override
    public void onPermissionRequest(final PermissionRequest req) {
        host.runOnUiThread(() -> {
            boolean wantsMic = false;
            for (String r : req.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) wantsMic = true;
            if (!wantsMic) { req.deny(); return; }
            if (Build.VERSION.SDK_INT >= 23 && host.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                host.pendingMic = req;
                host.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MainActivity.MIC_REQ);
            } else {
                req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            }
        });
    }
}
