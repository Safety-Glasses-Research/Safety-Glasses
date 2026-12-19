# Safety Glasses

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

The site code is available under the MIT License. The original site copy are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Individual project files use the license specified by their makers.
