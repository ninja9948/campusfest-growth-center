# CampusFest Growth Center

Build a premium, modern SaaS web application called **RISA Growth Center**.

### Project context
This is an attendee-growth management platform for CampusFest 2025 in Bengaluru, India. The objective is to help the event team monitor registrations, actual attendance, acquisition campaigns, budgets and growth performance.

Build a polished, professional application suitable for demonstrating to a startup's product and growth team.

### 1. Visual design
- Modern SaaS dashboard with a clean, premium appearance.
- Dark navy vertical sidebar.
- White and light-grey main workspace.
- Teal and blue accent colours.
- Professional typography, consistent spacing and subtle borders.
- Responsive desktop-first layout.
- Avoid excessive gradients, animations and decorative elements.

### 2. Sidebar navigation
Create these navigation items:
- Overview
- Campaigns
- Audience
- AI Growth Analyst
- Settings

Use suitable icons. Navigation must work and display the corresponding page.

### 3. Overview dashboard

At the top, display:
- RISA Growth Center
- CampusFest 2025
- Bengaluru
- Demo data — illustrative planning assumptions

Create KPI cards with the following values:

| Metric | Value |
|---|---:|
| Unique Reach | 100,000 |
| Registrations | 8,000 |
| Actual Unique Attendees | 6,000 |
| Registration Rate | 8% |
| Show-up Rate | 75% |
| Total Budget | ₹6,00,000 |
| Cost per Registration | ₹75 |
| Cost per Attendee | ₹100 |

### 4. Visual analytics
Add:
- A funnel chart showing Reach → Registrations → Actual Attendees.
- Base target versus actual performance.
- Campaign-wise registration performance chart.
- Budget allocation and utilization chart.
- Recent campaign activity section.

### 5. Campaign preview
Display these five campaigns:
1. Campus Passport League
2. CrewPass
3. PG Community Outreach
4. Live FOMO Feed
5. CampusFest EasyRide

Planned budgets:
- Campus Passport League: ₹1,80,000
- CrewPass: ₹90,000
- PG Community Outreach: ₹80,000
- Live FOMO Feed: ₹70,000
- CampusFest EasyRide: ₹1,80,000 (conditional reserve)

### 6. Technical requirements
- Use React and TypeScript.
- Use reusable components.
- Centralize demo data so metrics are not separately hardcoded across components.
- Use a suitable chart library.
- Make sidebar navigation functional.
- Make the dashboard responsive.
- Organize the code for future Supabase integration.
- Do not pretend that an AI chatbot or backend is already connected.
- Do not invent actual event performance data.

For this first version, prioritize the visual design, working navigation and dashboard. Use clearly labelled synthetic demo data.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3f2960f0-5431-4926-b063-939480e0819b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
