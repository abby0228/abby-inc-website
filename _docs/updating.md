# Keeping the site up to date

Kept in `_docs/` so GitHub Pages does not publish it.

## Figures (items handled, brands, jewellery share)

These come from the sales ledger CSV. Export a new one, then run from this folder:

```
node scripts/update-figures.mjs "C:/Users/robin/Downloads/会社管理 売上YYYYMMDD.csv"
node scripts/build.mjs
```

- Only three columns are read: 管理番号 (to count items), 商品分類 (jewellery share) and ﾌﾞﾗﾝﾄﾞ (brands).
  Prices, costs, suppliers, buyers and dates are never read and never reach the site.
- Every number marked `data-figure="…"` is updated on the Japanese and English pages, and in the
  English translation files, so a later translate run keeps the new numbers.
- Brands: names starting with a Latin letter or digit count, plus the Japanese brands and designers listed
  in `JP_BRANDS` in the script. Gemstones, その他, blanks and unbranded gold are not brands. If a new
  Japanese brand appears in the ledger, add it to `JP_BRANDS`.
- The page text never names a date ("as of …"), so nothing else needs changing.

## Showcase pieces ("在庫から" on the top page, "おすすめの在庫" on the reuse page)

These are a fixed selection, not live stock. To change them:

1. Pick pieces from the Shopify store that have a white studio photo (not the Drive intake photos, which show stock tags).
2. Save each photo as an 800×800 WebP in `assets/img/products/`, named `brand-model-type.webp`
   (for example `cartier-love-bracelet-diamond.webp`): the name helps image search.
3. Edit the `<figure class="tile">` entries in `index.html` and `reuse/index.html`: brand, name, spec line
   and an `alt` that says brand + model + type in Japanese.
4. Add the English name, spec and alt to `tool/en/common.mjs`, then run `node tool/translate.mjs home`
   and `node tool/translate.mjs reuse` from the parent folder.
5. Run `node scripts/build.mjs`. It also refreshes the image list in `sitemap.xml`.
6. Record the photos in `_docs/image-sources.md`.

Remove a piece once it has sold, or keep it and change the section note to say these are past examples.

## Search engines

- `sitemap.xml` lists every page with its other-language version and the photos on it.
- Old URLs from the previous site (`/reuse/inquiry.html` and so on) are small pages that send visitors
  to the new page and tell search engines not to index them. `404.html` handles everything else.
