(function (root) {
  // Product-name vocabulary, not additional visual model classes. No generated shelf lives.
  const rows = [
    ['キャベツ','きゃべつ'],['ブロッコリー'],['カリフラワー'],['ズッキーニ'],['きゅうり','胡瓜'],
    ['ピーマン'],['パプリカ'],['なす','茄子'],['トマト'],['ミニトマト','プチトマト'],
    ['にんじん','人参'],['大根','だいこん'],['ごぼう','牛蒡'],['れんこん','蓮根'],['かぶ','蕪'],
    ['じゃがいも','馬鈴薯'],['さつまいも','さつま芋'],['里芋','さといも'],['長芋','ながいも'],['山芋','やまいも'],
    ['玉ねぎ','玉葱','たまねぎ'],['長ねぎ','長葱'],['青ねぎ','万能ねぎ'],['にんにく','大蒜'],['しょうが','生姜'],
    ['白菜','はくさい'],['ほうれん草','ほうれんそう'],['小松菜','こまつな'],['レタス'],['サニーレタス'],
    ['水菜','みずな'],['春菊','しゅんぎく'],['にら','韮'],['チンゲン菜','青梗菜'],['豆苗'],
    ['もやし'],['大豆もやし'],['かぼちゃ','南瓜'],['とうもろこし','スイートコーン'],['オクラ'],
    ['アスパラガス'],['セロリ'],['ゴーヤ','にがうり'],['さやいんげん'],['スナップえんどう'],
    ['枝豆','えだまめ'],['そら豆','そらまめ'],['グリーンピース'],['たけのこ','筍'],['大葉','青じそ'],
    ['しいたけ','椎茸'],['しめじ'],['えのき','えのきたけ'],['まいたけ','舞茸'],['エリンギ'],
    ['マッシュルーム'],['なめこ'],['きくらげ','木耳'],['きのこ'],
    ['りんご','林檎'],['バナナ'],['いちご','苺'],['オレンジ'],['みかん','蜜柑'],['レモン'],
    ['グレープフルーツ'],['キウイ','キウイフルーツ'],['ぶどう','葡萄'],['梨','なし'],['桃','もも'],
    ['すいか','西瓜'],['メロン'],['パイナップル'],['マンゴー'],['アボカド'],['ブルーベリー'],
    ['さくらんぼ'],['いちじく'],['柿','かき'],['ざくろ'],['プルーン'],['ライム'],['ゆず','柚子'],
    ['鶏むね肉','鶏胸肉','とりむね肉'],['鶏もも肉','とりもも肉'],['鶏ささみ','ささみ'],['鶏手羽先','手羽先'],
    ['鶏手羽元','手羽元'],['鶏肉'],['豚バラ肉','豚ばら肉'],['豚ロース肉','豚ロース'],['豚こま切れ肉','豚こま'],
    ['豚肩ロース'],['豚ヒレ肉'],['豚肉'],['牛バラ肉'],['牛ロース肉'],['牛もも肉'],['牛肉'],
    ['豚ひき肉','豚挽肉'],['鶏ひき肉','鶏挽肉'],['牛ひき肉','牛挽肉'],['合いびき肉','合挽肉'],['ラム肉','羊肉'],
    ['鮭','サーモン','さけ切身'],['さば','鯖'],['あじ','鯵'],['いわし','鰯'],['さんま','秋刀魚'],
    ['ぶり','鰤'],['たら','鱈'],['たい','真鯛'],['まぐろ','鮪'],['かつお','鰹'],['さわら','鰆'],
    ['ししゃも'],['ほっけ'],['うなぎ','鰻'],['えび','海老'],['いか','烏賊'],['たこ','蛸'],
    ['あさり'],['しじみ'],['ほたて','帆立'],['牡蠣'],['かに','蟹'],['しらす'],['わかめ','若布'],['ひじき'],['昆布'],['海苔','のり'],
    ['卵','たまご','玉子','鶏卵'],['牛乳'],['低脂肪乳'],['豆乳'],['ヨーグルト'],['バター'],['マーガリン'],
    ['チーズ'],['クリームチーズ'],['スライスチーズ'],['生クリーム'],['練乳'],['木綿豆腐','もめんとうふ','木綿'],['絹ごし豆腐','絹豆腐','きぬごしとうふ'],
    ['豆腐','とうふ'],['厚揚げ'],['油揚げ'],['納豆'],['おから'],['こんにゃく','蒟蒻'],['しらたき'],
    ['ハム'],['ベーコン'],['ウインナー','ソーセージ'],['ちくわ','竹輪'],['かまぼこ','蒲鉾'],['はんぺん'],['さつま揚げ'],['カニカマ'],
    ['ツナ缶','シーチキン'],['さば缶'],['トマト缶'],['コーン缶'],['食パン'],['バゲット','フランスパン'],['ベーグル'],
    ['うどん'],['そば','蕎麦'],['中華麺'],['パスタ','スパゲッティ'],['米','白米'],['もち','切り餅'],['小麦粉'],['片栗粉'],
    ['パン粉'],['オートミール'],['味噌','みそ'],['しょうゆ','醤油'],['マヨネーズ'],['ケチャップ'],['キムチ'],['梅干し'],
    ['チキンラーメン'],['鶏がらスープ'],['アイスクリーム'],['アイスキャンディー'],['チョコレートソース'],
    ['そうめんかぼちゃ'],['どんぐりかぼちゃ'],['バターナッツかぼちゃ'],['アーティチョーク'],['カルドン'],['ジャックフルーツ'],['バンレイシ'],['プレッツェル'],['パン生地']
  ];
  function normalize(value) {
    return String(value).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[ \t　]/g, '');
  }
  const entries = rows.map(([name, ...aliases]) => ({ name, aliases: [name, ...aliases].map(normalize) }));
  function matchText(text, confidence = 0) {
    const matches = new Map();
    let ingredientSection = false;
    for (const raw of String(text).split(/\r?\n/)) {
      if (/原材料|アレルギ/.test(raw)) { ingredientSection = true; continue; }
      if (/^(?:商品名|名称|品名|賞味|消費|保存|内容量|製造)/.test(raw.trim())) ingredientSection = false;
      if (ingredientSection || /株式会社|有限会社|JA全|ＪＡ全|石鹸|石けん|洗剤|シャンプー|化粧|ペット|犬用|猫用|キャット|ドッグ/.test(raw)) continue;
      if (/原材料|アレルギ|含まれ|含む|製造者|製造所|販売者|栄養|お召し上がり|賞味|消費|保存方法|使用上/.test(raw)) continue;
      const line = normalize(raw).replace(/^(?:商品名|品名|名称)[:：]?/, '');
      if (!line || line.length > 65) continue;
      const found = entries.flatMap(entry => entry.aliases.filter(alias => {
        // One-character labels only count as a whole title, not substrings (牛乳 -> 卵, 食パン -> 米).
        return alias.length === 1 ? line === alias : line.includes(alias);
      }).map(alias => ({ name: entry.name, alias })));
      for (const item of found) {
        if (found.some(other => other.alias.length > item.alias.length && other.alias.includes(item.alias))) continue;
        const exact = item.alias === line && item.alias !== '木綿'; // Cotton alone also names a non-food material: require selection.
        const candidate = { name: item.name, score: Math.max(0, Math.min(1, confidence / 100)), exact };
        if (!matches.has(item.name) || exact) matches.set(item.name, candidate);
      }
    }
    return [...matches.values()].slice(0, 3);
  }
  function parseDeadlines(text) {
    const results = [], lines = String(text).normalize('NFKC').split(/\r?\n/).map(x => x.replace(/[ \t　]/g, '')).filter(Boolean);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const markers = [...line.matchAll(/賞味期限|消費期限/g)];
      if (markers.length !== 1 || /製造|加工|包装/.test(line)) continue;
      const marker = markers[0];
      let after = line.slice(marker.index + marker[0].length);
      if (!/^[:：]?(?:\d|$)/.test(after)) continue;
      if (!/\d/.test(after) && !/製造|加工|包装|賞味|消費/.test(lines[i + 1] || '')) after = lines[i + 1] || '';
      // Full 4-digit year only. Month-only, 2-digit year, location references and invalid dates stay manual.
      const dates = [...after.matchAll(/(?<!\d)(20\d{2})[年./-](\d{1,2})[月./-](\d{1,2})日?(?!\d)/g)];
      if (dates.length !== 1 || /製造|加工|包装/.test(after)) continue;
      const [, year, month, day] = dates[0], y = Number(year), m = Number(month), d = Number(day);
      const check = new Date(Date.UTC(y, m - 1, d));
      if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) continue;
      const result = { type: marker[0] === '消費期限' ? 'use' : 'best', date: `${year}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}` };
      if (!results.some(x => x.type === result.type && x.date === result.date)) results.push(result);
    }
    // Conflicting dates/types are displayed individually for confirmation, never auto-applied.
    return results.slice(0, 3);
  }
  function combine(visual, texts) {
    const ocr = texts.flatMap(result => matchText(result.text, result.confidence));
    const unique = [...new Map(ocr.map(x => [x.name, x])).values()];
    if (!unique.length) return visual;
    const candidates = [...new Map([...unique, ...visual.candidates].map(x => [x.name, x])).values()].slice(0, 3);
    const same = visual.candidates.length > 0 && visual.candidates[0].name === unique[0].name;
    const conflict = visual.candidates.length > 0 && !same;
    const automatic = !conflict && unique.length === 1 && (same && visual.automatic || unique[0].exact && unique[0].score >= 0.90);
    return { candidates, automatic: Boolean(automatic), conflict };
  }
  const policy = { entries, normalize, matchText, parseDeadlines, combine };
  if (typeof module !== 'undefined' && module.exports) module.exports = policy;
  else root.FridgeOCRPolicy = policy;
})(globalThis);
