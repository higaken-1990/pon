#!/usr/bin/env bash
# 本番の版を調べる・待つ・戻す。GitHub Actions から使う
set -euo pipefail

# 新しい順に並んだ、これまでに出した版の番号。1つの版に全部の人が来ていた物だけを数える
versions() {
  npx cf workers deployments list --worker pon |
    jq -e '[.deployments[].versions | select(length == 1) | .[0].version_id]'
}

case "${1:-}" in
now) versions | jq -er '.[0]' ;;
# だめな版から戻した後は [前, だめ, 前, その前] と並ぶ。だめな版に戻らないよう、今の版を初めて出した時より前を選ぶ
last) versions | jq -er '.[rindex([.[0]]) + 1]' ;;
wait)
  # 世界中に届くまで少しかかる。今組み立てた物と同じ sw.js が返るまで待つ
  for _ in $(seq 60); do
    if curl --silent --fail "https://${PON_DOMAIN}/sw.js" | cmp --silent - .cloudflare/output/v1/workers/default/assets/sw.js; then exit 0; fi
    sleep "${PAUSE:-3}"
  done
  echo '新しい版が届かない' >&2
  exit 1
  ;;
back)
  [[ "${2:-}" =~ ^[0-9a-f-]{36}$ ]] || { echo '戻す版が分からない' >&2; exit 1; }
  npx cf workers deployments create --worker pon --strategy percentage \
    --versions "[{\"version_id\":\"$2\",\"percentage\":100}]"
  ;;
*)
  echo '使い方: release.sh now | last | wait | back <版>' >&2
  exit 1
  ;;
esac
