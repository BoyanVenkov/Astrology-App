package com.venkovdigital.resonance;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * "Resonance · Today" home-screen widget. It only displays what the app
 * writes through WidgetBridgePlugin: the next few days' hand-written
 * headline, keyed by local date, so it stays current for a week without the
 * app being opened. Tapping it opens the app.
 */
public class ResonanceWidget extends AppWidgetProvider {

    static final String PREFS = "resonance_widget";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) render(context, manager, id);
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, ResonanceWidget.class));
        for (int id : ids) render(context, manager, id);
    }

    private static void render(Context context, AppWidgetManager manager, int id) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());

        String eyebrow = "";
        String title = prefs.getString("fallback", "");
        if (title == null || title.isEmpty()) title = context.getString(R.string.widget_fallback);
        String line = "";
        try {
            JSONObject day = new JSONObject(prefs.getString("days", "{}")).optJSONObject(today);
            if (day != null) {
                eyebrow = day.optString("eyebrow", "");
                title = day.optString("title", title);
                line = day.optString("line", "");
            }
        } catch (JSONException ignored) {
            // nothing written yet: show the fallback
        }
        String streak = prefs.getString("streak", "");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_today);
        views.setTextViewText(R.id.widget_eyebrow, eyebrow);
        views.setViewVisibility(R.id.widget_eyebrow, eyebrow.isEmpty() ? View.GONE : View.VISIBLE);
        views.setTextViewText(R.id.widget_title, title);
        views.setTextViewText(R.id.widget_line, line);
        views.setViewVisibility(R.id.widget_line, line.isEmpty() || line.equals(title) ? View.GONE : View.VISIBLE);
        views.setTextViewText(R.id.widget_streak, streak);
        views.setViewVisibility(R.id.widget_streak, streak == null || streak.isEmpty() ? View.GONE : View.VISIBLE);

        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(
                context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, tap);

        manager.updateAppWidget(id, views);
    }
}
