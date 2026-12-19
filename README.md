# Openbench

A makerspace for people sharing open-source projects. Every live listing includes a public URL for editable designs, source, and build instructions, plus an open license. Makers can add a USD price and a link to their own checkout for a kit or finished build. The starter catalog contains three labeled concepts to demonstrate what a listing looks like.

## Run locally

Use Node.js 22.13 or newer. There are no packages to install.

```sh
npm run dev
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The development server stores listings in `data/openbench.sqlite`. Use `PORT` to choose a different port or `OPENBENCH_DB` to select a different database file.

```sh
npm run build
npm test
```

The build produces a Cloudflare Worker at `dist/server/index.js` with embedded web assets. Production storage uses the `DB` D1 binding. Apply the SQL migrations in `drizzle/` in order on that database. ChatGPT Sites applies them when deploying the packaged build.

## License

The site code is available under the MIT License. The original site copy, logo, and illustrations are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Individual project files use the license specified by their makers.

## Artwork

Images in `public/assets/` were created with the built-in ImageGen tool for this site.

| Image | ImageGen brief |
| --- | --- |
| `workshop.jpg` | Cinematic analog editorial photo of builders working together at a long electronics bench in a sunlit brick industrial studio. Warm film grain and a panoramic composition. |
| `keyboard.jpg` | Overhead editorial product photo of an unbranded split mechanical keyboard with ochre and cream keycaps on a beige workshop surface. |
| `sensor.jpg` | Editorial product photo of an experimental soil moisture probe with a bare PCB and printed terracotta enclosure against a moss green backdrop. |
| `jig.jpg` | Editorial product still life of a cobalt-blue 3D-printed modular jig with machined aluminum rods on a graphite-gray tabletop. |
