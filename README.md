# Safety Glasses

Safety Glasses is a research lab working on physical intelligence, robotics, hardware, and artificial intelligence. The site introduces the lab, explains its research, and accepts product quote requests and consulting inquiries.

## GitHub Pages

[Visit Safety Glasses](https://safety-glasses-research.github.io/Safety-Glasses/). Pushes to `main` run the tests and deploy `dist/pages/` through GitHub Actions. Run `npm run build:pages` to generate these static files locally.

On GitHub Pages, contact and quote requests open a draft addressed to safetyglasses.research@gmail.com. Visitors send the message in their email app. The static build includes the example projects and has no database connection.

## Run locally

Use Node.js 22.13 or newer. There are no packages to install.

```sh
npm run dev
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The development server stores data in `data/openbench.sqlite`. Use `PORT` to choose a different port or `OPENBENCH_DB` to select a different database file.

```sh
npm run build
npm test
```

The build produces a Cloudflare Worker at `dist/server/index.js` with embedded web assets. Production storage uses the `DB` D1 binding. Apply the SQL migrations in `drizzle/` in order on that database. ChatGPT Sites applies them when deploying the packaged build.

## Inquiries and sales on the Worker

The contact form posts to `/api/inquiries`. Review the `inquiries` table in the site's database for names, reply addresses, topics, messages and submission times. The site does not email notifications or collect payments. Sales start with a request for pricing and availability. Existing shared project links still open their original project details separately from the lab's products.

## Replace the photos

Replace the JPEGs in [public/assets/photos](public/assets/photos) and edit their alt text in [public/index.html](public/index.html). Gallery captions use the same alt text. Landscape images around 1400 pixels wide work well. The site displays the photos in grayscale and crops them to fit. Rebuild after replacing files.

| Placement | Filename | Temporary photo credit |
| --- | --- | --- |
| Gallery, far left | circuit.jpg | [Adrien](https://unsplash.com/photos/CKJipDZ7rTg) |
| Gallery, left | automation.jpg | [Testalize.me](https://unsplash.com/photos/9xHsWmh3m_4) |
| Gallery, center | robot.jpg | [Franck V.](https://unsplash.com/photos/rDxP1tF3CmA) |
| Gallery, right | soldering.jpg | [Blaz Erzetic](https://unsplash.com/photos/rP30_20fDpw) |
| Gallery, far right | gripper.jpg | [Enchanted Tools](https://unsplash.com/photos/vJXjiHvW2vc) |
| Products | components.jpg | [Ludovico Ceroseis](https://unsplash.com/photos/8hcIIZ8SoyU) |
| Consulting | prototype.jpg | [Svitlanka Dlinnaya](https://unsplash.com/photos/Ou6MDRwsFOY) |

## License

The site code is available under the MIT License. The original site copy is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Temporary photographs are used under the [Unsplash License](https://unsplash.com/license). Instrument Serif and Inter are bundled with their licenses in [public/assets/fonts](public/assets/fonts). Individual project files use the license specified by their makers.
