// node build.js → index.html（アーティファクトとしてそのまま公開できる1ファイル）
const fs = require('fs');
const p = (f) => fs.readFileSync(__dirname + '/src/' + f, 'utf8');
const put = (s, mark, f) => { if (!s.includes(mark)) throw new Error('目印がない: ' + mark); return s.replace(mark, () => p(f)); };
const app = [['  /*__CLIPS__*/', 'clips.js'], ['  /*__PLAY__*/', 'play.js'], ['  /*__TOEIC__*/', 'toeic.js'], ['  /*__MNSTORY__*/', 'mnstory.js']].reduce((s, [mark, f]) => put(s, mark, f), p('app.js'));
const wrap = (name, files, names) => `const ${name} = (() => {\n${files.map(p).join('\n')}\nreturn { ${names} };\n})();`;
const scripts = [
  wrap('TOEIC_EXTRA', ['toeic-extra/vocab.js', 'toeic-extra/drills.js', 'toeic-extra/part6.js', 'toeic-extra/part1.js', 'toeic-extra/part1-art.js', 'toeic-extra/easy.js'], 'VOCAB, LESSONS, P5, P2, P34, P7, P6, P1, P1_ART, EASY'),
  wrap('MN_STORY', ['mn-story/data.js'], 'PEOPLE, LETTER, CHAPTERS, PROLOGUE, PRAISE') + '\n' + wrap('MN_ART', ['mn-story/art.js'], 'drawScene, drawBust, drawCount'),
  ...['audio-index.js', 'content.js', 'toeic-data.js', 'mahjong.js', 'mjgame.js', 'chessai.js', 'pieces.js', 'board3d.js', 'mj3d.js'].map(p),
  app,
];
for (const s of scripts) if (s.includes('</script')) throw new Error('スクリプトの中に </script がある');
// 上下の余白は iPhone のアプリで画面の端まで表示されるときのため
const base = ':root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}';
const out = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>${base}</style>
${p('head.html').trim()}
</head>
<body>
<div id="app"></div>
${scripts.map((s) => `<script>\n${s.trimEnd()}\n</script>`).join('\n')}
</body>
</html>
`;
fs.writeFileSync(__dirname + '/index.html', out);
console.log('index.html', (Buffer.byteLength(out) / 1024).toFixed(1) + ' KB');
