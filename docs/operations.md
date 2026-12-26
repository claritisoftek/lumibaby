# LumiBaby

The storefront is at / and the store manager is at /admin. The hosted store uses Sites sign-in, Cloudflare Workers, D1 storage for the catalog, orders and newsletter signups, and R2 storage for uploaded product photos. The server checks the trusted email header against the ADMIN_EMAIL secret before allowing administrative actions. Keep the Worker behind the trusted Sites gateway.

## Shop setup

In Shop settings, replace the example email. Confirm the delivery threshold, fee, currency, care instructions, size guide and policies before launch. The 35 sample products are priced in PKR. Shipping is PKR 1,400 below PKR 14,000 and free at or above PKR 14,000. Changing the currency manually does not convert the amounts. Review the sample prices, product images, descriptions and available sizes before taking orders. Orders are paid on delivery. No card payments, courier integrations or automatic emails are configured.

In Products, open a product to change its image, availability, price, collections or sizes. The first five featured favorites appear on the homepage. Use the same category label as in Categories. Use Newborn as a size or collection for newborn styles. Match the other collection names to the collection menu. Add a previous price above the selling price for sale items.

Edit the hero and two offers under Banners & offers. The main banner uses a wide landscape image with the subject on the right. Separate the headline lines in the Title field. Review the sample content and replace the labeled review examples with authentic customer feedback. Save changes to publish the edits.

Orders appear in the manager. Customers look up delivery progress using the order number and the email address they used for checkout. Newsletter signups appear under Subscribers.

## Local development

Use Node 24 or newer. Run npm ci and npm run dev. Open http://127.0.0.1:5173. Local development simulates an owner on loopback. Set LOCAL_ADMIN_PASSWORD for HTTP basic authentication with username admin. Keep the dev server local. Development data lives in .local.

Run npm run build, then npm test to verify the packaged Worker, storefront interactions and store manager against in-memory test data. Deploy dist/server/index.js with .openai/hosting.json and drizzle/0000_shop.sql. The required bindings are DB, BUCKET and ADMIN_EMAIL.

## 3D scenes and store controls

Open **3D & motion** in the manager to choose Bunny or Teddy, change the bow, star and packaging colors, set speed and size, and manage automatic movement. Select **Preview** before saving to try the scene at desktop and phone widths. Preview uses unsaved values inside the editor. It blocks order submission and newsletter signups. Use the **View in 3D** button or /#3d to open the viewer. Drag the animal or use the rotation and zoom buttons. On devices without WebGL, the page projects the same moving models onto a 2D canvas. Customers can pause the scene and the default respects their reduced-motion setting.

The Products panel supports an optional Bunny, Teddy or Gift box illustration per item. Pick Photo only for other products. These are illustrative models. Upload the actual product photo separately.

The manager includes controls for logo, colors, typography, navigation, section order and visibility, collections, banners, buttons, service links, store policies, newsletter copy, prices, currency, delivery fees, availability and order status. Set prices to at most two decimal places. Changing currency changes labels without converting the price numbers. Order history retains the original currency. 
