package com.dojomemoria.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;

public class MainActivity extends Activity {
    private WebView webView;
    ValueCallback<Uri[]> fileUploadCallback;
    static final int FILE_CHOOSER_REQ = 1001;
    static final int MIC_REQ = 1002;
    static final int SAVE_REQ = 1003;
    private String pendingSaveText;
    android.webkit.PermissionRequest pendingMic;
    private static String pendingGo = "";
    static synchronized String takePendingGo() { String g = pendingGo; pendingGo = ""; return g == null ? "" : g; }
    private static synchronized void setPendingGo(String g) { pendingGo = g == null ? "" : g; }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (getIntent() != null) setPendingGo(getIntent().getStringExtra("go"));
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#F7F8FA"));

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setMediaPlaybackRequiresUserGesture(false);

        webView.setWebViewClient(new DojoWebViewClient(this));
        webView.setWebChromeClient(new DojoChromeClient(this));
        webView.addJavascriptInterface(new NotifBridge(this), "DojoNative");

        webView.loadUrl("https://appassets.androidplatform.net/index.html");
        setContentView(webView);
    }

    /** Aviso tocado com o app já aberto: vai direto ao destino. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String go = intent == null ? null : intent.getStringExtra("go");
        if (go == null || go.isEmpty() || webView == null) return;
        String js = "window.VR&&VR.go&&VR.go(" + org.json.JSONObject.quote(go) + ")";
        webView.evaluateJavascript(js, null);
    }

    /** Chamado pela ponte JS: abre o seletor "Salvar como" (Downloads, Drive...) sem pedir permissão. */
    void saveDocument(final String name, final String mime, final String text) {
        runOnUiThread(new Runnable() {
            @Override public void run() {
                pendingSaveText = text;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_TITLE, name == null || name.isEmpty() ? "backup.json" : name);
                try {
                    startActivityForResult(i, SAVE_REQ);
                } catch (Exception e) {
                    pendingSaveText = null;
                    android.widget.Toast.makeText(MainActivity.this, "Não foi possível abrir o salvar arquivo.", android.widget.Toast.LENGTH_LONG).show();
                }
            }
        });
    }

    @Override
    protected void onActivityResult(int reqCode, int resCode, Intent data) {
        if (reqCode == SAVE_REQ) {
            String txt = pendingSaveText; pendingSaveText = null;
            if (resCode == RESULT_OK && data != null && data.getData() != null && txt != null) {
                try {
                    java.io.OutputStream os = getContentResolver().openOutputStream(data.getData(), "wt");
                    os.write(txt.getBytes("UTF-8")); os.flush(); os.close();
                    android.widget.Toast.makeText(this, "Backup salvo.", android.widget.Toast.LENGTH_LONG).show();
                } catch (Exception e) {
                    android.widget.Toast.makeText(this, "Erro ao salvar: " + e.getMessage(), android.widget.Toast.LENGTH_LONG).show();
                }
            }
        } else if (reqCode == FILE_CHOOSER_REQ) {
            if (fileUploadCallback != null) {
                Uri[] results = WebChromeClient.FileChooserParams.parseResult(resCode, data);
                fileUploadCallback.onReceiveValue(results);
                fileUploadCallback = null;
            }
        } else {
            super.onActivityResult(reqCode, resCode, data);
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        if (req == MIC_REQ && pendingMic != null) {
            if (res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED)
                pendingMic.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else pendingMic.deny();
            pendingMic = null;
        } else super.onRequestPermissionsResult(req, perms, res);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
