(function (root) {
  const names = {
    'head cabbage': 'キャベツ',
    'broccoli': 'ブロッコリー',
    'cauliflower': 'カリフラワー',
    'zucchini': 'ズッキーニ',
    'cucumber': 'きゅうり',
    'bell pepper': 'ピーマン',
    'mushroom': 'きのこ',
    'Granny Smith': 'りんご',
    'strawberry': 'いちご',
    'orange': 'オレンジ',
    'lemon': 'レモン',
    'pineapple': 'パイナップル',
    'banana': 'バナナ',
    'spaghetti squash': 'そうめんかぼちゃ',
    'acorn squash': 'どんぐりかぼちゃ',
    'butternut squash': 'バターナッツかぼちゃ',
    'artichoke': 'アーティチョーク',
    'cardoon': 'カルドン',
    'fig': 'いちじく',
    'jackfruit': 'ジャックフルーツ',
    'custard apple': 'バンレイシ',
    'pomegranate': 'ざくろ',
    'corn': 'とうもろこし',
    'French loaf': 'バゲット',
    'bagel': 'ベーグル',
    'pretzel': 'プレッツェル',
    'dough': 'パン生地',
    'ice cream': 'アイスクリーム',
    'ice lolly': 'アイスキャンディー',
    'chocolate sauce': 'チョコレートソース'
  };
  function select(categories) {
    const ranked = categories.filter(item => Number.isFinite(item.score) && item.score >= 0)
      .sort((a, b) => b.score - a.score);
    const first = ranked[0];
    // The overall winner must be a supported food. Never renormalize food-only scores.
    if (!first || !names[first.categoryName] || first.score < 0.45) {
      return { candidates: [], automatic: false };
    }
    const candidates = ranked.filter(item => names[item.categoryName] && item.score >= 0.10)
      .slice(0, 3).map(item => ({ name: names[item.categoryName], score: item.score }));
    const gap = first.score - (ranked[1]?.score || 0);
    return { candidates, automatic: first.score >= 0.85 && gap >= 0.25 };
  }
  const policy = { names, select };
  if (typeof module !== 'undefined' && module.exports) module.exports = policy;
  else root.FridgeRecognitionPolicy = policy;
})(globalThis);
