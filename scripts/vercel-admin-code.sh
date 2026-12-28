#!/bin/sh
# Internetdagi saytning kirish kodlari (lokal bazaga tegmaydi):
#   npm run vercel:admin-code -- create "Boshliq" --role SUPER_ADMIN
#   npm run vercel:admin-code -- list
# `vercel env run` lokal .env ni ham yuklaydi, shuning uchun baza manzili va ADMIN_SECRET aniq ko'rsatiladi.
set -eu
case "${DATABASE_URL_UNPOOLED:-}" in
  *.neon.tech/*) ;;
  *) echo "❌ Internetdagi baza manzili topilmadi"; exit 1 ;;
esac
[ -f .env.vercel ] || { echo "❌ .env.vercel yo'q. Avval: npm run vercel:env"; exit 1; }
DATABASE_URL="$DATABASE_URL_UNPOOLED"
ADMIN_SECRET=""
. ./.env.vercel
[ -n "$ADMIN_SECRET" ] || { echo "❌ .env.vercel da ADMIN_SECRET yo'q"; exit 1; }
export DATABASE_URL ADMIN_SECRET NODE_NO_WARNINGS=1
exec tsx scripts/admin-code.ts "$@"
