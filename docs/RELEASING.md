# Releasing

A release puts the game on [play.rookmarch.party](https://play.rookmarch.party) and the website on [rookmarch.party](https://rookmarch.party). **It disconnects running matches**, so make one when nobody is playing.

## With a tag

```sh
git tag v1.0.7
git push origin v1.0.7
```

The name is `v` and three numbers, and the commit has to be on `main`. The [release workflow](../.github/workflows/release.yml) then runs all of CI, puts the game and the website online, and makes a release on GitHub with the source code.

It needs a repository secret named `CLOUDFLARE_API_TOKEN`: a token of the Cloudflare account that holds rookmarch.party, made from the template "Edit Cloudflare Workers".

## By hand

Sign in once, with a profile that only this folder uses:

```sh
pnpm --filter @rookmarch/server exec wrangler auth create rookmarch
pnpm --filter @rookmarch/server exec wrangler auth activate rookmarch "$PWD"
```

| Command | What it does |
|---|---|
| `pnpm --filter @rookmarch/server run deploy` | Puts the game online. With `--dry-run` it only builds |
| `pnpm --filter @rookmarch/site run deploy` | Puts the website online, and tells search engines which pages have changed |
