# Game Lab landing page

An order goes: website form -> Vercel -> your Google Sheet (a new row). No notifications are sent.

## 1. Google Sheet
1. Create a sheet at https://sheets.new, then **Extensions > Apps Script**.
2. Replace the code with everything in `apps-script/Code.gs` and click Save.
3. **Project Settings** (gear) > **Script properties** > add `ORDER_SECRET` with a long password you invent.
4. In the editor choose `setup`, click **Run**, and allow access.
5. **Deploy > New deployment > Web app**. Execute as **Me**, access **Anyone**. Copy the URL ending in `/exec`.

## 2. GitHub
1. Unzip the project.
2. New repository > "uploading an existing file".
3. Open the unzipped folder, select everything **inside** it, and drag it in.
   `api` and `public` must be visible at the top of the repository.

## 3. Vercel
1. **Add New > Project**, import the repository.
2. Before clicking Deploy, open **Environment Variables** and add:
   - `SHEETS_WEBAPP_URL` = the `/exec` URL
   - `ORDER_SECRET` = the same password as in the sheet
3. Click **Deploy**.

## 4. Test
Open the site, place an order, and check the new row in the sheet.
If it fails: check both values, then redeploy.

Note: Vercel's free Hobby plan is for non-commercial use only. A real shop needs a paid plan.

Products and prices are in `public/catalog.js`.
