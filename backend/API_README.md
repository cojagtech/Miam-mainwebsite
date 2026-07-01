# MIAM Express API

MongoDB/Mongoose backend scaffold for the MIAM static site. No SQL is used.

## Setup

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

Set `MONGO_URI` in `.env` before starting the server.

## Core Routes

- `GET /health` - health check.
- `GET /api` - API metadata.

## Authentication

- `POST /api/auth/register` - creates the first admin user when no users exist. After that, only an authenticated admin can create users.
- `POST /api/auth/login` - returns a JWT.
- `GET /api/auth/me` - returns the current authenticated user.

Use JWTs with:

```http
Authorization: Bearer <token>
```

## Content APIs

- `GET /api/homepage`
- `PUT /api/homepage`
- `GET /api/about`
- `PUT /api/about`

Write operations require `admin` or `editor`.

## Programs APIs

- `GET /api/programs`
- `GET /api/programs/:id`
- `POST /api/programs`
- `PUT /api/programs/:id`
- `DELETE /api/programs/:id`

## Gallery, Team, Events APIs

- `GET /api/gallery`
- `POST /api/gallery`
- `PUT /api/gallery/:id`
- `DELETE /api/gallery/:id`
- `GET /api/team`
- `POST /api/team`
- `PUT /api/team/:id`
- `DELETE /api/team/:id`
- `GET /api/events`
- `POST /api/events`
- `PUT /api/events/:id`
- `DELETE /api/events/:id`

## Testimonials and Partners APIs

- `GET /api/testimonials`
- `POST /api/testimonials`
- `PUT /api/testimonials/:id`
- `DELETE /api/testimonials/:id`
- `GET /api/partners`
- `POST /api/partners`
- `PUT /api/partners/:id`
- `DELETE /api/partners/:id`

## Settings and Contact APIs

- `GET /api/settings/public`
- `GET /api/settings`
- `PUT /api/settings/:key`
- `DELETE /api/settings/:key`
- `POST /api/contact`
- `GET /api/contact`
- `GET /api/contact/:id`
- `PATCH /api/contact/:id`
- `DELETE /api/contact/:id`

## Uploads

- `POST /api/upload`
- Form field: `file`
- Supported types: JPEG, PNG, WebP, GIF, PDF, MP4.
- Uploaded files are served from `/uploads/<filename>`.

## Project Structure

```text
src/
  app.js
  server.js
  config/
  controllers/
  middleware/
  models/
  routes/
  utils/
  validators/
uploads/
logs/
```

## Included Backend Features

- Express app and route structure.
- MongoDB connection through Mongoose.
- JWT authentication with role checks.
- Homepage, About, Programs, Gallery, Team, Events, Settings, Contact APIs.
- Testimonials and Partners APIs.
- Request validation with `express-validator`.
- Centralized error handling.
- Request/application logging with `morgan` and `winston`.
- File upload support with `multer`.
