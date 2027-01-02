package app.fittrack.runner;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.view.WindowInsets;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String SITE = "https://fittrack-pied-five.vercel.app";
    private WebView web;
    private boolean visible;
    private boolean awaitingPermission;

    private static boolean trusted(Uri uri) {
        return "https".equals(uri.getScheme()) && "fittrack-pied-five.vercel.app".equals(uri.getAuthority());
    }

    private void stop() {
        RunService.clear();
        stopService(new Intent(this, RunService.class));
    }

    private void start() {
        if (!visible || RunService.session.isEmpty() || awaitingPermission) return;
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED
                || RunService.recording) {
                awaitingPermission = true;
                requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION}, 10);
                return;
            }
        }
        Intent intent = new Intent(this, RunService.class).putExtra("session", RunService.session);
        try {
            if (RunService.recording) {
                startForegroundService(intent);
                if (android.os.Build.VERSION.SDK_INT >= 33 &&
                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED &&
                    !getPreferences(0).getBoolean("notificationAsked", false)) {
                    getPreferences(0).edit().putBoolean("notificationAsked", true).apply();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 11);
                }
            } else startService(intent);
        } catch (SecurityException | IllegalStateException e) { RunService.error = 2; }
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code != 10) return;
        awaitingPermission = false;
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            (!RunService.recording && checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED)) {
            start();
        } else RunService.error = 1;
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        setContentView(web);
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 35) {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            }
            return insets;
        });
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return req.isForMainFrame() && !trusted(req.getUrl());
            }
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) { stop(); }
        });
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "FitTrackGPS", Collections.singleton(SITE),
                (view, message, origin, mainFrame, reply) -> {
                    if (!mainFrame || !trusted(origin)) return;
                    String data = message.getData();
                    if (data == null || !data.matches("(start|locate|read|stop):[a-zA-Z0-9-]{1,64}")) return;
                    String[] parts = data.split(":");
                    String id = parts[1];
                    switch (parts[0]) {
                        case "start": case "locate":
                            stop();
                            RunService.session = id;
                            RunService.recording = "start".equals(parts[0]);
                            start();
                            break;
                        case "read": reply.postMessage(RunService.read(id)); break;
                        case "stop": if (id.equals(RunService.session)) stop(); break;
                    }
                });
        }
        web.loadUrl(SITE + "/running");
    }

    @Override public void onStart() {
        super.onStart();
        visible = true;
        if (!RunService.session.isEmpty() && RunService.error == 0) start();
    }
    @Override public void onStop() {
        visible = false;
        if (!RunService.recording) stopService(new Intent(this, RunService.class));
        super.onStop();
    }
    @Override public void onBackPressed() {
        if (RunService.recording) moveTaskToBack(true);
        else if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
    @Override public void onDestroy() {
        stop();
        web.destroy();
        super.onDestroy();
    }
}
