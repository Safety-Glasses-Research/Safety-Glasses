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

## Edit the pages

The homepage is [public/index.html](public/index.html). The Research, Projects, Consulting and Blog pages each have an HTML file in [sections/](sections) and share the homepage's header, footer and contact form. Their titles and descriptions are in [scripts/pages.mjs](scripts/pages.mjs).

## Inquiries and sales on the Worker

The contact form posts to `/api/inquiries`. Review the `inquiries` table in the site's database for names, reply addresses, topics, messages and submission times. The site does not email notifications or collect payments. Sales start with a request for pricing and availability. Existing shared project links still open their original project details separately from the lab's products.

## Add images to the gallery

Put images in [public/assets/gallery](public/assets/gallery) and refresh the local site. They appear in the Gallery section on the homepage, below What we study. JPG, PNG, WebP, GIF and SVG files work. Convert HEIC photos from an iPhone to JPG first.

The file name becomes the caption, so `hopping-leg.jpg` is captioned "Hopping leg". Images are sorted by file name. Start names with a number to choose the order, as in `01-hopping-leg.jpg`. The number is left out of the caption.

Resize large photos to around 1600 pixels wide so the page loads quickly. The published site leaves out the section while the folder is empty.

## Add news

Write updates in [sections/news.md](sections/news.md) and refresh the local site. Start each one with `##`, the date and a headline:

```md
## 2026-01-31 Your headline
Write the update here. Add a link like [this](https://example.com).
```

The News section at the end of the homepage shows the newest date first. The published site leaves out the section until there is an update.

## Write blog posts

Add posts to [sections/blog.md](sections/blog.md), each starting with `##`, the date and a title:

```md
## 2026-01-31 Your title
By: Your Name, Another Name
Paper: https://example.com/paper.pdf
Code: https://example.com/code
Data: https://example.com/data

The opening paragraph is also the summary shown in lists.

### A subheading
Add a link like [this](https://example.com).

- Start list items with a dash

![Write the caption here](/assets/blog/photo.jpg)
```

The `By`, `Paper`, `Code` and `Data` lines are optional. Put images in `public/assets/blog`. The first image is also the thumbnail on the homepage.

Each post gets its own page with a link to share and a BibTeX citation. The Blog page lists every post, and the homepage shows the latest three once there is one. The date and title set the page's address, so changing them later breaks links people have saved.

## RSS feed

The site publishes news and blog posts at `/feed.xml`. Its links and the citations use the address in [scripts/posts.mjs](scripts/posts.mjs). Update that address if the site moves.

## Replace the photos

Replace the JPEGs in [public/assets/photos](public/assets/photos) and edit the photo strip's alt text in [public/index.html](public/index.html). Its captions use the same alt text. The Projects and Consulting photos are in [sections/](sections). Landscape images around 1400 pixels wide work well. The site displays the photos in grayscale and crops them to fit. Rebuild after replacing files.

| Placement | Filename | Temporary photo credit |
| --- | --- | --- |
| Photo strip, far left | circuit.jpg | [Adrien](https://unsplash.com/photos/CKJipDZ7rTg) |
| Photo strip, left | automation.jpg | [Testalize.me](https://unsplash.com/photos/9xHsWmh3m_4) |
| Photo strip, center | robot.jpg | [Franck V.](https://unsplash.com/photos/rDxP1tF3CmA) |
| Photo strip, right | soldering.jpg | [Blaz Erzetic](https://unsplash.com/photos/rP30_20fDpw) |
| Photo strip, far right | gripper.jpg | [Enchanted Tools](https://unsplash.com/photos/vJXjiHvW2vc) |
| Projects | components.jpg | [Ludovico Ceroseis](https://unsplash.com/photos/8hcIIZ8SoyU) |
| Consulting | prototype.jpg | [Svitlanka Dlinnaya](https://unsplash.com/photos/Ou6MDRwsFOY) |

## License

The site code is available under the MIT License. The original site copy is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Temporary photographs are used under the [Unsplash License](https://unsplash.com/license). Instrument Serif and Inter are bundled with their licenses in [public/assets/fonts](public/assets/fonts). Individual project files use the license specified by their makers.
