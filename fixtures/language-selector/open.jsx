import { LanguageSelector } from '@pathableai/react'

;<LanguageSelector
  defaultExpanded
  languages={[
    { href: '/es/', lang: 'es', name: 'Español', translatedName: 'Spanish' },
    {
      href: '/vi/',
      lang: 'vi',
      name: 'Tiếng Việt',
      translatedName: 'Vietnamese',
    },
    { href: '/zh/', lang: 'zh', name: '中文', translatedName: 'Chinese' },
  ]}
/>
