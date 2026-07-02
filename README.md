# MIAM Main Website

This repository contains:

- A Node.js + Express + MongoDB backend API (CMS-style data source)
- A multi-page frontend built with HTML/CSS/JS components

The frontend is component-based and mostly static in structure, but key sections are now data-hydrated from backend APIs.

## Project Structure

```text
Miam-mainwebsite/
	backend/
		src/
			app.js
			server.js
			config/
			controllers/
			middleware/
			models/
			routes/
			validators/
			utils/
		uploads/
		logs/
		package.json
	Frontend/
		assets/
		component/
		js/
			componentLoader.js
			siteConfig.js
			homepageHydrator.js
			aboutHydrator.js
			programHydrator.js
		layout/
			header/
			footer/
		pages/
			index/
			aboutUs/
			program/
```

## Backend Overview

Backend location: backend

### What backend does

- Exposes REST APIs for content, programs, partners, testimonials, settings, contact, uploads, auth, etc.
- Connects to MongoDB through Mongoose
- Provides JWT-based authentication and role-based protection for write APIs
- Validates request payloads using express-validator

### Important backend endpoints

- Health
	- GET /health
- Page content
	- GET /api/homepage
	- PUT /api/homepage
	- GET /api/about
	- PUT /api/about
- Program content
	- GET /api/programs
	- GET /api/programs/:id
	- POST /api/programs
	- PUT /api/programs/:id
	- DELETE /api/programs/:id
- Supporting content
	- /api/partners
	- /api/testimonials
	- /api/gallery
	- /api/team
	- /api/events
	- /api/settings
	- /api/contact
	- /api/upload

### Backend run steps

1. Open terminal in backend folder
2. Install packages
	 - npm install
3. Configure environment
	 - Create .env and set at least MONGO_URI, JWT_SECRET, PORT
4. Start server
	 - npm run dev
	 - or npm start

Default API port is 5000 (unless overridden by PORT).

## Frontend Overview

Frontend location: Frontend

### How frontend is built

- Multi-page HTML site (not React/Vue)
- Reusable sections are kept as HTML fragments in Frontend/component
- Frontend/js/componentLoader.js injects header/footer/page components into placeholders

### Current main pages

- Frontend/pages/index/index.html
- Frontend/pages/aboutUs/aboutUs.html
- Frontend/pages/program/environment/environment.html
- Frontend/pages/program/womenEmpowermentLivelihood/womenEmpowermentLivelihood.html
- Frontend/pages/program/educationYouth/educationYouth.html
- Frontend/pages/program/wagheraAcademy/wagheraAcademy.html

## Static vs Dynamic Behavior

### Static parts

- Page layout shells and most visual sections are HTML/CSS component fragments
- Typography, visual styles, spacing, and component arrangement are static by default

### Dynamic parts

Dynamic hydration scripts load backend data and overwrite selected sections after components render:

- Frontend/js/homepageHydrator.js
	- pulls homepage/programs/partners/testimonials data
	- updates home page sections
- Frontend/js/aboutHydrator.js
	- pulls about page content
	- updates hero/story/purpose/leadership content blocks
- Frontend/js/programHydrator.js
	- pulls programs list
	- maps data to program page hero/summary sections

Shared config:

- Frontend/js/siteConfig.js decides API base URL
- On local Live Server ports (5500-5505), API base is mapped to http://127.0.0.1:5000

## How data flows end-to-end

1. Admin updates content in admin/CMS side (stored in MongoDB via backend APIs)
2. Frontend page opens and component fragments load first
3. Hydrator scripts call backend APIs
4. Returned JSON is used to replace selected text/media/links in rendered components

This gives a hybrid model:

- Static UI structure
- Dynamic content data

## Local Development Notes

If frontend is opened through Live Server and backend is not running:

- page will still render structure
- API calls for dynamic data will fail in console (connection refused)
- dynamic values will not update

So run both sides for full behavior:

- Backend on 127.0.0.1:5000
- Frontend on Live Server (for example 127.0.0.1:5500)

## Known Constraints

- Because site is component-fragment based, path handling must be consistent (especially absolute vs relative URLs)
- Asset paths with mixed slash formats can cause 404 if served from unexpected root
- Some sections are still static and not yet CMS-driven field-by-field

## Recommended Next Improvements

1. Move all asset paths to one normalized URL strategy
2. Add one frontend environment/config source for root path and API base
3. Add lightweight frontend error banner for failed API hydration
4. Add seed content scripts for homepage/about/program data in MongoDB

