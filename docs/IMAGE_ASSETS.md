# Category asset provenance

The ten WebP category images were generated originally for this project on 2026-11-13 using the built-in image generation tool. No third-party stock photographs were downloaded or copied for these new assets. They are illustrative, unbranded category images, not photographs of inventory or manufacturer endorsements. Existing team assets were retained without changing their provenance.

Files: `frontend/public/categories/{slug}.webp`. Each is 720 × 720 pixels, WebP quality 85. All ten together are approximately 200 KiB. CSS uses responsive aspect ratios and `object-fit: contain` to avoid stretching/cutting off the appliance. The original `image.png` from the uploaded project is retained but is no longer used by Categories.

Fallbacks: the generated refrigerator image is the local illustrative fallback. `frontend/public/appliance-fallback.svg` is an original code-authored emergency illustration if the primary fallback also cannot be loaded.

## Prompt set

Common prompt: “Use case: product-mockup. Asset type: original ecommerce category photograph for Appliances Everywhere. Whole appliance fully visible, front three-quarter view unless otherwise stated, centered occupying 65% of square frame with generous margins. Seamless very pale blue-gray studio backdrop and floor, soft realistic shadow, clean diffused catalog lighting, photorealistic materials. Premium unbranded design, no text, no logo, no watermark, no other objects. Square image.”

| Slug | Subject |
|---|---|
| refrigerators | Premium stainless steel French-door refrigerator |
| freezers | White chest freezer, lid slightly open showing insulated interior |
| washing-machines | White front-loading washing machine, round glass door, detergent drawer |
| dryers | White tumble dryer, circular glass door, dry folded towels and lower grille |
| dishwashers | Stainless steel dishwasher, half-open door, racks and white plates |
| ovens | Stainless steel built-in oven, black glass door, horizontal handle, two upper knobs |
| microwaves | Stainless steel countertop microwave, black door and right-hand controls |
| air-conditioners | White wall-mounted split air-conditioner unit, open lower vanes |
| cooktops | Black glass induction cooktop, four cooking zones, high three-quarter view |
| small-kitchen-appliances | Coordinated stainless steel kettle, toaster and blender |

Images were generated individually, then optimized to WebP using Sharp. No compositing or brand imagery was added. The new category assets were visually inspected together to verify correct category assignment.
