package com.softorik.worldmirror.pilot;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;
import android.view.WindowManager;
import androidx.browser.trusted.TrustedWebActivityDisplayMode;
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
                // Hide system bars again after a swipe, keeping controls clear of the camera cutout.
                new TrustedWebActivityIntentBuilder(HOME)
                    .setDisplayMode(new TrustedWebActivityDisplayMode.ImmersiveMode(
                        true, WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_NEVER))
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
