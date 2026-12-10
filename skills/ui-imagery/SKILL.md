---
name: ui-imagery
description: Chooses, directs and places the pictures in an interface, covering icon systems, photography, illustration, product shots, avatars, logos, image generation briefs, cropping, aspect ratios, alt text and image handoff. Use when the user asks for icons, images, photos, illustrations, a hero visual, an image prompt or an icon set, or when a UI uses emoji as icons, mixed icon styles, stock photos of handshakes and robots, 3D blobs, the same abstract gradient on every page, stretched or badly cropped images, or pictures that could belong to any product.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.0
---

# UI Imagery

Part of unslop-kit by Athul Iyju Jacob. Pictures are the fastest way to show what a product is, and the fastest way to show that nobody thought about it. A glowing brain, a handshake, a floating 3D shape and a rocket emoji say the same thing on every site: there was nothing real to show, or no one looked for it. This skill finds the real thing, decides how it is shown, and keeps every icon and image in one visual language.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. What real material exists: product screens, photos of the place, people, work, results? [none supplied: build with sized empty slots and list what to shoot or supply]
2. Is there an icon set or illustration style already in use? [keep the one used most, and remove the rest]
3. May images be generated, and with which tool and budget? [no: write the brief and the prompt, and wait for a yes]
4. Do you have the rights to every image on the page now? [treat unknown sources as unlicensed and list them]

## Run it

1. **Inventory** every icon, photo, illustration, logo and decorative shape on the screen: what it is, where it came from, what it tells the visitor.
2. **Cut what tells nothing.** Decoration that could sit on any product goes first.
3. **Decide what to show** in each remaining slot, from the list under Show the real thing.
4. **Unify the icons,** then the images.
5. **Place and crop** for every width, and write alt text.
6. **Hand over** files in the right format and size (with `unslop-perf` for the details), and list anything still missing.

## Show the real thing

In order of strength:

1. **The product itself:** a real screen, the real object, the real place. Cropped to the part that matters, not a whole dashboard shrunk to a thumbnail.
2. **What it produces:** the thing the customer ends up with. The finished pot, the booked class, the report.
3. **The people:** the actual team or customers, photographed where they work, named with permission.
4. **A faithful drawing** of the product or process, when it cannot be photographed.
5. **Nothing.** Type and space, done well, beat a picture that says nothing.

Stock images of generic offices, handshakes, robots and headset-wearing agents rank below nothing.

## Icons

- **One family** across the product: one grid, one stroke weight, one corner style, either outlined or filled. Mixed sets are the most visible sign of assembly.
- **Size and weight follow the text.** 16px beside 14 to 16px text, 20px beside larger labels, stroke close to the text's stem weight. Icons take the color of the text they sit with.
- **An icon needs a job.** It marks an action or a category the person will scan for. A list where every item has a different decorative icon is slower to read than a plain list.
- **Label them.** An icon alone works for a handful of universal actions: close, search, menu, back. Everything else has a visible label or at least an accessible name.
- **Emoji are content,** for messages and reactions. They are not interface icons: they change per device, ignore the palette and cannot match a stroke weight.
- **No icon in a tinted rounded square** as the default feature block. It is the commonest pattern in generated pages.

## Photos

- **Direction:** one treatment for the whole product. Light, color temperature, distance and subject follow one written sentence, such as "daylight, hands and clay close up, no faces looking at the camera".
- **Crop on purpose.** The subject stays in frame at every width. Use `object-fit: cover` with an `object-position` set for the subject, and a different crop on phones through `<picture>` when the wide crop loses it.
- **Fixed aspect ratios** per slot, set with `aspect-ratio`, so pages do not jump and grids stay even.
- **Text over photos** needs a calm area of the image or a solid scrim behind the text, checked for contrast at every width.
- **People:** real, with consent. Never generate a face and present it as a customer or a team member.

## Illustration and generated images

- **One style,** with stated rules: line weight, palette from the product's colors, level of detail, how people are drawn. Mixed illustration packs read like mixed fonts.
- **Illustrate the specific thing:** this product's steps, this product's objects. Abstract shapes, blobs and gradient meshes explain nothing.
- **Before generating,** show the user the prompt, the tool and the cost, and wait for a yes. Otherwise leave a sized slot and put the prompt in the report.
- **A good brief names:** the subject, what it must show, the setting, the light, the framing and aspect ratio, the palette, and what to avoid. Write it so a photographer could shoot from it.
- **Check generated images closely:** hands, text, logos, reflections, impossible objects. Say in the report that the image is generated, and never use one as evidence of a real customer, place or result.

## Logos and avatars

- Logos are used as supplied: no recoloring, stretching or redrawing. Customer logos need permission, sit in one color at one optical size, and never imply an endorsement that was not given.
- Avatars fall back to initials on a quiet tint, never to a random face. Shape and size are constant per context.

## Alt text and handoff

- Alt text says what the image shows and why it is there, in a sentence. Decorative images get `alt=""`. An image of text repeats the text.
- SVG for icons, logos and line drawings. AVIF or WebP for photos, sized to the slot at up to twice its pixel density, with `width` and `height` set.
- File names in words. Sources and licenses listed in the report.

## Common problems

| Symptom | Fix |
|---|---|
| Emoji as icons | One icon family, or no icon |
| Three icon styles on one screen | Keep the most used family, redraw or drop the rest |
| Stock handshake, robot or glowing brain | The product, the result, the people, or nothing |
| 3D blobs and gradient shapes | Remove, or replace with one real image |
| Subject cut off on phones | Set `object-position`, add a phone crop |
| Stretched image | `aspect-ratio` with `object-fit: cover` |
| Every feature has an icon in a tinted square | Plain list, or icons only where they help scanning |

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Every image and icon inventoried, with source and purpose
- [ ] Decoration that fits any product removed
- [ ] Each slot shows the product, the result, the people, a faithful drawing, or nothing
- [ ] One icon family, sized and colored with the text, labeled
- [ ] One photo direction, crops set per width, fixed aspect ratios
- [ ] Nothing generated without a yes, generated images disclosed, no invented people
- [ ] Logos as supplied and permitted, avatars with a fallback
- [ ] Alt text, formats, sizes and licenses done, missing assets listed
