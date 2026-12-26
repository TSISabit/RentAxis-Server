# RentAxis — Equipment Rental Platform (Server)

RESTful API backend for **RentAxis**, a role-based equipment rental marketplace connecting equipment owners and customers with Stripe checkout, server-side search/filtering, and analytics.

## Live URL
- Production API: `https://rentaxis-server.onrender.com`

## Key Features
- JWT Authentication & Role-Based Access Control (`verifyToken`, `verifyRenter`, `verifyOwner`, `verifyAdmin`)
- Server-side search, multi-filter, sorting, and pagination on equipment listings
- Stripe Checkout payment integration with idempotent payment verification & transaction logging
- Admin & Owner Dashboard Analytics powered by MongoDB Aggregation Pipelines
- Automated hourly cron job (`node-cron`) to complete expired rentals and restore equipment stock

## NPM Packages Used
`express`, `cors`, `dotenv`, `mongodb`, `jsonwebtoken`, `bcryptjs`, `stripe`, `node-cron`, `nodemon`

## Local Setup
1. `npm install`
2. Copy `.env.example` to `.env` and fill in your credentials.
3. Run `npm run seed` to populate default Admin, Owner, Customer, Equipment, and Reviews.
4. Run `npm run dev`