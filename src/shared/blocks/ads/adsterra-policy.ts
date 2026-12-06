export const SMARTLINK =
  'https://araplhn.org/4/493cdc3a98dd09b416b7f8cf9a394b41';

export function publicAdPage(pathname: string) {
  const path =
    pathname.replace(/^\/(en|zh)(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  if (path === '/') return 'home';
  if (path === '/blog') return 'blog';
  if (/^\/blog\/category\/[^/]+$/.test(path)) return 'category';
  if (/^\/blog\/(?!category$)[^/]+$/.test(path)) return 'article';
  if (
    /^\/(faq|about)$/.test(path) ||
    /^\/tools\/chat-simulator\/(faq|about)$/.test(path)
  )
    return 'info';
  return null;
}

export function articleAdIndex(blocks: { _type?: string; style?: string }[]) {
  const headings = blocks.flatMap((block, index) =>
    block._type === 'block' && block.style === 'h2' ? [index] : []
  );
  const paragraphs = blocks.flatMap((block, index) =>
    block._type === 'block' && (!block.style || block.style === 'normal')
      ? [index]
      : []
  );
  // Keep short posts uninterrupted and place the slot at a section boundary.
  const thirdSection = headings[2];
  return thirdSection !== undefined &&
    paragraphs.length >= 4 &&
    paragraphs.filter((index) => index < thirdSection).length >= 2
    ? thirdSection
    : blocks.length;
}

export type AdKind = 'native' | 'banner' | 'social';

export function isolatedAdDocument(kind: AdKind) {
  const markup: Record<AdKind, string> = {
    native:
      '<script async fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/e58285f3f541930fd6c6b219a5b4fcfc"></script><div id="container-e58285f3f541930fd6c6b219a5b4fcfc"></div>',
    banner: `<script>var atOptions = {'key':'ff299290bb442c57108d7a2b630ae91c','format':'iframe','height':50,'width':320,'params':{}};</script><script data-cfasync="false" src="https://bauval.org/22/ff299290bb442c57108d7a2b630ae91c"></script>`,
    social:
      '<script data-cfasync="false" src="https://bauval.org/14/5e21e499213a878e8ceb635cec6b2a36"></script>',
  };
  // Social Bar is the final element immediately above this isolated body's end tag.
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="origin"><style>html,body{margin:0;padding:0;background:transparent}</style></head><body>${markup[kind]}</body></html>`;
}
