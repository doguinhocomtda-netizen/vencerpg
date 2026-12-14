package com.dojomemoria.app;

import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.InputStream;

public class DojoWebViewClient extends WebViewClient {
    private final MainActivity host;

    public DojoWebViewClient(MainActivity host) {
        this.host = host;
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (uri != null && "appassets.androidplatform.net".equals(uri.getHost())) {
            String path = uri.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) {
                path = "/index.html";
            }
            String assetPath = "www" + path;
            String mime = guessMime(path);
            try {
                InputStream stream = host.getAssets().open(assetPath);
                return new WebResourceResponse(mime, "UTF-8", stream);
            } catch (Exception ignored) {
                return null;
            }
        }
        return super.shouldInterceptRequest(view, request);
    }

    private String guessMime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".ogg")) return "audio/ogg";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".woff")) return "font/woff";
        if (path.endsWith(".mjs")) return "application/javascript";
        return "application/octet-stream";
    }
}
