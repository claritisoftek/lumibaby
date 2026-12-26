# LumiBaby

**[View live demo ↗](https://claritisoftek.github.io/lumibaby/)** · [Admin preview](https://claritisoftek.github.io/lumibaby/admin/)

The GitHub Pages demo runs in your browser. Explore the catalog and try checkout with sample data. The admin preview is a screenshot. No forms send personal details to a server.

An everyday baby clothing store with 35 products priced in PKR. A parent can explore the collection on a phone while the shop owner previews changes to the nursery scene and storefront.

**Node.js 24 · JavaScript · Three.js · Cloudflare Workers · D1 · R2**

![LumiBaby homepage](docs/preview.jpg)

[Mobile view](docs/mobile.jpg) · [Admin panel](docs/admin.jpg) · [License](LICENSE)

## Try it locally

Use Node.js 24.2 or later with npm.

```sh
npm ci
npm run dev
```

Open [the homepage](http://127.0.0.1:5173/) and [the editor](http://127.0.0.1:5173/admin). Local development simulates an owner on the loopback interface. Keep the server on your own machine and use sample data only.

1. Try the newborn filter and open a product to choose a size.
2. Visit `/#3d` to rotate and zoom the bunny or teddy. Pause the motion or try the reduced-motion setting on your device.
3. In `/admin`, open **3D & motion**. Change the character and colors, preview them at phone width, then save.

## How it works

[nursery.js](nursery.js) shares scene geometry between the interactive WebGL view and the canvas fallback. [The test suite](scripts/tests.mjs) covers motion settings, owner previews, historical receipts and PKR delivery pricing. Models illustrate the collection. Product photography is managed separately.

Local SQLite data and uploads stay in `.local/`. To require a local password, set `LOCAL_ADMIN_PASSWORD` and use the username `admin`. Run `npm run build` followed by `npm test` to test the packaged Worker with a temporary database.

## Hosting

The build writes `dist/server/index.js`. The hosted version expects a trusted Sites gateway that authenticates users and replaces the identity header. Keep the Worker behind that gateway. Bind D1 as `DB` and R2 as `BUCKET`, apply the [migrations](drizzle/) and set the private `ADMIN_EMAIL` binding in the hosting environment.

For Sites deployments, copy [hosting.example.json](hosting.example.json) to `.openai/hosting.json` and set your own project ID before building. Local builds work without that file. See [operator notes](docs/operations.md) for more details.

## Build the Pages demo

Run `npm ci` and `npm run pages` with Node.js 24.2 or newer. Serve `dist/pages/` through a local HTTP server to preview the site. The `gh-pages` branch holds the published static files. The full application and its backend remain on `main`.

## License

Copyright © 2026 claritisoftek. The original application code is licensed under the [GNU General Public License](LICENSE), version 3 or any later version (`GPL-3.0-or-later`). It is provided without warranty.

Three.js, Lucide icons and the bundled fonts retain their own licenses. See the [third-party notices](licenses/). The illustrations and product imagery were generated for this portfolio demonstration.
