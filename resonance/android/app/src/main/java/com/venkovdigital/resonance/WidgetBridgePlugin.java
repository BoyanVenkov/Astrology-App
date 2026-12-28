package com.venkovdigital.resonance;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lets the web app hand the home-screen widget its next few days (see src/lib/widget.ts). */
@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        Context context = getContext();
        context.getSharedPreferences(ResonanceWidget.PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString("days", call.getString("days", "{}"))
                .putString("streak", call.getString("streak", ""))
                .putString("fallback", call.getString("fallback", ""))
                .apply();
        ResonanceWidget.refreshAll(context);
        call.resolve();
    }

    /** Ask the launcher to place the widget (Android 8+; the system shows its own "Add" prompt). */
    @PluginMethod
    public void pin(PluginCall call) {
        Context context = getContext();
        boolean requested = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AppWidgetManager manager = context.getSystemService(AppWidgetManager.class);
            if (manager != null && manager.isRequestPinAppWidgetSupported()) {
                requested = manager.requestPinAppWidget(
                        new ComponentName(context, ResonanceWidget.class), null, null);
            }
        }
        JSObject result = new JSObject();
        result.put("requested", requested);
        call.resolve(result);
    }
}
