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

/** Lembretes do Dojo: o app web monta a agenda (JSON) e o Android dispara mesmo com o app fechado. */
final class Notif {
    static final String CHANNEL = "dojo_lembretes";
    static final String ACTION = "com.dojomemoria.app.LEMBRETE";
    static final int MAX = 48;

    private Notif() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("dojo_notif", Context.MODE_PRIVATE);
    }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm != null && nm.getNotificationChannel(CHANNEL) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "Lembretes do Dojo", NotificationManager.IMPORTANCE_DEFAULT);
                ch.setDescription("Diárias, revisões e vilões prestes a evoluir");
                nm.createNotificationChannel(ch);
            }
        }
    }

    @SuppressWarnings("deprecation")
    static void show(Context c, int id, String title, String text) {
        ensureChannel(c);
        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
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

    static void cancelAll(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        for (int i = 0; i < MAX; i++) {
            PendingIntent pi = PendingIntent.getBroadcast(c, i, alarmIntent(c), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (pi != null) { am.cancel(pi); pi.cancel(); }
        }
    }

    static void saveAndSchedule(Context c, String json) {
        prefs(c).edit().putString("plan", json == null ? "[]" : json).apply();
        schedule(c, json);
    }

    static void schedule(Context c, String json) {
        cancelAll(c);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null || json == null) return;
        try {
            JSONArray arr = new JSONArray(json);
            long now = System.currentTimeMillis();
            int slot = 0;
            for (int i = 0; i < arr.length() && slot < MAX; i++) {
                JSONObject o = arr.getJSONObject(i);
                long at = o.optLong("at", 0);
                if (at <= now) continue;
                Intent it = alarmIntent(c);
                it.putExtra("id", 100 + slot);
                it.putExtra("title", o.optString("title", "Dojo da Memória"));
                it.putExtra("text", o.optString("text", ""));
                PendingIntent pi = PendingIntent.getBroadcast(c, slot, it, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                slot++;
            }
        } catch (Exception e) {
            // agenda inválida: ignora (o app reenvia na próxima abertura)
        }
    }
}
