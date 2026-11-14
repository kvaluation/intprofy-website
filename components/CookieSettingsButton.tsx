import React from 'react'

// フッターの「Cookie 設定」。押すと CookieConsent v3 の設定画面を開き、同意を変えられるようにする。
// data-cc 属性による自動結び付けは、React の描き直しやページ移動で外れるため、onClick で直接呼ぶ。
const CookieSettingsButton: React.FC = () => (
  <button
    type="button"
    onClick={async () => {
      const CookieConsent = await import('vanilla-cookieconsent')
      CookieConsent.showPreferences()
    }}
    style={{ marginLeft: '1.5rem', textDecoration: 'underline', cursor: 'pointer' }}
  >
    Cookie 設定
  </button>
)

export default CookieSettingsButton
