package io.github.abuelkher3344_del.horizonsmodernegypt;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@CapacitorPlugin(name = "ArabicTts")
public class ArabicTtsPlugin extends Plugin {

    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private volatile boolean arabicSupported = false;
    private volatile float currentRate = 1.0f;
    private volatile float currentPitch = 1.0f;
    private Locale activeArabicLocale = new Locale("ar", "SA");

    @Override
    public void load() {
        super.load();
        initTtsEngine();
    }

    private void initTtsEngine() {
        if (tts != null) {
            return;
        }
        tts = new TextToSpeech(getContext().getApplicationContext(), status -> {
            if (status != TextToSpeech.SUCCESS) {
                ttsReady = false;
                arabicSupported = false;
                return;
            }

            Locale[] candidates = new Locale[] {
                new Locale("ar", "SA"),
                new Locale("ar", "EG"),
                new Locale("ar")
            };

            Locale chosen = null;
            for (Locale candidate : candidates) {
                int avail = tts.isLanguageAvailable(candidate);
                if (avail >= TextToSpeech.LANG_AVAILABLE) {
                    chosen = candidate;
                    break;
                }
            }

            List<Voice> arabicVoices = collectArabicVoices();
            if (chosen == null && !arabicVoices.isEmpty()) {
                chosen = arabicVoices.get(0).getLocale();
            }

            if (chosen != null && isStrictArabicLocale(chosen)) {
                activeArabicLocale = chosen;
                tts.setLanguage(chosen);
                arabicSupported = true;
            } else {
                arabicSupported = false;
            }

            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String utteranceId) {
                    JSObject data = new JSObject();
                    data.put("utteranceId", utteranceId != null ? utteranceId : "");
                    notifyListeners("ttsStart", data);
                }

                @Override
                public void onDone(String utteranceId) {
                    JSObject data = new JSObject();
                    data.put("utteranceId", utteranceId != null ? utteranceId : "");
                    notifyListeners("ttsDone", data);
                }

                @Override
                public void onError(String utteranceId) {
                    emitTtsError(utteranceId, -1);
                }

                @Override
                public void onError(String utteranceId, int errorCode) {
                    emitTtsError(utteranceId, errorCode);
                }
            });

            ttsReady = true;
        });
    }

    private void emitTtsError(String utteranceId, int errorCode) {
        JSObject data = new JSObject();
        data.put("utteranceId", utteranceId != null ? utteranceId : "");
        data.put("errorCode", errorCode);
        data.put("message", "تعذر نطق النص العربي عبر محرك الصوت في الجهاز.");
        notifyListeners("ttsError", data);
    }

    private boolean isStrictArabicLocale(Locale locale) {
        if (locale == null) {
            return false;
        }
        String lang = locale.getLanguage();
        if (lang == null) {
            return false;
        }
        String normalized = lang.trim().toLowerCase(Locale.ROOT);
        return normalized.equals("ar") || normalized.startsWith("ar-") || normalized.startsWith("ar_");
    }

    private boolean isStrictArabicVoice(Voice voice) {
        if (voice == null) {
            return false;
        }
        Locale locale = voice.getLocale();
        if (!isStrictArabicLocale(locale)) {
            return false;
        }
        String tag = locale.toLanguageTag().toLowerCase(Locale.ROOT);
        return !tag.startsWith("en");
    }

    private List<Voice> collectArabicVoices() {
        List<Voice> result = new ArrayList<>();
        if (tts == null) {
            return result;
        }
        try {
            Set<Voice> allVoices = tts.getVoices();
            if (allVoices == null) {
                return result;
            }
            for (Voice v : allVoices) {
                if (isStrictArabicVoice(v)) {
                    result.add(v);
                }
            }
        } catch (Exception ignored) {
            // Some OEM engines throw on getVoices before full initialization
        }
        return result;
    }

    private Voice findArabicVoiceByName(String name) {
        if (name == null || name.trim().isEmpty() || tts == null) {
            return null;
        }
        try {
            Set<Voice> allVoices = tts.getVoices();
            if (allVoices == null) {
                return null;
            }
            for (Voice v : allVoices) {
                if (name.equals(v.getName())) {
                    return v;
                }
            }
        } catch (Exception ignored) {
            // ignore
        }
        return null;
    }

    private Voice pickBestArabicVoice() {
        List<Voice> arabicVoices = collectArabicVoices();
        if (arabicVoices.isEmpty()) {
            return null;
        }
        for (Voice v : arabicVoices) {
            String tag = v.getLocale().toLanguageTag().toLowerCase(Locale.ROOT);
            if (tag.startsWith("ar-sa") && !v.isNetworkConnectionRequired()) {
                return v;
            }
        }
        for (Voice v : arabicVoices) {
            String tag = v.getLocale().toLanguageTag().toLowerCase(Locale.ROOT);
            if (tag.startsWith("ar-eg") && !v.isNetworkConnectionRequired()) {
                return v;
            }
        }
        for (Voice v : arabicVoices) {
            if (!v.isNetworkConnectionRequired()) {
                return v;
            }
        }
        return arabicVoices.get(0);
    }

    @PluginMethod
    public void getVoices(PluginCall call) {
        JSObject result = new JSObject();
        JSArray voicesArray = new JSArray();
        List<Voice> arabicVoices = collectArabicVoices();

        for (Voice v : arabicVoices) {
            JSObject item = new JSObject();
            item.put("name", v.getName());
            item.put("locale", v.getLocale().toLanguageTag());
            item.put("quality", v.getQuality());
            item.put("networkConnectionRequired", v.isNetworkConnectionRequired());
            voicesArray.put(item);
        }

        result.put("supported", tts != null);
        result.put("ready", ttsReady);
        result.put("arabicAvailable", arabicSupported || !arabicVoices.isEmpty());
        result.put("voices", voicesArray);
        call.resolve(result);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) {
            call.reject("النص المطلوب قراءته فارغ.");
            return;
        }

        if (tts == null || !ttsReady) {
            initTtsEngine();
            call.reject("محرك النطق العربي قيد التهيئة، حاول مرة أخرى بعد لحظة.");
            return;
        }

        List<Voice> arabicVoices = collectArabicVoices();
        if (!arabicSupported && arabicVoices.isEmpty()) {
            emitTtsError("", TextToSpeech.ERROR_NOT_INSTALLED_YET);
            call.reject("لا يتوفر صوت عربي مثبت في الجهاز. تم رفض التشغيل بغير اللغة العربية.");
            return;
        }

        String requestedVoiceName = call.getString("voiceName", "");
        if (requestedVoiceName != null && !requestedVoiceName.trim().isEmpty()) {
            Voice requestedVoice = findArabicVoiceByName(requestedVoiceName.trim());
            if (requestedVoice == null || !isStrictArabicVoice(requestedVoice)) {
                emitTtsError("", TextToSpeech.ERROR_INVALID_REQUEST);
                call.reject("تم رفض الصوت المحدد لأنه ليس صوتاً عربياً معتمداً.");
                return;
            }
            tts.setVoice(requestedVoice);
            tts.setLanguage(requestedVoice.getLocale());
        } else {
            Voice best = pickBestArabicVoice();
            if (best != null) {
                tts.setVoice(best);
                tts.setLanguage(best.getLocale());
            } else {
                tts.setLanguage(activeArabicLocale);
            }
        }

        Double rateOpt = call.getDouble("rate");
        if (rateOpt != null) {
            currentRate = clamp(rateOpt.floatValue(), 0.5f, 2.2f);
        }
        Double pitchOpt = call.getDouble("pitch");
        if (pitchOpt != null) {
            currentPitch = clamp(pitchOpt.floatValue(), 0.6f, 1.6f);
        }

        tts.setSpeechRate(currentRate);
        tts.setPitch(currentPitch);

        String utteranceId = call.getString("utteranceId");
        if (utteranceId == null || utteranceId.trim().isEmpty()) {
            utteranceId = UUID.randomUUID().toString();
        }

        Bundle params = new Bundle();
        params.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId);

        int speakStatus = tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId);
        if (speakStatus == TextToSpeech.ERROR) {
            emitTtsError(utteranceId, TextToSpeech.ERROR);
            call.reject("فشل تشغيل النطق العربي على الجهاز.");
            return;
        }

        JSObject res = new JSObject();
        res.put("started", true);
        res.put("utteranceId", utteranceId);
        call.resolve(res);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (tts != null) {
            tts.stop();
        }
        call.resolve();
    }

    @PluginMethod
    public void setRate(PluginCall call) {
        Double rateOpt = call.getDouble("rate", 1.0);
        currentRate = clamp(rateOpt != null ? rateOpt.floatValue() : 1.0f, 0.5f, 2.2f);
        if (tts != null) {
            tts.setSpeechRate(currentRate);
        }
        JSObject res = new JSObject();
        res.put("rate", currentRate);
        call.resolve(res);
    }

    @PluginMethod
    public void setPitch(PluginCall call) {
        Double pitchOpt = call.getDouble("pitch", 1.0);
        currentPitch = clamp(pitchOpt != null ? pitchOpt.floatValue() : 1.0f, 0.6f, 1.6f);
        if (tts != null) {
            tts.setPitch(currentPitch);
        }
        JSObject res = new JSObject();
        res.put("pitch", currentPitch);
        call.resolve(res);
    }

    private float clamp(float value, float min, float max) {
        return Math.max(min, Math.min(max, value));
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {
                // ignore
            }
            tts = null;
        }
        super.handleOnDestroy();
    }
}
