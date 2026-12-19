package com.snaprecall.app;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Native Android MediaStore Scanner for SnapRecall.
 * Requests READ_MEDIA_IMAGES (Android 13+) or READ_EXTERNAL_STORAGE (Android <= 12)
 * and reads the user's Screenshots folder (or entire Gallery) directly on-device.
 */
@CapacitorPlugin(
    name = "ScreenshotsScanner",
    permissions = {
        @Permission(alias = "photos", strings = { Manifest.permission.READ_MEDIA_IMAGES }),
        @Permission(alias = "legacyStorage", strings = { Manifest.permission.READ_EXTERNAL_STORAGE }),
        @Permission(alias = "mic", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class ScreenshotsScannerPlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private ActivityResultLauncher<IntentSenderRequest> deleteLauncher;
    private PluginCall pendingDeleteCall;

    @Override
    public void load() {
        super.load();
        deleteLauncher = getBridge().registerForActivityResult(
            new ActivityResultContracts.StartIntentSenderForResult(),
            result -> {
                if (pendingDeleteCall == null) return;
                PluginCall saved = pendingDeleteCall;
                pendingDeleteCall = null;
                JSObject res = new JSObject();
                res.put("deleted", result.getResultCode() == Activity.RESULT_OK);
                saved.resolve(res);
            }
        );
    }

    private String getRequiredAlias() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU ? "photos" : "legacyStorage";
    }

    private SpeechRecognizer speechRecognizer;

    @PluginMethod
    public void listenWithMic(PluginCall call) {
        if (getPermissionState("mic") != PermissionState.GRANTED) {
            requestPermissionForAlias("mic", call, "onMicPermissionResult");
            return;
        }
        startInAppSpeech(call);
    }

    @PluginMethod
    public void stopMic(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (speechRecognizer != null) {
                try {
                    speechRecognizer.stopListening();
                } catch (Exception ignored) {}
            }
            call.resolve();
        });
    }

    @PermissionCallback
    private void onMicPermissionResult(PluginCall call) {
        if (getPermissionState("mic") == PermissionState.GRANTED) {
            startInAppSpeech(call);
        } else {
            call.reject("Microphone permission denied. Please allow mic access in Android Settings.");
        }
    }

    private void startInAppSpeech(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                    call.reject("Speech recognition unavailable on this device.");
                    return;
                }
                if (speechRecognizer != null) {
                    speechRecognizer.destroy();
                    speechRecognizer = null;
                }

                speechRecognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                speechRecognizer.setRecognitionListener(new RecognitionListener() {
                    @Override public void onReadyForSpeech(Bundle params) {}
                    @Override public void onBeginningOfSpeech() {}
                    @Override public void onRmsChanged(float rmsdB) {}
                    @Override public void onBufferReceived(byte[] buffer) {}
                    @Override public void onEndOfSpeech() {}

                    @Override
                    public void onError(int error) {
                        JSObject ev = new JSObject();
                        ev.put("error", "Voice error (" + error + ")");
                        notifyListeners("voiceEnd", ev);
                    }

                    @Override
                    public void onResults(Bundle results) {
                        ArrayList<String> matches = results != null
                            ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            : null;
                        String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                        JSObject ev = new JSObject();
                        ev.put("text", text);
                        ev.put("isFinal", true);
                        notifyListeners("voiceResult", ev);
                        notifyListeners("voiceEnd", new JSObject());
                    }

                    @Override
                    public void onPartialResults(Bundle partialResults) {
                        ArrayList<String> matches = partialResults != null
                            ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            : null;
                        String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                        if (!text.isEmpty()) {
                            JSObject ev = new JSObject();
                            ev.put("text", text);
                            ev.put("isFinal", false);
                            notifyListeners("voiceResult", ev);
                        }
                    }

                    @Override public void onEvent(int eventType, Bundle params) {}
                });

                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(
                    RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                    RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                );
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                speechRecognizer.startListening(intent);
                call.resolve(new JSObject());
            } catch (Exception e) {
                call.reject("Could not start in-app voice search.", e);
            }
        });
    }

    @PluginMethod
    public void listGalleryBuckets(PluginCall call) {
        String alias = getRequiredAlias();
        if (getPermissionState(alias) != PermissionState.GRANTED) {
            requestPermissionForAlias(alias, call, "onBucketsPermissionResult");
            return;
        }
        runBucketsQuery(call);
    }

    @PermissionCallback
    private void onBucketsPermissionResult(PluginCall call) {
        String alias = getRequiredAlias();
        if (getPermissionState(alias) == PermissionState.GRANTED) {
            runBucketsQuery(call);
        } else {
            call.reject("Gallery permission denied. Please allow Photos access in Settings.");
        }
    }

    private void runBucketsQuery(PluginCall call) {
        executor.execute(() -> {
            ContentResolver resolver = getContext().getContentResolver();
            String[] projection = new String[] {
                MediaStore.Images.Media.BUCKET_DISPLAY_NAME,
                MediaStore.Images.Media.SIZE
            };
            Uri collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
            Map<String, Integer> counts = new HashMap<>();

            try (Cursor cursor = resolver.query(collection, projection, null, null, null)) {
                if (cursor != null) {
                    int bucketCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.BUCKET_DISPLAY_NAME);
                    int sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.SIZE);
                    while (cursor.moveToNext()) {
                        long sz = cursor.getLong(sizeCol);
                        if (sz <= 0 || sz > 14L * 1024L * 1024L) continue;
                        String b = cursor.getString(bucketCol);
                        String name = (b == null || b.trim().isEmpty()) ? "Other" : b.trim();
                        counts.put(name, counts.getOrDefault(name, 0) + 1);
                    }
                }

                ArrayList<Map.Entry<String, Integer>> list = new ArrayList<>(counts.entrySet());
                list.sort((a, b) -> {
                    boolean aShot = a.getKey().toLowerCase(Locale.US).contains("screenshot");
                    boolean bShot = b.getKey().toLowerCase(Locale.US).contains("screenshot");
                    if (aShot != bShot) return aShot ? -1 : 1;
                    return Integer.compare(b.getValue(), a.getValue());
                });

                JSArray buckets = new JSArray();
                for (Map.Entry<String, Integer> entry : list) {
                    JSObject obj = new JSObject();
                    obj.put("name", entry.getKey());
                    obj.put("count", entry.getValue());
                    buckets.put(obj);
                }

                JSObject res = new JSObject();
                res.put("buckets", buckets);
                call.resolve(res);
            } catch (Exception e) {
                call.reject("Failed to list gallery folders: " + e.getMessage(), e);
            }
        });
    }

    @PluginMethod
    public void scanScreenshots(PluginCall call) {
        String alias = getRequiredAlias();
        if (getPermissionState(alias) != PermissionState.GRANTED) {
            requestPermissionForAlias(alias, call, "onMediaPermissionResult");
            return;
        }
        runMediaQuery(call);
    }

    @PermissionCallback
    private void onMediaPermissionResult(PluginCall call) {
        String alias = getRequiredAlias();
        if (getPermissionState(alias) == PermissionState.GRANTED) {
            runMediaQuery(call);
        } else {
            call.reject("Gallery permission denied. Please allow Photos access in Settings.");
        }
    }

    private void runMediaQuery(PluginCall call) {
        final String mode = call.getString("mode", "screenshots");
        final int limit = Math.max(1, Math.min(60, call.getInt("limit", 40)));
        final int offset = Math.max(0, call.getInt("offset", 0));

        final Set<String> selectedBuckets = new HashSet<>();
        try {
            JSArray arr = call.getArray("buckets");
            if (arr != null) {
                for (int i = 0; i < arr.length(); i++) {
                    String b = arr.optString(i, "").trim();
                    if (!b.isEmpty()) selectedBuckets.add(b.toLowerCase(Locale.US));
                }
            }
        } catch (Exception ignored) {}

        executor.execute(() -> {
            JSArray items = new JSArray();
            ContentResolver resolver = getContext().getContentResolver();

            String[] projection = new String[] {
                MediaStore.Images.Media._ID,
                MediaStore.Images.Media.DISPLAY_NAME,
                MediaStore.Images.Media.MIME_TYPE,
                MediaStore.Images.Media.DATE_MODIFIED,
                MediaStore.Images.Media.BUCKET_DISPLAY_NAME,
                MediaStore.Images.Media.SIZE
            };

            String sortOrder = MediaStore.Images.Media.DATE_MODIFIED + " DESC";
            Uri collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
            int matchedIndex = 0;
            boolean hasMore = false;

            try (Cursor cursor = resolver.query(collection, projection, null, null, sortOrder)) {
                if (cursor != null) {
                    int idCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media._ID);
                    int nameCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.DISPLAY_NAME);
                    int mimeCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.MIME_TYPE);
                    int dateCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_MODIFIED);
                    int bucketCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.BUCKET_DISPLAY_NAME);
                    int sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.SIZE);

                    boolean screenshotsOnly = "screenshots".equalsIgnoreCase(mode) && selectedBuckets.isEmpty();
                    int count = 0;

                    while (cursor.moveToNext()) {
                        String filename = cursor.getString(nameCol);
                        String bucket = cursor.getString(bucketCol);
                        long fileSize = cursor.getLong(sizeCol);

                        if (filename == null || fileSize <= 0 || fileSize > 14L * 1024L * 1024L) {
                            continue;
                        }

                        String bucketName = (bucket == null || bucket.trim().isEmpty()) ? "Other" : bucket.trim();
                        String bucketLow = bucketName.toLowerCase(Locale.US);

                        if (!selectedBuckets.isEmpty()) {
                            if (!selectedBuckets.contains(bucketLow)) continue;
                        } else if (screenshotsOnly) {
                            String nameLow = filename.toLowerCase(Locale.US);
                            boolean isShot = bucketLow.contains("screenshot") || nameLow.contains("screenshot");
                            if (!isShot) continue;
                        }

                        if (matchedIndex < offset) {
                            matchedIndex++;
                            continue;
                        }
                        matchedIndex++;

                        if (count >= limit) {
                            hasMore = true;
                            break;
                        }

                        long id = cursor.getLong(idCol);
                        String mime = cursor.getString(mimeCol);
                        if (mime == null || mime.isEmpty()) mime = "image/png";
                        long dateSec = cursor.getLong(dateCol);
                        Uri contentUri = ContentUris.withAppendedId(collection, id);

                        byte[] bytes = readUriBytes(resolver, contentUri);
                        if (bytes == null || bytes.length == 0) continue;

                        JSObject obj = new JSObject();
                        obj.put("filename", filename);
                        obj.put("mimeType", mime);
                        obj.put("capturedAt", dateSec > 0 ? dateSec * 1000L : System.currentTimeMillis());
                        obj.put("base64", Base64.encodeToString(bytes, Base64.NO_WRAP));
                        items.put(obj);
                        count++;
                    }
                }

                JSObject result = new JSObject();
                result.put("items", items);
                result.put("count", items.length());
                result.put("hasMore", hasMore);
                call.resolve(result);
            } catch (Exception e) {
                call.reject("Failed to scan gallery: " + e.getMessage(), e);
            }
        });
    }

    private byte[] readUriBytes(ContentResolver resolver, Uri uri) {
        try (InputStream is = resolver.openInputStream(uri)) {
            if (is == null) return null;
            Bitmap bmp = BitmapFactory.decodeStream(is);
            if (bmp == null) return null;

            int maxDim = 1440;
            int w = bmp.getWidth();
            int h = bmp.getHeight();
            if (w > maxDim || h > maxDim) {
                float scale = (float) maxDim / Math.max(w, h);
                Bitmap scaled = Bitmap.createScaledBitmap(
                    bmp,
                    Math.max(1, Math.round(w * scale)),
                    Math.max(1, Math.round(h * scale)),
                    true
                );
                if (scaled != bmp) bmp.recycle();
                bmp = scaled;
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.JPEG, 86, baos);
            bmp.recycle();
            return baos.toByteArray();
        } catch (Exception ignored) {
            return null;
        }
    }

    @PluginMethod
    public void shareImage(PluginCall call) {
        String base64 = call.getString("base64");
        String filename = call.getString("filename", "SnapRecall.jpg");
        String mimeType = call.getString("mimeType", "image/jpeg");
        String target = call.getString("target", "system");

        if (base64 == null || base64.isEmpty()) {
            call.reject("Missing image data");
            return;
        }

        try {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            String safeName = filename.replaceAll("[^a-zA-Z0-9._-]", "_");
            if (safeName.isEmpty()) safeName = "SnapRecall.jpg";

            File cacheDir = new File(getContext().getCacheDir(), "shared_images");
            if (!cacheDir.exists()) cacheDir.mkdirs();
            File outFile = new File(cacheDir, safeName);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }

            Uri contentUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                outFile
            );

            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType(mimeType);
            shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            String[] candidatePackages = getPackagesForTarget(target);
            String matchedPkg = null;
            if (candidatePackages != null) {
                for (String pkg : candidatePackages) {
                    if (getContext().getPackageManager().getLaunchIntentForPackage(pkg) != null) {
                        matchedPkg = pkg;
                        break;
                    }
                }
            }

            Intent launchIntent;
            if (matchedPkg != null) {
                shareIntent.setPackage(matchedPkg);
                launchIntent = shareIntent;
            } else {
                launchIntent = Intent.createChooser(shareIntent, "Share screenshot");
            }
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(launchIntent);

            JSObject res = new JSObject();
            res.put("shared", true);
            res.put("matchedPackage", matchedPkg != null ? matchedPkg : "chooser");
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Share failed: " + e.getMessage(), e);
        }
    }

    private String[] getPackagesForTarget(String target) {
        if (target == null) return null;
        switch (target) {
            case "whatsapp":
                return new String[] { "com.whatsapp", "com.whatsapp.w4b" };
            case "facebook":
                return new String[] { "com.facebook.katana", "com.facebook.lite" };
            case "instagram":
                return new String[] { "com.instagram.android" };
            case "twitter":
                return new String[] { "com.twitter.android" };
            case "chatgpt":
                return new String[] { "com.openai.chatgpt" };
            case "claude":
                return new String[] { "com.anthropic.claude" };
            case "gemini":
                return new String[] { "com.google.android.apps.bard" };
            default:
                return null;
        }
    }

    @PluginMethod
    public void deleteGalleryImages(PluginCall call) {
        JSArray namesArr = call.getArray("filenames");
        if (namesArr == null || namesArr.length() == 0) {
            JSObject res = new JSObject();
            res.put("deleted", false);
            call.resolve(res);
            return;
        }

        Set<String> targetNames = new HashSet<>();
        for (int i = 0; i < namesArr.length(); i++) {
            String n = namesArr.optString(i, "").trim();
            if (!n.isEmpty()) targetNames.add(n);
        }

        if (targetNames.isEmpty()) {
            JSObject res = new JSObject();
            res.put("deleted", false);
            call.resolve(res);
            return;
        }

        executor.execute(() -> {
            try {
                ContentResolver resolver = getContext().getContentResolver();
                Uri collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                String[] projection = new String[] {
                    MediaStore.Images.Media._ID,
                    MediaStore.Images.Media.DISPLAY_NAME
                };

                ArrayList<Uri> uris = new ArrayList<>();
                try (Cursor cursor = resolver.query(collection, projection, null, null, null)) {
                    if (cursor != null) {
                        int idCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media._ID);
                        int nameCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.DISPLAY_NAME);
                        while (cursor.moveToNext()) {
                            String name = cursor.getString(nameCol);
                            if (name != null && targetNames.contains(name)) {
                                long id = cursor.getLong(idCol);
                                uris.add(ContentUris.withAppendedId(collection, id));
                            }
                        }
                    }
                }

                if (uris.isEmpty()) {
                    JSObject res = new JSObject();
                    res.put("deleted", false);
                    call.resolve(res);
                    return;
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    PendingIntent pi = MediaStore.createDeleteRequest(resolver, uris);
                    getActivity().runOnUiThread(() -> {
                        try {
                            pendingDeleteCall = call;
                            IntentSenderRequest req = new IntentSenderRequest.Builder(pi.getIntentSender()).build();
                            deleteLauncher.launch(req);
                        } catch (Exception e) {
                            pendingDeleteCall = null;
                            call.reject("Failed to launch delete confirmation: " + e.getMessage(), e);
                        }
                    });
                } else {
                    int deletedCount = 0;
                    for (Uri uri : uris) {
                        deletedCount += resolver.delete(uri, null, null);
                    }
                    JSObject res = new JSObject();
                    res.put("deleted", deletedCount > 0);
                    call.resolve(res);
                }
            } catch (Exception e) {
                call.reject("Failed to delete gallery images: " + e.getMessage(), e);
            }
        });
    }
}
