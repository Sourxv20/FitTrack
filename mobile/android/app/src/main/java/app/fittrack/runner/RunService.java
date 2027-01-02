package app.fittrack.runner;

import android.app.*;
import android.content.Intent;
import android.location.*;
import android.os.Bundle;
import android.os.IBinder;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayDeque;

// All callbacks, including WebView messages, run on the main thread.
// Keep pending samples in this process only, never expose them to another run.
public final class RunService extends Service implements LocationListener {
    static String session = "";
    static boolean recording;
    static int error;
    private static final ArrayDeque<JSONObject> pending = new ArrayDeque<>();
    private LocationManager manager;

    static void clear() {
        session = "";
        error = 0;
        recording = false;
        pending.clear();
    }

    static String read(String id) {
        JSONArray points = new JSONArray();
        boolean current = id.equals(session);
        if (current) {
            while (!pending.isEmpty() && points.length() < 256) points.put(pending.remove());
        }
        return "{\"id\":" + JSONObject.quote(id) + ",\"points\":" + points +
            ",\"error\":" + (current ? error : 3) + "}";
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || "stop".equals(intent.getAction())) {
            clear();
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!session.equals(intent.getStringExtra("session"))) {
            stopSelf(startId);
            return START_NOT_STICKY;
        }
        try {
            if (recording) {
                NotificationManager notifications = getSystemService(NotificationManager.class);
                notifications.createNotificationChannel(new NotificationChannel(
                    "running", "GPS recording", NotificationManager.IMPORTANCE_LOW));
                PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
                    PendingIntent.FLAG_IMMUTABLE);
                PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, RunService.class)
                    .setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
                startForeground(1, new Notification.Builder(this, "running")
                    .setContentTitle("FitTrack is recording your run")
                    .setContentText("GPS remains active with the screen locked.")
                    .setSmallIcon(android.R.drawable.ic_menu_mylocation)
                    .setContentIntent(open).setOngoing(true)
                    .addAction(new Notification.Action.Builder(null, "Stop GPS", stop).build()).build());
            }
            manager = getSystemService(LocationManager.class);
            manager.removeUpdates(this);
            boolean enabled = false;
            for (String provider : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
                if (manager.isProviderEnabled(provider)) {
                    manager.requestLocationUpdates(provider, 1000, 0f, this);
                    enabled = true;
                }
            }
            if (!enabled) { error = 2; stopSelf(); }
        } catch (SecurityException e) { error = 1; stopSelf(); }
        return START_NOT_STICKY;
    }

    @Override public void onLocationChanged(Location fix) {
        if (session.isEmpty() || !fix.hasAccuracy()) return;
        try {
            JSONObject sample = new JSONObject().put("latitude", fix.getLatitude())
                .put("longitude", fix.getLongitude()).put("accuracy", fix.getAccuracy())
                .put("timestamp", fix.getTime());
            if (fix.hasAltitude()) sample.put("altitude", fix.getAltitude());
            if (fix.hasSpeed()) sample.put("speed", fix.getSpeed());
            if (pending.size() >= 43200) pending.remove();
            pending.add(sample);
        } catch (org.json.JSONException ignored) { /* Discard non-finite sensor data. */ }
    }
    @Override public void onProviderEnabled(String provider) {}
    @Override public void onProviderDisabled(String provider) {}
    @Override public void onStatusChanged(String provider, int status, Bundle extras) {}
    @Override public void onDestroy() {
        if (manager != null) manager.removeUpdates(this);
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
