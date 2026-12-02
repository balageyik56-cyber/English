import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, ActivityIndicator, Platform, View, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import WebView, { WebViewMessageEvent } from 'react-native-webview';
import Purchases, { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra || {};
const PREMIUM_ENTITLEMENT = 'premium';
const PRODUCTS: Record<string, string> = {
  lea_monthly_199_99: 'lea_monthly_199_99',
  lea_annual_1899_99: 'lea_annual_1899_99',
  lea_lifetime_2999_99: 'lea_lifetime_2999_99',
};

export default function App() {
  const web = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const [configured, setConfigured] = useState(false);\n  const [premiumActive, setPremiumActive] = useState(false);
  const [status, setStatus] = useState('Uygulama hazırlanıyor…');

  const sendToWeb = (payload: object) => {
    const json = JSON.stringify(payload);
    web.current?.injectJavaScript(
      `(()=>{const d=${JSON.stringify(json)};window.dispatchEvent(new MessageEvent('message',{data:d}));document.dispatchEvent(new MessageEvent('message',{data:d}));})();true;`
    );
  };

  const hasPremium = (info: CustomerInfo) =>
    Boolean(info.entitlements.active[PREMIUM_ENTITLEMENT]);

  useEffect(() => {
    let mounted = true;
    const configure = async () => {
      const apiKey = Platform.OS === 'ios'
        ? extra.revenueCatAppleApiKey
        : extra.revenueCatGoogleApiKey;
      if (apiKey && !String(apiKey).includes('REPLACE')) {
        try {
          Purchases.configure({ apiKey: String(apiKey) });
          const info = await Purchases.getCustomerInfo();
          if (mounted) {
            setConfigured(true);
            setStatus(hasPremium(info) ? 'Premium aktif' : 'Ücretsiz hesap');
          }
        } catch {
          if (mounted) setStatus('Mağaza bağlantısı kurulamadı. Daha sonra tekrar deneyin.');
        }
      } else {
        setStatus('Mağaza kurulumu bekleniyor');
      }
      if (mounted) setReady(true);
    };
    configure();
    return () => { mounted = false; };
  }, []);

  const findPackage = async (productId: string): Promise<PurchasesPackage | undefined> => {
    const offerings = await Purchases.getOfferings();
    const all = Object.values(offerings.all).flatMap(o => o.availablePackages);
    return all.find(p => p.product.identifier === (PRODUCTS[productId] || productId));
  };

  const onMessage = async (event: WebViewMessageEvent) => {
    let message: any;
    try { message = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (!configured) {
      sendToWeb({ type: 'PURCHASE_RESULT', success: false, message: 'Satın alma henüz yapılandırılmadı. Lütfen daha sonra tekrar deneyin.' });
      return;
    }
    try {
      if (message.type === 'PURCHASE') {
        const pack = await findPackage(String(message.productId || ''));
        if (!pack) {
          sendToWeb({ type: 'PURCHASE_RESULT', success: false, message: 'Bu paket mağaza tekliflerinde bulunamadı. App Store Connect, Google Play ve RevenueCat ürün kimliklerini kontrol edin.' });
          return;
        }
        const result = await Purchases.purchasePackage(pack);
        const premium = hasPremium(result.customerInfo);
        sendToWeb({ type: 'PURCHASE_RESULT', success: premium, premium, message: premium ? 'Premium başarıyla etkinleştirildi.' : 'Ödeme tamamlandı ancak Premium yetkisi bulunamadı. RevenueCat entitlement ayarını kontrol edin.' });
      } else if (message.type === 'RESTORE') {
        const info = await Purchases.restorePurchases();
        const premium = hasPremium(info);
        sendToWeb({ type: 'RESTORE_RESULT', premium });
      }
    } catch (error: any) {
      const cancelled = error?.userCancelled === true;
      sendToWeb({ type: 'PURCHASE_RESULT', success: false, message: cancelled ? 'Satın alma iptal edildi.' : 'İşlem tamamlanamadı. Mağaza hesabınızı ve internet bağlantınızı kontrol edin.' });
    }
  };

  if (!ready) {
    return <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" />
      <Text style={{ marginTop: 12 }}>{status}</Text>
    </SafeAreaView>;
  }

  const appUrl = String(extra.appUrl || '');
  if (!appUrl.startsWith('https://')) {
    return <SafeAreaView style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 8 }}>Little English Academy</Text>
      <Text>Yayınlanmış HTTPS uygulama adresi app.json içindeki extra.appUrl alanına eklenmeli.</Text>
    </SafeAreaView>;
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: '#654bd6' }}>
    <StatusBar style="light" />
    <WebView
      ref={web}
      source={{ uri: appUrl }}
      onMessage={onMessage}
      javaScriptEnabled
      domStorageEnabled
      allowsBackForwardNavigationGestures
      setSupportMultipleWindows={false}
      originWhitelist={['https://*']}
      onError={() => setStatus('Uygulama içeriği yüklenemedi. İnternet bağlantınızı kontrol edin.')}
    />
  </SafeAreaView>;
}
