export type AdsterraMode = 'off' | 'preview' | 'live';

export function getAdsterraConfig() {
  const value = process.env.ADSTERRA_MODE;
  const mode: AdsterraMode =
    value === 'preview' || value === 'live' ? value : 'off';

  return {
    mode,
    homepage:
      mode === 'preview' ||
      (mode === 'live' && process.env.ADSTERRA_HOME_ADS_CONFIRMED === 'true'),
    articleSticky:
      mode !== 'off' && process.env.ADSTERRA_ARTICLE_STICKY === 'true',
    socialBar: mode !== 'off' && process.env.ADSTERRA_SOCIAL_BAR === 'true',
  };
}
