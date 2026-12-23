#!/bin/bash
# 録音を作る：bash voice/make.sh <作業フォルダ（リポジトリの外）>
# 前に作ったときから中身が変わった束だけを作り直す。途中で止めても、続きからやれる。
# つながる必要があるところ：pypi.org、conda.anaconda.org、huggingface.co と、その転送先の us.aws.cdn.hf.co
set -euo pipefail
cd "$(dirname "$0")"; W=$(realpath -m "$1"); N=${2:-4}; PY="$W/env/bin/python"
mkdir -p "$W/kokoro/voices" "$W/asr" "$W/spacy" "$W/wav"
get() { [ -s "$1" ] || { echo "取得 $(basename "$1")"; curl -fsSL --retry 4 -o "$1.part" "$2"; mv "$1.part" "$1"; }; }
[ -x "$W/env/bin/pip" ] || python3 -m venv "$W/env"
"$W/env/bin/pip" install -q -r requirements.txt; "$W/env/bin/pip" install -q --ignore-requires-python --no-deps misaki==0.9.4

# 声（Kokoro-82M、Apache-2.0）・聞き取り（Parakeet、CC-BY-4.0）・文の品詞を見分ける辞書（spaCy、MIT）
K=https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/main; A=https://huggingface.co/istupakov/parakeet-tdt-0.6b-v2-onnx/resolve/main
get "$W/kokoro/model.onnx" $K/onnx/model.onnx; get "$W/kokoro/tokenizer.json" $K/tokenizer.json
for v in af_heart af_bella af_sarah am_michael am_fenrir am_puck bf_emma bm_george; do get "$W/kokoro/voices/$v.bin" $K/voices/$v.bin; done
for f in encoder-model.int8.onnx decoder_joint-model.int8.onnx nemo128.onnx vocab.txt config.json; do get "$W/asr/$f" $A/$f; done
if [ -z "$(find -L "$W/spacy" -name config.cfg)" ]; then
  get "$W/spacy.conda" https://conda.anaconda.org/conda-forge/noarch/spacy-model-en_core_web_sm-3.8.0-pyhd8ed1ab_0.conda
  "$PY" -I -c "import sys,zipfile,tarfile,zstandard; z=zipfile.ZipFile(sys.argv[1]); n=[x for x in z.namelist() if x.startswith('pkg-')][0]; tarfile.open(fileobj=zstandard.ZstdDecompressor().stream_reader(z.open(n)),mode='r|').extractall(sys.argv[2],filter='data')" "$W/spacy.conda" "$W/spacy"
fi
SP=$(dirname "$(find -L "$W/spacy" -name config.cfg | head -1)")

node lines.js > "$W/lines.json"
"$PY" -W ignore phon.py "$W/lines.json" "$W/phon.json" --spacy "$SP"
for k in $(seq 0 $((N - 1))); do "$PY" say.py "$W/phon.json" "$W/wav" --kokoro "$W/kokoro" --part "$k/$N" & done; wait
for k in $(seq 0 $((N - 1))); do "$PY" -W ignore check.py "$W/phon.json" "$W/wav" "$W/chk-$k.json" --asr "$W/asr" --spacy "$SP" --part "$k/$N" & done; wait
"$PY" check.py --list "$W"/chk-*.json   # ずれの大きい順。1行ずつ見て、読みまちがいなら lines.js の SAY か phon.py の NAMES を直して、もう一度
"$PY" pack.py "$W/phon.json" "$W/wav"
cd .. && node build.js && node tests/audio.js
