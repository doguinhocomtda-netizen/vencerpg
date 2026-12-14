package com.dojomemoria.app;

import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import android.webkit.JavascriptInterface;

/** Exposto ao app web como window.DojoNative (só a página local do app é carregada no WebView). */
public class NotifBridge {
    private final Activity act;

    NotifBridge(Activity a) { act = a; }

    @JavascriptInterface
    public void schedule(String json) { Notif.saveAndSchedule(act.getApplicationContext(), "dojo", json); }

    /** Agenda do Vencerpg (slots próprios: não apaga a do Dojo embutido). Itens {at,title,text,go}. */
    @JavascriptInterface
    public void scheduleVr(String json) { Notif.saveAndSchedule(act.getApplicationContext(), "vr", json); }

    /** Destino do aviso tocado com o app fechado (lido uma vez pelo app web ao abrir). */
    @JavascriptInterface
    public String takeGo() { return MainActivity.takePendingGo(); }

    @JavascriptInterface
    public boolean permitted() {
        if (Build.VERSION.SDK_INT >= 33) {
            return act.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    @JavascriptInterface
    public void requestPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            act.runOnUiThread(new Runnable() {
                @Override public void run() {
                    act.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2001);
                }
            });
        }
    }

    /** Salvar arquivo (backup): abre o "Salvar como" do Android; o WebView ignora <a download>. */
    @JavascriptInterface
    public void saveFile(String name, String text) {
        String mime = name != null && name.toLowerCase().endsWith(".json") ? "application/json" : "text/plain";
        ((MainActivity) act).saveDocument(name, mime, text);
    }

    @JavascriptInterface
    public boolean canSave() { return true; }

    @JavascriptInterface
    public void test(String title, String text) { Notif.show(act.getApplicationContext(), 99, title, text, "", true); }
}
