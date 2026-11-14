import type { AppProps } from 'next/app';
import Script from 'next/script';
import { useEffect } from 'react';
import 'vanilla-cookieconsent/dist/cookieconsent.css';

const gtmId = 'GTM-TTSPVG5R';

// ===================================================================
// 同意管理（CookieConsent v3 + Google 同意モード v2）
// 2026-11-14 consentmanager から移行。スクリプトは npm から同梱し、外部の CMP には頼らない。
//
// 流れ：
//   1. GTM より前に、同意モードの既定値を「すべて拒否」で置く（ConsentDefault）
//   2. GTM は常に読み込む。GA4（Google タグ）は同意状態を見て、拒否中は Cookie を置かない
//   3. 読者が選ぶと、CookieConsent が gtag('consent','update') で GA4 に伝える
// 広告は使わないため、ad_* は常に拒否のままにする。
// ===================================================================
const ConsentDefault = () => (
  <Script id="consent-default" strategy="beforeInteractive">
    {`
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied',
        wait_for_update: 500
      });
    `}
  </Script>
);

// 読者の選択を GA4 に伝える。analytics を許可したときだけ granted にする
function pushConsentToGoogle(acceptedAnalytics: boolean) {
  const w = window as unknown as { dataLayer: unknown[] };
  w.dataLayer = w.dataLayer || [];
  // gtag と同じく arguments オブジェクトで積む（配列では同意コマンドとして読まれない）
  (function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  })('consent', 'update', {
    analytics_storage: acceptedAnalytics ? 'granted' : 'denied',
  });
}

async function runCookieConsent() {
  const CookieConsent = await import('vanilla-cookieconsent');
  const sync = () => pushConsentToGoogle(CookieConsent.acceptedCategory('analytics'));

  await CookieConsent.run({
    guiOptions: {
      consentModal: { layout: 'box', position: 'bottom right' },
      preferencesModal: { layout: 'box' },
    },
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: {
        // 拒否・取り消し時に GA4 の Cookie を消す
        autoClear: { cookies: [{ name: /^_ga/ }, { name: '_gid' }] },
      },
    },
    onFirstConsent: sync,
    onChange: sync,
    language: {
      default: 'ja',
      translations: {
        ja: {
          consentModal: {
            title: 'Cookie の利用について',
            description:
              '当サイトは、読まれ方を知ってサイトを改善するために、Google アナリティクスの Cookie を使います。同意いただいた場合にだけ使います。',
            acceptAllBtn: 'すべて同意する',
            acceptNecessaryBtn: '必要なものだけ',
            showPreferencesBtn: '設定を選ぶ',
          },
          preferencesModal: {
            title: 'Cookie の設定',
            acceptAllBtn: 'すべて同意する',
            acceptNecessaryBtn: '必要なものだけ',
            savePreferencesBtn: 'この設定で保存する',
            closeIconLabel: '閉じる',
            sections: [
              {
                description:
                  '設定はいつでも、ページ下部の「Cookie 設定」から変えられます。',
              },
              {
                title: '必要な Cookie',
                description:
                  'この同意の選択を覚えておくためのものです。オフにはできません。',
                linkedCategory: 'necessary',
              },
              {
                title: 'アクセス解析（Google アナリティクス）',
                description:
                  'どのページがどれだけ読まれたかを集計します。個人を特定する目的では使いません。',
                linkedCategory: 'analytics',
              },
            ],
          },
        },
      },
    },
  });

  // 2回目以降の訪問：保存済みの選択を毎ページ GA4 に伝える
  // （3.1.0 では再訪時に onConsent が呼ばれず、既定の「拒否」のまま計測されないことを確かめたため）
  if (CookieConsent.validConsent()) sync();
}
// ===================================================================

export default function MyApp({ Component, pageProps }: AppProps) {
  useEffect(() => {
    runCookieConsent();
  }, []);

  return (
    <>
      {/* 1. 同意モードの既定値（GTM より先） */}
      <ConsentDefault />

      {/* 2. GTMの本体スクリプト */}
      <Script id="google-tag-manager" strategy="afterInteractive">
        {`
          (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
          new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
          j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
          'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
          })(window,document,'script','dataLayer','${gtmId}');
        `}
      </Script>

      {/* GTMのnoscript部分 */}
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
          height="0"
          width="0"
          style={{ display: 'none', visibility: 'hidden' }}
        />
      </noscript>

      {/* Next.jsのページ本体 */}
      <Component {...pageProps} />
    </>
  );
}
// ===================================================================
