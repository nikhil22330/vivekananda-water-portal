import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  DEFAULT_BANK_DETAILS,
  DEFAULT_FOUNDER_PROFILE,
} from '../src/types/application.ts';
import {
  buildJsonLdGraph,
  buildRobotsTxt,
  buildSitemapXml,
  getRouteSeoMetadata,
  resolvePortalRoute,
} from '../src/utils/seoData.ts';
import {
  ensureMaskedPanCardImage,
  resolvePanSourceAbsolutePath,
  sanitizeBankDetailsForPublic,
  validateBankUpdateInput,
  validateFounderUpdateInput,
} from './panRedactor.ts';

test('sanitizeBankDetailsForPublic never leaks raw internal PAN path and respects visibility modes', () => {
  const masked = sanitizeBankDetailsForPublic({
    ...DEFAULT_BANK_DETAILS,
    panVisibility: 'masked',
    panDocumentPath: 'public/assets/aistudio/Screenshot_2026_1205_144136_1e7c5fee.png',
  });
  assert.equal('panDocumentPath' in masked, false);
  assert.ok(masked.panPublicImageUrl.startsWith('/api/public/documents/pan'));
  assert.equal(masked.accountNumber, '3840729274');
  assert.equal(masked.ifscCode, 'CBIN0281383');

  const hidden = sanitizeBankDetailsForPublic({
    ...DEFAULT_BANK_DETAILS,
    panVisibility: 'hidden',
  });
  assert.equal(hidden.panPublicImageUrl, '');
});

test('ensureMaskedPanCardImage produces a real PNG file distinct from the unmasked source', () => {
  const srcPath = resolvePanSourceAbsolutePath(DEFAULT_BANK_DETAILS.panDocumentPath);
  assert.ok(srcPath && fs.existsSync(srcPath));
  const maskedPath = ensureMaskedPanCardImage(srcPath, true);
  assert.ok(fs.existsSync(maskedPath));
  const maskedBuf = fs.readFileSync(maskedPath);
  const srcBuf = fs.readFileSync(srcPath);
  // PNG magic header
  assert.deepEqual([...maskedBuf.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
  assert.notEqual(maskedBuf.equals(srcBuf), true);
});

test('validateBankUpdateInput validates account number and IFSC format strictly', () => {
  const valid = validateBankUpdateInput({
    accountHolderName: 'स्वामी विवेकानंद पाणी वापर संस्था',
    accountNumber: '3840729274',
    ifscCode: 'cbin0281383',
    panVisibility: 'masked',
    showBankSection: true,
    showTransferDocument: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.ifscCode, 'CBIN0281383');
  }

  const badIfsc = validateBankUpdateInput({
    accountHolderName: 'स्वामी विवेकानंद पाणी वापर संस्था',
    accountNumber: '3840729274',
    ifscCode: 'INVALID',
  });
  assert.equal(badIfsc.ok, false);

  const badAcct = validateBankUpdateInput({
    accountHolderName: 'स्वामी विवेकानंद पाणी वापर संस्था',
    accountNumber: '123',
    ifscCode: 'CBIN0281383',
  });
  assert.equal(badAcct.ok, false);
});

test('validateFounderUpdateInput sanitizes objectives and preserves verified defaults', () => {
  const res = validateFounderUpdateInput(
    {
      founderName: 'भाऊसाहेब रावसाहेब थोटे',
      establishmentDate: '25 फेब्रुवारी 2020',
      objectives: ['  उद्दिष्ट १  ', '', 'उद्दिष्ट २'],
    },
    DEFAULT_FOUNDER_PROFILE
  );
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.deepEqual(res.value.objectives, ['उद्दिष्ट १', 'उद्दिष्ट २']);
  }
});

test('SEO routing, sitemap.xml, robots.txt, and JSON-LD schema are complete and unfabricated', () => {
  assert.equal(DEFAULT_FOUNDER_PROFILE.establishmentDate, '25 फेब्रुवारी 2020 | कायदा 2005');
  assert.equal(resolvePortalRoute('/'), '/');
  assert.equal(resolvePortalRoute('/about'), '/about');
  assert.equal(resolvePortalRoute('/admin'), '/admin');
  assert.equal(resolvePortalRoute('/admin/login'), '/admin/login');
  assert.equal(resolvePortalRoute('/admin/dashboard'), '/admin');
  assert.equal(resolvePortalRoute('/missing-page'), '/404');

  const homeSeo = getRouteSeoMetadata('/');
  const aboutSeo = getRouteSeoMetadata('/about');
  const adminLoginSeo = getRouteSeoMetadata('/admin/login');
  const notFoundSeo = getRouteSeoMetadata('/unknown-xyz');
  assert.notEqual(homeSeo.title, aboutSeo.title);
  assert.notEqual(homeSeo.description, aboutSeo.description);
  assert.equal(adminLoginSeo.robots, 'noindex, nofollow');
  assert.equal(notFoundSeo.statusCode, 404);
  assert.equal(notFoundSeo.robots, 'noindex, nofollow');

  const sitemap = buildSitemapXml('https://example.com', '2026-12-05T10:00:00Z');
  assert.ok(sitemap.includes('<loc>https://example.com/</loc>'));
  assert.ok(sitemap.includes('<loc>https://example.com/about</loc>'));

  const robots = buildRobotsTxt('https://example.com');
  assert.ok(robots.includes('Disallow: /api/'));
  assert.ok(robots.includes('Disallow: /admin'));
  assert.ok(robots.includes('Sitemap: https://example.com/sitemap.xml'));

  const graph = buildJsonLdGraph({
    origin: 'https://example.com',
    pathname: '/',
    founder: DEFAULT_FOUNDER_PROFILE,
  });
  const nodes = graph['@graph'] as Array<Record<string, unknown>>;
  const types = new Set(nodes.map((n) => n['@type']));
  for (const requiredType of [
    'Organization',
    'WebSite',
    'WebPage',
    'BreadcrumbList',
    'ImageObject',
    'Person',
  ]) {
    assert.ok(types.has(requiredType), `Expected schema type ${requiredType}`);
  }
  const serialized = JSON.stringify(graph);
  // Zero fabricated ratings or reviews
  assert.equal(serialized.includes('AggregateRating'), false);
  assert.equal(serialized.includes('"Review"'), false);
});
