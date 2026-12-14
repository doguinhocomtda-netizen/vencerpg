package com.dojomemoria.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** Lembretes: o app web monta a agenda (JSON) e o Android dispara mesmo com o app fechado.
 *  Duas origens com slots separados: "dojo" (Dojo embutido, slots 0-11) e "vr" (Vencerpg, slots 12-47). */
final class Notif {
    static final String CHANNEL = "dojo_lembretes";
    static final String CHANNEL_VR = "vr_lembretes";
    static final String ACTION = "com.dojomemoria.app.LEMBRETE";
    static final int MAX = 48;
    static final int DOJO_FROM = 0, DOJO_N = 12, VR_FROM = 12, VR_N = 36;

    private Notif() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("dojo_notif", Context.MODE_PRIVATE);
    }
    static String key(String origin) { return "vr".equals(origin) ? "plan_vr" : "plan"; }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm == null) return;
            if (nm.getNotificationChannel(CHANNEL) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "Lembretes do Dojo", NotificationManager.IMPORTANCE_DEFAULT);
                ch.setDescription("Diárias, revisões e vilões prestes a evoluir");
                nm.createNotificationChannel(ch);
            }
            if (nm.getNotificationChannel(CHANNEL_VR) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL_VR, "Lembretes do Vencerpg", NotificationManager.IMPORTANCE_DEFAULT);
                ch.setDescription("Deveres, vilões, cartas, memorização e check-in do Reflexo");
                nm.createNotificationChannel(ch);
            }
        }
    }

    static void show(Context c, int id, String title, String text) { show(c, id, title, text, null, false); }

    @SuppressWarnings("deprecation")
    static void show(Context c, int id, String title, String text, String go, boolean vr) {
        ensureChannel(c);
        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (go != null && !go.isEmpty()) open.putExtra("go", go);
        PendingIntent pi = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, vr ? CHANNEL_VR : CHANNEL) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_notif)
         .setContentTitle(title)
         .setContentText(text)
         .setStyle(new Notification.BigTextStyle().bigText(text))
         .setAutoCancel(true)
         .setContentIntent(pi);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(id, b.build());
    }

    private static Intent alarmIntent(Context c) {
        Intent it = new Intent(c, NotifReceiver.class);
        it.setAction(ACTION);
        return it;
    }

    static void cancel(Context c, int from, int n) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        for (int i = from; i < from + n; i++) {
            PendingIntent pi = PendingIntent.getBroadcast(c, i, alarmIntent(c), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (pi != null) { am.cancel(pi); pi.cancel(); }
        }
    }

    static void saveAndSchedule(Context c, String json) { saveAndSchedule(c, "dojo", json); }

    static void saveAndSchedule(Context c, String origin, String json) {
        prefs(c).edit().putString(key(origin), json == null ? "[]" : json).apply();
        schedule(c, origin, json);
    }

    static void rescheduleAll(Context c) {
        schedule(c, "dojo", prefs(c).getString("plan", "[]"));
        schedule(c, "vr", prefs(c).getString("plan_vr", "[]"));
    }

    static void schedule(Context c, String origin, String json) {
        boolean vr = "vr".equals(origin);
        int from = vr ? VR_FROM : DOJO_FROM, n = vr ? VR_N : DOJO_N;
        cancel(c, from, n);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null || json == null) return;
        try {
            JSONArray arr = new JSONArray(json);
            long now = System.currentTimeMillis();
            int slot = 0;
            for (int i = 0; i < arr.length() && slot < n; i++) {
                JSONObject o = arr.getJSONObject(i);
                long at = o.optLong("at", 0);
                if (at <= now) continue;
                Intent it = alarmIntent(c);
                it.putExtra("id", 100 + from + slot);
                it.putExtra("title", o.optString("title", vr ? "Vencerpg" : "Dojo da Memória"));
                it.putExtra("text", o.optString("text", ""));
                it.putExtra("go", o.optString("go", ""));
                it.putExtra("vr", vr);
                PendingIntent pi = PendingIntent.getBroadcast(c, from + slot, it, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                slot++;
            }
        } catch (Exception e) {
            // agenda inválida: ignora (o app reenvia na próxima abertura)
        }
    }
}
