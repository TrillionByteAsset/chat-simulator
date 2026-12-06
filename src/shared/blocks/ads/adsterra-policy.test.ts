import assert from 'node:assert/strict';
import test from 'node:test';

import { getAdsterraConfig } from './adsterra-config';
import {
  articleAdIndex,
  isolatedAdDocument,
  publicAdPage,
} from './adsterra-policy';

test('sponsor links cover public pages without including tool editors or sensitive surfaces', () => {
  for (const path of [
    '/',
    '/zh',
    '/blog',
    '/zh/blog/category/guides',
    '/blog/story',
    '/faq',
    '/zh/about',
    '/tools/chat-simulator/faq',
  ]) {
    assert.ok(publicAdPage(path), path);
  }
  for (const path of [
    '/privacy',
    '/zh/terms',
    '/studio',
    '/zh/admin',
    '/sign-in',
    '/settings',
    '/tools/chat-simulator',
    '/blog/category',
    '/blog/a/other',
  ]) {
    assert.equal(publicAdPage(path), null, path);
  }
});

test('article ad goes between the second and third sections, never in a list', () => {
  const heading = { _type: 'block', style: 'h2' };
  const paragraph = { _type: 'block', style: 'normal' };
  const body = [
    paragraph,
    heading,
    paragraph,
    heading,
    paragraph,
    heading,
    paragraph,
  ];
  assert.equal(articleAdIndex(body), 5);
  assert.equal(articleAdIndex(body.slice(0, 4)), 4);
  assert.equal(
    articleAdIndex([heading, paragraph, heading, paragraph, heading]),
    5
  );
});

test('correct, independent vendor snippets; social loader is immediately above closing body', () => {
  assert.match(
    isolatedAdDocument('native'),
    /<script async[^>]+bauval\.org\/21\/[^>]+><\/script><div id="container-/
  );
  assert.match(isolatedAdDocument('banner'), /'height':50,'width':320/);
  assert.match(
    isolatedAdDocument('social'),
    /bauval\.org\/14\/[^>]+><\/script><\/body>/
  );
  assert.doesNotMatch(isolatedAdDocument('banner'), /bauval\.org\/14\//);
});

test('live homepage and overlays require separate switches', () => {
  const settings = [
    'ADSTERRA_MODE',
    'ADSTERRA_HOME_ADS_CONFIRMED',
    'ADSTERRA_ARTICLE_STICKY',
    'ADSTERRA_SOCIAL_BAR',
  ];
  const previous = settings.map((key) => process.env[key]);
  try {
    for (const key of settings) delete process.env[key];
    assert.deepEqual(getAdsterraConfig(), {
      mode: 'off',
      homepage: false,
      articleSticky: false,
      socialBar: false,
    });
    process.env.ADSTERRA_MODE = 'live';
    assert.deepEqual(getAdsterraConfig(), {
      mode: 'live',
      homepage: false,
      articleSticky: false,
      socialBar: false,
    });
    process.env.ADSTERRA_HOME_ADS_CONFIRMED = 'true';
    process.env.ADSTERRA_SOCIAL_BAR = 'true';
    assert.equal(getAdsterraConfig().homepage, true);
    assert.equal(getAdsterraConfig().socialBar, true);
  } finally {
    settings.forEach((key, index) => {
      const old = previous[index];
      if (old === undefined) delete process.env[key];
      else process.env[key] = old;
    });
  }
});
