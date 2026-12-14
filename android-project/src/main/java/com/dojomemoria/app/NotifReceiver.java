package com.dojomemoria.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Dispara o lembrete agendado e, depois de reiniciar o celular, refaz a agenda salva. */
public class NotifReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || "android.intent.action.MY_PACKAGE_REPLACED".equals(a)) {
            Notif.rescheduleAll(c);
            return;
        }
        if (Notif.ACTION.equals(a)) {
            Notif.show(c, i.getIntExtra("id", 100), i.getStringExtra("title"), i.getStringExtra("text"), i.getStringExtra("go"), i.getBooleanExtra("vr", false));
        }
    }
}
