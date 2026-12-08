# 🕉️ Yajnavalkya Yoga Kendra (YYK) — Project Handoff

This document provides a complete handoff summary so that work can be resumed seamlessly at any time.

---

## 📌 Project Overview
A warm, spiritual, and minimalistic website created for **Yajnavalkya Yoga Kendra (YYK)** — an authentic yoga and holistic wellness sanctuary located in Soundarya Layout, Bengaluru. The design reflects the center's divine temple aesthetics, exposed brick walls, hand-painted murals, and sacred Vedic traditions.

---

## 📍 Key Business Information

- **Name:** Yajnavalkya Yoga Kendra (YYK)
- **Address:** `#667, Soundarya Layout, Bengaluru, Karnataka 560073`
- **Google Maps Link:** [https://maps.app.goo.gl/UKbYnTvpNWvxrzvC7](https://maps.app.goo.gl/UKbYnTvpNWvxrzvC7)
- **Phone / WhatsApp:** `+91 92413 81238`
- **Email (Default):** `inquiries@yyk.co.in` / `sumathikrishnamurti@gmail.com`
- **Website:** [https://yyk.co.in](https://yyk.co.in)

---

## ⏰ Daily Class Schedule

Classes operate **Monday to Friday** (Saturday & Sunday are observed as rest days):
1. **Morning Batch:** `5:30 AM – 6:30 AM` (At Kendra + Separate Live Online Class)
2. **Mid-Morning Batch:** `10:30 AM – 11:30 AM` (At Kendra)
3. **Evening Batch:** `5:30 PM – 6:30 PM` (At Kendra + Separate Live Online Class)

> **Note on Practice:** These are traditional yoga sessions where **the daily class agenda is set dynamically by the instructor** based on student readiness, energy levels, and seasonal cycles.

---

## 🧘 Core Disciplines & Offerings

1. **General Yoga** — Combines Ashtanga Yoga and Dhyana (Meditation) for daily posture, breath, strength, and stillness.
2. **Therapeutic Practices** — Special yogic techniques tailored for particular ailments, alignment, and physical recovery.
3. **Pregnancy Yoga (Prenatal)** — Safe trimester movement, pelvic floor toning, and mindful breath for expectant mothers.
4. **Counselling** — Lay counselling, lifestyle management, daily routine advice, and emotional steadiness support.

---

## 📂 File Structure & Inventory

```text
D:\YYK Website\
├── HANDOFF.md              # This handoff documentation
├── index.html              # Unified 5-step guided walkthrough (Welcome, Kendra, Sumathi S, Classes, Visit)
├── about.html              # Know Your Center (Sage Yajnavalkya origin, interactive mural tour, 8 Limbs)
├── instructor.html         # Know Your Instructor (Sumathi S portraits, YIC, IYA, Counselling Diploma & S-VYASA certs)
├── classes.html            # Classes & Schedule (3 Mon–Fri batches, At Kendra & separate online, 3 offerings)
├── contact.html            # Contact & Visit (Interactive Google Map, inquiry form, WhatsApp)
├── YYK_logo.png            # Center logo
├── css/
│   └── style.css           # Complete design system (Earth/Terracotta palette, typography, responsive)
├── js/
│   └── main.js             # Interactions (Scroll reveals, lightbox, mobile menu, contact validation)
├── images/
│   ├── yoga-center-1.jpg   # Main practice hall with Om motif & natural mats (1600x1200)
│   ├── yoga-center-2.jpg   # Samudra Manthan Pattachitra art (1600x1200)
│   ├── yoga-center-3.jpg   # Ashtanga Tree of Life mural (1600x1200)
│   ├── yoga-center-4.jpg   # Lord Shiva and seven chakras mural (1600x2133)
│   ├── yoga-center-5.jpg   # Cosmic planetary mandala wall (1600x1200)
│   ├── yoga-center-6.jpg   # Surya Namaskar silhouettes on brick wall (1600x1200)
│   └── yoga-center-7.jpg   # Window daylight & planetary motifs (1600x1200)
└── IMG*.heic               # 7 Original raw camera photo files
```

---

## 🎨 Design System & Aesthetics

- **Terracotta:** `#B85D36` (Inspired by the center's brickwork)
- **Muted Gold:** `#BD9957` / `#CFA245` (Echoes the Om glow and temple art)
- **Warm White / Cream:** `#FFFDF9` / `#FBF6EE` (Clean, uncluttered, breathable space)
- **Charcoal / Midnight:** `#231B15` / `#17120E` (Earthy deep contrast)
- **Heading Font:** *Cormorant Garamond* (Google Fonts)
- **Body Font:** *Nunito Sans* (Google Fonts)
- **Layout Principle:** Minimalist editorial design — **no boxy card clutter**, spacious typography, subtle dividers, and generous negative space.
- **Hero Clearance:** Top padding `calc(var(--nav-height) + 3.5rem)` ensures the navbar never covers the logo.

---

## 🚀 How to Run the Website Locally

Open PowerShell or Terminal and execute:

```powershell
cd "D:\YYK Website"
python -m http.server 8080
```

Then open your browser at:
👉 **[http://localhost:8080](http://localhost:8080)**

---

## 📝 Next Steps & Customization Checklist

When resuming development, here are the remaining optional tasks:

- [x] **Instructor Photo & Bio:** Added edited portraits of **Sumathi S** (`images/instructor-sumathi.jpg`, `images/instructor-sumathi-brick.jpg`) and extracted YIC (S-VYASA), IYA, Samadhan Counselling Diploma, and specialized certifications.
- [ ] **Real Testimonials:** Replace draft student reviews on [index.html](file:///D:/YYK%20Website/index.html) with authentic feedback from regular practitioners.
- [ ] **Social Media Links:** Connect real Instagram / Facebook / YouTube handles in the footers.
- [x] **Contact Form Delivery:** Configured `#contactForm` with a **Cloudflare Pages Function** ([functions/api/inquiry.js](file:///D:/YYK%20Website/functions/api/inquiry.js)) using the **Resend** API (`POST /api/inquiry`, honeypot spam protection, and background AJAX submission) in [index.html](file:///D:/YYK%20Website/index.html), [contact.html](file:///D:/YYK%20Website/contact.html), and [js/main.js](file:///D:/YYK%20Website/js/main.js). Add `RESEND_API_KEY` as a secret in Cloudflare Pages Environment Variables to receive every inquiry at `sumathikrishnamurti@gmail.com`.
- [ ] **"Join Class" Registration Flow:** When ready to automate, add a dedicated registration/payment gateway (Razorpay / UPI / Instamojo) on [classes.html](file:///D:/YYK%20Website/classes.html).
- [x] **Domain & Deployment:** Configured for **Cloudflare Pages** with `yyk.co.in` canonical/Open Graph metadata, [robots.txt](file:///D:/YYK%20Website/robots.txt), [sitemap.xml](file:///D:/YYK%20Website/sitemap.xml), and [_headers](file:///D:/YYK%20Website/_headers).
