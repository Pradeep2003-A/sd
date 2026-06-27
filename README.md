# StockFlow Storefront

This version now has:

- A separate customer storefront at [index.html](D:/code/inventory-ecommerce/index.html)
- A separate admin page at [admin.html](D:/code/inventory-ecommerce/admin.html)
- Double-click admin access from the small top-left button on the storefront
- Password gate before opening admin tools
- Non-editable public product cards
- A `View Product` button with a full detailed view
- INR pricing instead of dollars
- Separate features text for each product
- Category filtering on the storefront
- Category creation in admin
- Separate admin sections for `Products` and `Orders`
- Product update search, order ID search, order clear, and PDF statement download
- Dark and light theme toggle saved in local storage
- Online saving support through Supabase

## Admin access

Default password in [config.js](D:/code/inventory-ecommerce/config.js):

- `DemoAdmin#2026`

Double-click the small `Admin` button in the top-left corner of the storefront, enter the password, and it opens the separate admin page.

## Online saving

The code is prepared for shared Supabase saving, but it still needs your real Supabase project URL and anon key in [config.js](D:/code/inventory-ecommerce/config.js).

1. Create a Supabase project.
2. Run or rerun [supabase-schema.sql](D:/code/inventory-ecommerce/supabase-schema.sql) in the SQL editor.
3. Edit [config.js](D:/code/inventory-ecommerce/config.js):

```js
window.STOCKFLOW_CONFIG = {
  backend: "supabase",
  supabaseUrl: "YOUR_SUPABASE_URL",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_KEY",
  adminPassword: "YOUR_ADMIN_PASSWORD",
};
```

4. Serve the folder with a static server and open [index.html](D:/code/inventory-ecommerce/index.html).

This schema now stores full order item details in `order_items_json`, so rerunning it matters for the latest admin order export and shared online order history.

## Main files

- [index.html](D:/code/inventory-ecommerce/index.html): storefront
- [admin.html](D:/code/inventory-ecommerce/admin.html): separate admin panel
- [data-store.js](D:/code/inventory-ecommerce/data-store.js): shared local and online data layer
- [storefront.js](D:/code/inventory-ecommerce/storefront.js): public storefront behavior
- [admin.js](D:/code/inventory-ecommerce/admin.js): admin page behavior
- [styles.css](D:/code/inventory-ecommerce/styles.css): shared styling
