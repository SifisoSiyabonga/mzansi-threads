# Order emails

After an order, the customer gets an email with what they bought. It is sent by a small script in
[Google Apps Script](https://script.google.com), which is free and sends from your own Gmail (about 100 emails a day).

## Set it up once

1. Sign in to the Gmail account that should send the emails. Customers will see this address.
2. Open [script.google.com](https://script.google.com) and press **New project**.
3. Delete what is there, paste everything from `order-email.gs`, and press **Save**.
4. Choose **sendTest** at the top and press **Run**. Allow what Google asks. You get a test email.
5. Press **Deploy → New deployment → Web app**. Execute as **Me**, and access for **Anyone**.
6. Copy the **Web app URL** into `LIVE_URL` in `src/app/core/email.config.ts`, then build and deploy the shop.

When you change the script later, use **Deploy → Manage deployments → Edit → New version**, so the address stays the same.

## Test it on your own computer

With `firebase emulators:start` running:

```bash
node scripts/test-email.cjs     # checks who can get an email, and what is in it
node scripts/local-email.cjs    # shows the email when you place an order on localhost
```

No real email is sent.
