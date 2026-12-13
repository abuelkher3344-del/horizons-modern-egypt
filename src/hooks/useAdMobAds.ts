import { useCallback, useEffect, useRef, useState } from 'react';
import { AdMob, AdmobConsentStatus, BannerAdPosition, BannerAdSize } from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';

const BANNER_AD_ID = 'ca-app-pub-3333548941743323/7790087881';
const INTERSTITIAL_AD_ID = 'ca-app-pub-3333548941743323/6715524414';

export function useAdMobAds(isHome: boolean) {
  const isNative = Capacitor.isNativePlatform();
  const [adsReady, setAdsReady] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);
  const [interstitialDue, setInterstitialDue] = useState(false);
  const initialized = useRef(false);
  const interstitialReady = useRef(false);
  const interstitialLoading = useRef(false);
  const transitionCount = useRef(0);

  const preloadInterstitial = useCallback(async () => {
    if (!initialized.current || interstitialReady.current || interstitialLoading.current) return;

    interstitialLoading.current = true;
    try {
      await AdMob.prepareInterstitial({ adId: INTERSTITIAL_AD_ID });
      interstitialReady.current = true;
    } catch (error) {
      console.error('AdMob interstitial preload failed:', error);
    } finally {
      interstitialLoading.current = false;
    }
  }, []);

  useEffect(() => {
    if (!isNative) return;

    let active = true;
    const initializeAds = async () => {
      try {
        let consent = await AdMob.requestConsentInfo();
        if (
          consent.isConsentFormAvailable &&
          consent.status === AdmobConsentStatus.REQUIRED
        ) {
          consent = await AdMob.showConsentForm();
        }

        if (!active) return;
        setPrivacyOptionsRequired(
          String(consent.privacyOptionsRequirementStatus) === 'REQUIRED'
        );
        if (!consent.canRequestAds) return;

        await AdMob.initialize();
        if (!active) return;
        initialized.current = true;
        setAdsReady(true);
        await preloadInterstitial();
      } catch (error) {
        console.error('AdMob consent or initialization failed:', error);
      }
    };

    void initializeAds();
    return () => {
      active = false;
    };
  }, [isNative, preloadInterstitial]);

  useEffect(() => {
    if (!isNative || !adsReady) return;

    if (!isHome) {
      setBannerVisible(false);
      void AdMob.hideBanner().catch((error: unknown) => {
        console.error('AdMob banner hide failed:', error);
      });
      return;
    }

    let active = true;
    const showBanner = async () => {
      setBannerVisible(true);
      try {
        await AdMob.showBanner({
          adId: BANNER_AD_ID,
          adSize: BannerAdSize.ADAPTIVE_BANNER,
          position: BannerAdPosition.BOTTOM_CENTER,
          margin: 0,
        });
      } catch (error) {
        if (active) setBannerVisible(false);
        console.error('AdMob banner load failed:', error);
      }
    };

    void showBanner();
    return () => {
      active = false;
    };
  }, [adsReady, isHome, isNative]);

  useEffect(() => {
    if (!isNative || !adsReady || !interstitialDue) return;
    if (!interstitialReady.current) {
      void preloadInterstitial();
      return;
    }

    interstitialReady.current = false;
    setInterstitialDue(false);
    const showInterstitial = async () => {
      try {
        await AdMob.showInterstitial();
      } catch (error) {
        console.error('AdMob interstitial display failed:', error);
      } finally {
        void preloadInterstitial();
      }
    };

    void showInterstitial();
  }, [adsReady, interstitialDue, preloadInterstitial, isNative]);

  const recordContentTransition = useCallback(() => {
    if (!isNative) return;
    transitionCount.current += 1;
    if (transitionCount.current % 3 === 0) {
      setInterstitialDue(true);
      void preloadInterstitial();
    }
  }, [adsReady, isNative, preloadInterstitial]);

  const showPrivacyOptions = useCallback(async () => {
    if (!isNative) return;

    try {
      await AdMob.showPrivacyOptionsForm();
      const consent = await AdMob.requestConsentInfo();
      setPrivacyOptionsRequired(
        String(consent.privacyOptionsRequirementStatus) === 'REQUIRED'
      );
      if (!consent.canRequestAds) {
        initialized.current = false;
        interstitialReady.current = false;
        setAdsReady(false);
        setBannerVisible(false);
        await AdMob.removeBanner();
        return;
      }

      await AdMob.initialize();
      initialized.current = true;
      setAdsReady(true);
      await preloadInterstitial();
    } catch (error) {
      console.error('AdMob privacy options form failed:', error);
    }
  }, [isNative, preloadInterstitial]);

  return {
    bannerVisible: isNative && isHome && bannerVisible,
    isNative,
    privacyOptionsRequired,
    recordContentTransition,
    showPrivacyOptions,
  };
}
