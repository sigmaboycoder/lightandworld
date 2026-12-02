# Light & World Church — Interactive Website

**Subject:** Web Development — Final Project
**Selected theme:** Custom theme (church / non-profit organization website). *Per the guidelines, an alternative theme needs instructor approval — please confirm before submission.* Features borrowed from the suggested list: services listing with RSVP/reservation simulation, search/filtering, cost calculation, and user accounts.

## Description
A responsive, multi-page website for a church in Cebu City. Visitors can browse services, read Bible verses, build a study plan, RSVP to gatherings, and send prayer requests. Members can log in and manage their RSVPs. An **admin interface** lets the church manage users, services, RSVPs, prayer requests, and announcements.

## How to run
1. Unzip the folder.
2. Open `index.html` in any modern browser (double-click it). No server, database, or installation is needed.
3. Optional deployment: drag the folder into Netlify Drop or import it to Vercel (static site).

### Demo accounts (stored in JavaScript, for demonstration only)
| Role   | Email / username                      | Password     |
|--------|---------------------------------------|--------------|
| Admin  | `admin@lightworld.org` or `admin`     | `Admin@123`  |
| Member | `member@lightworld.org` or `maria`    | `Member@123` |

New accounts created through **Sign Up** are saved in the browser's `localStorage` only. Use **Admin → Dashboard → Reset demo data** to restore defaults.

## Pages
| Page | File |
|------|------|
| Home | `index.html` |
| About | `about.html` |
| Services (products/services) | `services.html` |
| Details/Information | `details.html?id=…` |
| Gospel & Bible (extra) | `bible.html` |
| Contact / Prayer request | `contact.html` |
| Login / Sign Up / Forgot Password | `login.html`, `signup.html`, `forgot.html` |
| My Account | `account.html` |
| Admin interface | `admin.html` |

## Project structure
```
index.html … admin.html   pages
css/style.css             external stylesheet (responsive, animations)
js/data.js                localStorage data layer + sample data
js/app.js                 shared UI + page logic
js/auth.js                login, sign up, forgot password
js/admin.js               admin dashboard
images/                   SVG images and logo
```

## JavaScript functionalities (guideline requires 4+)
Login credential validation · Sign Up validation with password match and strength meter · Show/Hide password · Forgot Password validation and simulated recovery · `confirm()` dialogs · Welcome message + live date/time · Search, filter and sort · Attendance cost and giving calculators · Study plan with progress · RSVP simulation · Text-to-speech and copy verse · Admin CRUD for services, users, announcements, prayer requests · CSV export.

## HTML5 / animation features
`<canvas>` animated light rays and particles (hero), animated canvas bar chart (admin), scroll-reveal with IntersectionObserver, count-up numbers, typed headline, 3D card tilt, button ripple, page fade-in, floating card. Animations are disabled for users with `prefers-reduced-motion`.

## Notes and limitations
- No database or backend (per the guidelines). Data lives in the browser's `localStorage`, so each browser has its own data.
- **Credentials in JavaScript are visible to users. This is for educational demonstration only and must not be used for real authentication.** The admin check is client-side and is not real security.
- Forgot Password only simulates recovery; no email is sent. No payments are processed.
- Bible text is the King James Version (public domain). Service times and contact details are sample data.
- Screenshots are in the `screenshots/` folder, if included.
