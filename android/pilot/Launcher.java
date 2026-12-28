package com.softorik.worldmirror.pilot;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;
import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
import java.util.Collections;

public final class Launcher extends Activity {
    private static final Uri HOME = Uri.parse("https://worldmirror-gold.vercel.app/");
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean bound;
    private final CustomTabsServiceConnection service = new CustomTabsServiceConnection() {
        @Override public void onCustomTabsServiceConnected(ComponentName name, CustomTabsClient client) {
            if (isFinishing() || isDestroyed()) return;
            try {
                client.warmup(0);
                CustomTabsSession session = client.newSession(null);
                if (session == null) { fallback(); return; }
                // Use normal system bars and match the app strip and bottom tabs.
                CustomTabColorSchemeParams bars = new CustomTabColorSchemeParams.Builder()
                    .setToolbarColor(0xfffbfcfd)
                    .setNavigationBarColor(0xfffbfcfd)
                    .setNavigationBarDividerColor(0xffebedef)
                    .build();
                new TrustedWebActivityIntentBuilder(HOME)
                    .setColorScheme(CustomTabsIntent.COLOR_SCHEME_LIGHT)
                    .setDefaultColorSchemeParams(bars)
                    .build(session).launchTrustedWebActivity(Launcher.this);
                finish();
            } catch (RuntimeException error) { fallback(); }
        }
        @Override public void onServiceDisconnected(ComponentName name) { fallback(); }
    };
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            String provider = CustomTabsClient.getPackageName(this, Collections.singletonList("com.android.chrome"));
            bound = provider != null && CustomTabsClient.bindCustomTabsService(this, provider, service);
            if (bound) handler.postDelayed(this::fallback, 4000);
            else fallback();
        } catch (RuntimeException error) { fallback(); }
    }
    private void fallback() {
        if (isFinishing() || isDestroyed()) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, HOME)); }
        catch (RuntimeException missing) { Toast.makeText(this, "Please install a web browser.", Toast.LENGTH_LONG).show(); }
        finish();
    }
    @Override protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (bound) unbindService(service);
        super.onDestroy();
    }
}
