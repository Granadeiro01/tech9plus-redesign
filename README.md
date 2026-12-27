# TECH 9+ site redesign (prototype)

A whole-site prototype for TECH 9+, a CNC, laser and 3D printing workshop in Loulé, Algarve.

This is a design prototype, not the site in production. Nothing is sent from the page:
the WhatsApp and email buttons open the visitor's own app with the request already written.
Every fact the workshop has not supplied yet shows as a dashed blank ("por confirmar").

## Run it

It is a static site with no build step. Serve the folder with anything:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Portuguese is the default; the EN button switches language.

## What is in it

Each view has its own address, as a plain `#name` after the URL.

| Address | View |
| --- | --- |
| `#inicio` | Home: two doors ("Tenho uma ideia", "Tenho um ficheiro") and a sign you can type on |
| `#ideia` | Guided request in four plain questions, ending in a ready-written message |
| `#ficheiro` | File check in the browser: pictures (PNG, JPG), drawings (SVG, DXF), 3D models (STL, OBJ) |
| `#estudio` | 3D studio: text, shape, material, your own drawing and your own outline, with an example price |
| `#cnc` `#laser` `#impressao-3d` | One page per service |
| `#trabalhos` | Work shown so far |
| `#ficha-tecnica` | Spec sheet, three processes side by side |
| `#oficina` | Contacts, address, hours |
| `#marca` | Brand sheet (internal, in English) |
| `#revisao` | Four-hat design review and the limits of this prototype (internal, in English) |

The "Quatro chapéus" button at the side overlays the design notes on any view.

## Files

| File | Job |
| --- | --- |
| `index.html` | Markup and all the CSS |
| `app.js` | Views, routing, state, the guided request, the file check, the studio panel, the request text, the review |
| `bancada.js` | The 3D bench (three.js): the piece, the router, the laser, the printer, the camera |
| `forma.js` | Reads a picture: line work or tones, and the outline for a piece |
| `medir.js` | Measures STL, OBJ, SVG and DXF files |
| `img/` | Photos and logo taken from the current live site, plus material textures |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

Loaded from outside: three.js r160 (jsDelivr) and two Google Fonts (National Park, JetBrains Mono).
Files a visitor gives the site are read in their browser and never uploaded.

## Put it online

- **GitHub Pages:** Settings, Pages, "Deploy from a branch", `main`, `/ (root)`.
  On a free plan Pages needs the repository to be public.
- **Vercel:** import the repository. Framework preset "Other", no build command, output directory left empty.

`index.html` carries `<meta name="robots" content="noindex,nofollow">`, so a preview link does not show up in search
next to the real site.

## Before this could replace the live site

1. Fill the blanks. Only the workshop can supply these:
   - Opening hours, and confirmation of the address
   - Which number is which: the live site calls 965 014 578 and sends WhatsApp to 960 431 211
   - Machines and their work areas
   - Thicknesses, cutter sizes, kerf, layer heights and tolerances
   - Whether metal, leather and fabric can be worked
   - Minimum order or set-up fee
   - Standard and rush lead times, and a reply-time promise
   - Shipping area, carriers and local pickup
   - Real prices: the studio shows example rates that were made up
   - Whether photographs are engraved, and the resolution of the engraving
   - "From" prices for three typical jobs, for the home page
   - The Google rating, to show next to the address
   - For each job: place, year and the client's permission to show it
   - Course dates, format and price
   - File retention period and whether an NDA is offered
   - Legal entity and tax number
   - Filament colours in stock
   - A vector original of the logo
   - Whether "9+" comes from "Loja 9". If so, say it once on the workshop page
2. Decide how a request arrives. Today it is handed to WhatsApp or email with the text written.
   A live build would post it to a backend and upload the customer's file.
3. Take out the internal parts: `#marca`, `#revisao`, the "Quatro chapéus" button and its notes.
4. Remove the `noindex` line and the "Protótipo" wording in the footer and the send panel.

## What was checked, and what was not

- Desktop Chrome at several window sizes, in Portuguese and English: no sideways scroll, no clipped labels,
  text contrast at or above 4.5:1 where it was measured.
- The file check passed 107 known-answer checks on 20 generated files.
- The reading of pictures was tried on 22 generated test pictures, not on a customer's real file.
- Not checked: Safari, Firefox, a real phone.

The full list is on the `#revisao` view.
