# DPP Hub

A Digital Product Passport demo. A company records a product batch, attaches certificates, approves them and publishes a public passport that opens from a QR code.

**Status: in progress.** This is a learning and portfolio project, not a compliance product.

## The problem
Proof about a product's materials often sits in scattered emails and PDFs. DPP Hub explores how to keep it with the batch it belongs to and share a summary through a QR code.

## What works today
- Sign up (API) and log in, with salted `scrypt` password hashes and signed tokens
- Batches kept separate per company
- PDF certificate upload, viewing and approval
- Publishing is refused until every certificate is approved (at least one is required)
- Public passport page and QR code for published batches, with a SHA-256 fingerprint of the batch details

## Tech stack
React, TypeScript, Vite, Node.js, Express, PostgreSQL (Neon), Zod, Vitest

## Screenshots
<img width="1892" height="901" alt="batches png" src="https://github.com/user-attachments/assets/46b9f161-b4d5-4087-bbd4-d5b1833a7499" />
<img width="1907" height="901" alt="passport png" src="https://github.com/user-attachments/assets/e0f7378d-af16-49a7-99ba-123a8bace1af" />


## Run it locally
You need Node.js and a PostgreSQL database.

1. Run `db/schema.sql` once on an empty database.
2. Copy `api/.env.example` to `api/.env` and set `DATABASE_URL` and `JWT_SECRET` (a long random string).
3. Start the API:

       cd api
       npm install
       npm run dev

4. In a second terminal, start the web app:

       cd web
       npm install
       npm run dev

5. Create an account (PowerShell), then log in at http://localhost:5173

       Invoke-RestMethod -Method Post -Uri http://localhost:3000/auth/signup -ContentType "application/json" -Body '{"company":"Demo Co","email":"you@example.com","password":"choose-a-password"}'

## Tests
    cd api
    npm test

Three API tests currently cover the login requirement, input validation and company filtering. They use a fake database.

## Known limitations
- The same user can upload and approve a certificate
- Approval is manual; the app does not check that a certificate is genuine
- The passport page does not yet recalculate the fingerprint to detect changes
- The fingerprint does not cover certificate contents
- Uploaded files are stored on the server's local disk
- Not deployed yet, so QR codes work only on the computer running the app
- Some dependencies need upgrading (`npm audit`)

## Planned
- Supplier accounts and roles
- Deployment and CI with GitHub Actions
- Integration and end-to-end tests
- MongoDB, Python certificate extraction with RAG, and a Java publishing service
