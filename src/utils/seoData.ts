import {
  DEFAULT_FOUNDER_PROFILE,
  FounderInstitutionProfile,
  InstitutionSettings,
  OFFICIAL_WHATSAPP_NUMBER,
} from '../types/application';

export interface InstitutionFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const INSTITUTION_FAQS: InstitutionFaqItem[] = [
  {
    id: 'what-is-sanstha',
    question: 'स्वामी विवेकानंद पाणी वापर संस्था काय आहे?',
    answer:
      'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी ही शेतकऱ्यांच्या सिंचनाच्या गरजा पूर्ण करण्यासाठी, वितरिका कालव्यातील पाण्याचे न्याय्य व नियोजनबद्ध वितरण करण्यासाठी आणि सभासद शेतकऱ्यांमध्ये समन्वय साधण्यासाठी कार्यरत असलेली अधिकृत पाणी वापर संस्था आहे.',
  },
  {
    id: 'where-located',
    question: 'ही संस्था कुठे स्थित आहे?',
    answer:
      'ही संस्था विहामांडवा/हिरडपुरी, ता. पैठण, जि. छत्रपती संभाजीनगर, महाराष्ट्र येथे स्थित आहे आणि वितरिका क्रमांक ११ परिसरातील शेतकऱ्यांना सिंचन सेवा देते.',
  },
  {
    id: 'when-established',
    question: 'संस्थेची स्थापना कधी झाली?',
    answer:
      'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरीची स्थापना 25 फेब्रुवारी 2020 रोजी झाली आहे.',
  },
  {
    id: 'who-is-founder',
    question: 'संस्थेचे संस्थापक कोण आहेत?',
    answer:
      'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरीचे संस्थापक भाऊसाहेब रावसाहेब थोटे आहेत.',
  },
  {
    id: 'main-objective',
    question: 'संस्थेचे मुख्य उद्दिष्ट काय आहे?',
    answer:
      'शेतकऱ्यांना पाणी व्यवस्थापनासाठी मदत करणे, शेतीसाठी पाण्याचे योग्य व वेळेवर नियोजन करणे, सभासदांमध्ये समन्वय व सहकार्य राखणे, सिंचन व्यवस्थेचे सुयोग्य व्यवस्थापन करणे आणि ग्रामीण भागातील शेती विकासास हातभार लावणे हे संस्थेचे मुख्य उद्दिष्ट आहे.',
  },
  {
    id: 'how-to-apply-online',
    question: 'पाणी मागणी अर्ज ऑनलाइन कसा भरावा?',
    answer:
      'संस्थेच्या अधिकृत वेबसाइटवरील "पाणी मागणी अर्ज" विभागात अर्जदाराचे नाव, गाव, मोबाईल क्रमांक, वितरिका व आउटलेट तपशील, जन्म दिनांक, आधार क्रमांक आणि पिकाचा तपशील भरून "अर्ज सबमिट करा व PDF तयार करा" बटनावर क्लिक करा. लगेचच अधिकृत अर्जाची व पोहोचची PDF प्रत तयार होते.',
  },
  {
    id: 'how-to-apply-seasons',
    question: 'खरीप, रब्बी आणि उन्हाळी हंगामासाठी अर्ज कसा करावा?',
    answer:
      'ऑनलाइन पाणी मागणी अर्जात "हंगाम" या पर्यायातून खरीप, रब्बी किंवा उन्हाळी हंगाम निवडा आणि त्या हंगामातील पिकांचे नाव व पाणी मागणी क्षेत्र (हेक्टर व आर) नोंदवून अर्ज सादर करा.',
  },
  {
    id: 'how-to-check-rotation',
    question: 'पाणी आवर्तनाची तारीख आणि वेळ कशी पाहावी?',
    answer:
      'वेबसाइटच्या मुख्यपृष्ठावर वरील भागात असलेल्या "रोटेशन (पाणी आवर्तन)" विभागात रोटेशन सुरू आहे की बंद आहे याची थेट स्थिती, तसेच रोटेशन सोडण्याचा व बंद करण्याचा अधिकृत दिनांक व वेळ पाहता येते.',
  },
  {
    id: 'how-to-send-pdf-whatsapp',
    question: 'अर्जाची PDF प्रत WhatsApp वर कशी पाठवावी?',
    answer:
      'अर्ज सबमिट केल्यानंतर तयार झालेली अधिकृत PDF प्रत डाउनलोड करा किंवा त्याच विभागातील "WhatsApp वर पाठवा" बटनाचा वापर करून संस्थेच्या अधिकृत कार्यालयीन WhatsApp क्रमांकावर पाठवा.',
  },
  {
    id: 'how-to-contact',
    question: 'संस्थेशी संपर्क कसा साधावा?',
    answer:
      'विहामांडवा/हिरडपुरी, ता. पैठण, जि. छत्रपती संभाजीनगर येथील संस्थेच्या कार्यालयात किंवा वेबसाइटवरील "संपर्क" विभागात दिलेल्या अधिकृत कार्यालयीन WhatsApp क्रमांकावर संपर्क साधता येतो.',
  },
];

export type PortalRoutePath = '/' | '/about' | '/admin' | '/admin/login' | '/404';

export interface RouteSeoMetadata {
  route: PortalRoutePath;
  statusCode: number;
  title: string;
  description: string;
  canonicalPath: string;
  robots: string;
  ogType: string;
}

export function normalizePathname(rawPathname: string): string {
  const withoutQuery = rawPathname.split('?')[0].split('#')[0] || '/';
  const collapsed = withoutQuery.replace(/\/+/g, '/');
  if (collapsed.length > 1 && collapsed.endsWith('/')) {
    return collapsed.slice(0, -1);
  }
  return collapsed || '/';
}

export function resolvePortalRoute(rawPathname: string): PortalRoutePath {
  const pathname = normalizePathname(rawPathname);
  if (pathname === '/' || pathname === '/index.html') return '/';
  if (pathname === '/about' || pathname === '/about-us') return '/about';
  if (pathname === '/admin/login') return '/admin/login';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return '/admin';
  return '/404';
}

export function getRouteSeoMetadata(rawPathname: string): RouteSeoMetadata {
  const route = resolvePortalRoute(rawPathname);
  if (route === '/about') {
    return {
      route: '/about',
      statusCode: 200,
      title: 'संस्थेबद्दल व बँक तपशील | स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी',
      description:
        'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी (स्थापना 25 फेब्रुवारी 2020, संस्थापक भाऊसाहेब रावसाहेब थोटे) — संस्थापक माहिती, बँक खाते तपशील व अधिकृत कागदपत्रे.',
      canonicalPath: '/about',
      robots: 'index, follow',
      ogType: 'website',
    };
  }
  if (route === '/admin' || route === '/admin/login') {
    return {
      route,
      statusCode: 200,
      title: 'प्रशासकीय लॉगिन | स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी',
      description: 'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी यांचे सुरक्षित कार्यालयीन प्रशासन पॅनेल.',
      canonicalPath: route,
      robots: 'noindex, nofollow',
      ogType: 'website',
    };
  }
  if (route === '/404') {
    return {
      route: '/404',
      statusCode: 404,
      title: 'पृष्ठ सापडले नाही (404) | स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी',
      description:
        'तुम्ही शोधत असलेले पृष्ठ उपलब्ध नाही. कृपया स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी यांच्या मुख्यपृष्ठावर परत जा.',
      canonicalPath: '/',
      robots: 'noindex, nofollow',
      ogType: 'website',
    };
  }

  return {
    route: '/',
    statusCode: 200,
    title: 'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी | ऑनलाइन पाणी मागणी अर्ज',
    description:
      'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी, ता. पैठण, जि. छत्रपती संभाजीनगर — शेतकऱ्यांसाठी ऑनलाइन पाणी मागणी अर्ज, थेट रोटेशन (पाणी आवर्तन) माहिती, संस्थापक इतिहास, बँक तपशील व अधिकृत PDF प्रत.',
    canonicalPath: '/',
    robots: 'index, follow',
    ogType: 'website',
  };
}

export function buildJsonLdGraph(params: {
  origin: string;
  pathname: string;
  settings?: Partial<InstitutionSettings>;
  founder?: Partial<FounderInstitutionProfile>;
}): Record<string, unknown> {
  const cleanOrigin = params.origin.replace(/\/+$/, '');
  const meta = getRouteSeoMetadata(params.pathname);
  const founderName = params.founder?.founderName?.trim() || DEFAULT_FOUNDER_PROFILE.founderName;
  const founderPhotoUrl = params.founder?.founderPhotoUrl?.trim() || DEFAULT_FOUNDER_PROFILE.founderPhotoUrl;
  const institutionName =
    params.founder?.institutionName?.trim() || DEFAULT_FOUNDER_PROFILE.institutionName;
  const whatsappRaw = (params.settings?.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER).replace(/\D/g, '');
  const contactPhone = whatsappRaw.length === 10 ? `+91-${whatsappRaw}` : whatsappRaw ? `+${whatsappRaw}` : '';

  const absoluteFounderImage = founderPhotoUrl.startsWith('http')
    ? founderPhotoUrl
    : `${cleanOrigin}${founderPhotoUrl.startsWith('/') ? '' : '/'}${founderPhotoUrl}`;
  const logoUrl = `${cleanOrigin}/og-logo.png`;
  const pageUrl = `${cleanOrigin}${meta.canonicalPath}`;

  const breadcrumbs: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'मुख्यपृष्ठ',
      item: `${cleanOrigin}/`,
    },
  ];

  if (meta.route === '/about') {
    breadcrumbs.push({
      '@type': 'ListItem',
      position: 2,
      name: 'संस्थेबद्दल, संस्थापक व बँक तपशील',
      item: `${cleanOrigin}/about`,
    });
  }

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Organization',
      '@id': `${cleanOrigin}/#organization`,
      name: institutionName,
      alternateName: [
        'Swami Vivekanand Pani Vapar Sanstha Vihamandwa/Hiradpuri',
        'Swami Vivekanand Pani Wapar Sanstha',
      ],
      url: `${cleanOrigin}/`,
      foundingDate: '2020-02-25',
      founder: { '@id': `${cleanOrigin}/#founder` },
      logo: { '@id': `${cleanOrigin}/#logo` },
      image: { '@id': `${cleanOrigin}/#logo` },
      description:
        'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी, ता. पैठण, जि. छत्रपती संभाजीनगर — शेतकऱ्यांसाठी सिंचन नियोजन, पाणी आवर्तन माहिती व ऑनलाइन पाणी मागणी अर्ज सुविधा.',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'विहामांडवा / हिरडपुरी, ता. पैठण',
        addressRegion: 'छत्रपती संभाजीनगर, महाराष्ट्र',
        addressCountry: 'IN',
      },
      areaServed: {
        '@type': 'AdministrativeArea',
        name: 'विहामांडवा, हिरडपुरी, ता. पैठण, जि. छत्रपती संभाजीनगर, महाराष्ट्र',
      },
      ...(contactPhone
        ? {
            contactPoint: {
              '@type': 'ContactPoint',
              telephone: contactPhone,
              contactType: 'customer support',
              areaServed: 'IN-MH',
              availableLanguage: ['mr', 'en'],
            },
          }
        : {}),
    },
    {
      '@type': 'ImageObject',
      '@id': `${cleanOrigin}/#logo`,
      url: logoUrl,
      contentUrl: logoUrl,
      width: 672,
      height: 657,
      caption: `${institutionName} अधिकृत बोधचिन्ह`,
    },
    {
      '@type': 'ImageObject',
      '@id': `${cleanOrigin}/#founder-image`,
      url: absoluteFounderImage,
      contentUrl: absoluteFounderImage,
      caption: `${founderName} — संस्थापक, ${institutionName}`,
    },
    {
      '@type': 'Person',
      '@id': `${cleanOrigin}/#founder`,
      name: founderName,
      jobTitle: 'संस्थापक',
      image: { '@id': `${cleanOrigin}/#founder-image` },
      affiliation: { '@id': `${cleanOrigin}/#organization` },
    },
    {
      '@type': 'WebSite',
      '@id': `${cleanOrigin}/#website`,
      url: `${cleanOrigin}/`,
      name: institutionName,
      inLanguage: 'mr-IN',
      publisher: { '@id': `${cleanOrigin}/#organization` },
    },
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: meta.title,
      description: meta.description,
      inLanguage: 'mr-IN',
      isPartOf: { '@id': `${cleanOrigin}/#website` },
      about: { '@id': `${cleanOrigin}/#organization` },
      breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: breadcrumbs,
    },
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildSitemapXml(origin: string, lastModIso?: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const lastmod = (lastModIso || new Date().toISOString()).slice(0, 10);
  const urls = [
    { loc: `${cleanOrigin}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${cleanOrigin}/about`, changefreq: 'weekly', priority: '0.8' },
  ];

  const entries = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

export function buildRobotsTxt(origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /admin',
    '',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
    '',
  ].join('\n');
}
