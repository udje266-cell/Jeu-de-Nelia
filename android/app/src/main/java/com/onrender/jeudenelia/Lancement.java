package com.onrender.jeudenelia;

import android.content.ActivityNotFoundException;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;
import com.google.androidbrowserhelper.trusted.LauncherActivity;
import com.google.androidbrowserhelper.trusted.LauncherActivityMetadata;
import com.google.androidbrowserhelper.trusted.WebViewFallbackActivity;

/** Ouvre le jeu en plein écran. Si le navigateur ne répond pas, l'ouvre autrement au lieu de rester bloqué. */
public class Lancement extends LauncherActivity {
    private static final long ATTENTE_MS = 10_000;
    private final Handler horloge = new Handler(Looper.getMainLooper());
    private final Runnable secours = this::ouvrirAutrement;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        if (!isFinishing()) horloge.postDelayed(secours, ATTENTE_MS);
    }

    @Override
    protected void onStop() { // le jeu est affiché par-dessus
        horloge.removeCallbacks(secours);
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        horloge.removeCallbacks(secours);
        super.onDestroy();
    }

    private void ouvrirAutrement() {
        Log.w("Nelia", "Le navigateur ne répond pas, ouverture de secours");
        Uri jeu = getLaunchingUrl();
        String navigateur = CustomTabsClient.getPackageName(this, null);
        if (navigateur != null) {
            try { // même navigateur, donc même progression
                CustomTabsIntent onglet = new CustomTabsIntent.Builder().build();
                onglet.intent.setPackage(navigateur);
                onglet.launchUrl(this, jeu);
                finish();
                return;
            } catch (ActivityNotFoundException | SecurityException e) {
                Log.w("Nelia", "Onglet impossible", e);
            }
        }
        startActivity(WebViewFallbackActivity.createLaunchIntent(this, jeu, LauncherActivityMetadata.parse(this)));
        finish();
    }
}
