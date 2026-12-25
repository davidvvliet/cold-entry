# Models

Everything here is built from **CC0 1.0** (public domain) sources. Each clothing and hair file used states CC0 in its own header; the pack pages list the skins as CC0.

## People (`public/models/people.bin` and its pictures)

| Source | Used for | Where |
|---|---|---|
| MakeHuman base mesh hm08, shape targets, default skeleton and weights (CC0, LICENSE.md section C) | bodies, joints, skinning | https://github.com/makehumancommunity/makehuman |
| MakeHuman system assets | casual suits 01 and 05, elegant suits (m, f), shoes, hair short01, short02, short04, ponytail01, eyebrows, eyes, Caucasian and African skins | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html |
| Suits 01 (toigo) | double-breasted suit, tie and jacket, jacket and bow tie, dinner jacket | https://static.makehumancommunity.org/assets/assetpacks/suits01.html |
| Suits 02 (Donitz) | monk's robe | https://static.makehumancommunity.org/assets/assetpacks/suits02.html |
| Shoes 01 (toigo) | ankle boots, flats | https://static.makehumancommunity.org/assets/assetpacks/shoes01.html |
| Dress 01 (toigo) | halter dress | https://static.makehumancommunity.org/assets/assetpacks/dress01.html |
| Hair 01 (toigo) | bob | https://static.makehumancommunity.org/assets/assetpacks/hair01.html |

Made here, from nothing: all helmets, visors, hoods, gas masks, respirators, goggles, welding masks, banquet masks, vests, capes, coat tails, belts, pouches, hands. Fabrics come from `public/tex` (see TEXTURES.md).

Not used on purpose: `rehmanpolanski_hair_bun_brown` from Hair 01, whose own file says AGPL3 although the pack is listed as CC0.

No longer used: three skins from Skins 02 (`jartur69_middleage_slavic_male…`, `jartur69_old_slavic_male…`, `mindfront_aksel_skin`). The pack page says CC0 (read 25 December 2026), but the files carry no licence note and the pages of the items are gone. Faces m3, m4, m6 and m9 now use the system skins, beards are made in code.

## Rebuilding
Scripts are in `src/actors/char-build`. Unpack the sources outside the repository into `$MH_SRC/mhsrc` (base mesh, skeleton, weights, `t/` targets) and `$MH_SRC/packs/<pack>`.
```
export MH_SRC=/some/dir CHAR_OUT=/some/other/dir
node src/actors/char-build/run.mjs all      # or outfit and head names; needs Blender 5
python3 src/actors/char-build/pack.py $CHAR_OUT public/models && node src/actors/char-build/pack.mjs $CHAR_OUT public/models
```
`outfits.py` says who wears what, `headgear.py` holds the parametric headgear, `heads.py` the faces.
