# Church Management System

Full-stack church management platform — Next.js (frontend) + Node.js/Express (backend) + PostgreSQL (database via Prisma ORM).

---

## Project Structure

```
church-management/
├── frontend/          # Next.js 14 app (JavaScript, no TypeScript)
└── backend/           # Node.js + Express REST API
    └── prisma/        # Prisma schema + seed
```

---

## Quick Start

### 1. Database — PostgreSQL

Create a PostgreSQL database:

```sql
CREATE DATABASE church_management;
```

### 2. Backend Setup

```bash
cd backend
npm install

# Edit .env and set your DATABASE_URL:
# DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/church_management"

# Run Prisma migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# Seed initial data (admin user + sample families/members)
npm run db:seed

# Start backend server
npm run dev
# Running on http://localhost:5000
```

Default admin credentials after seed:
- Email: `admin@church.com`
- Password: `admin123`

### 3. Frontend Setup

```bash
cd frontend
npm install

# .env.local is already configured for localhost:5000
# Edit if your backend runs on a different port

npm run dev
# Running on http://localhost:3000
```

---

## Features

### Members & Families
- Family ID number, head name
- Member type: Regular / Special / Guest
- Full personal details: name, relationship, gender, status (Married/Children/Youth/Baby)
- Important dates: DOB, wedding date, baptism date (auto-calculates age & years)
- Full address: door no, building, street, area, area code, taluk, pincode
- Education: detail, std/degree, pass year
- Occupation: Business / Work / Student — with profession, job title, company, office address, work status
- WhatsApp & contact number

### Services (17 service types)
| Service | Fields |
|---|---|
| Mount Service | Date, 1st/2nd service, song, worship, prayer, bible reading & portion, offering song, communion, message, closing prayer |
| Kids Service | Date, prayer, song, memory verse, story, total, snacks |
| Youth Boys / Girls | Date, prayer, song, sharing, total |
| Village Sunday School | Date, village, led by, total, snacks |
| Village Prayer Cell | Date, village, song & worship, prayer, bible portion, message, total |
| Village Service | Date, village, song & worship, prayer, bible reading & portion, offering, message, total |
| Promise Service | Date, song, worship, prayer, message, promise word, offering |
| Baby Dedication | Date, member status, baby name, father, mother, DOB, address, given by, church place |
| Baptism | Date, member status, name, father, DOB, address, given by, church place, witness |
| Marriage | Full groom & bride details + witnesses + all 10 document types |
| Special Meeting | Date, song, worship, prayer, offering song, message verse, message |
| Vision Fasting Prayer | Date, song, worship, prayer, prayer lead by, message, total |
| Revival Prayer Meeting | Date, song, worship, prayer, prayer lead by, message |
| 40 Days Fasting Prayer | Date, song, worship, prayer, prayer lead by, message |
| Funeral | Date, member status, name, address, date of death, song, worship, message, church place |
| Event Preparation | Date, event name, assignee, action, status |

### Attendance
- Mark attendance for any service type
- Date + service type selector
- One-click mark all present / clear all
- Present/absent per member

### Classes
- Class group overview
- Year-end grade promotion

---

## API Endpoints

```
POST   /api/auth/login
POST   /api/auth/register

GET    /api/families
POST   /api/families
PUT    /api/families/:id
DELETE /api/families/:id

GET    /api/members
POST   /api/members
PUT    /api/members/:id
DELETE /api/members/:id
GET    /api/members/:id/attendance

POST   /api/attendance/bulk
GET    /api/attendance

GET/POST/PUT/DELETE  /api/services/sunday-mount
GET/POST/PUT/DELETE  /api/services/kids
GET/POST/PUT/DELETE  /api/services/youth-boys
GET/POST/PUT/DELETE  /api/services/youth-girls
GET/POST/PUT/DELETE  /api/services/village-sunday-school
GET/POST/PUT/DELETE  /api/services/village-prayer-cell
GET/POST/PUT/DELETE  /api/services/village-service
GET/POST/PUT/DELETE  /api/services/promise
GET/POST/PUT/DELETE  /api/services/baby-dedication
GET/POST/PUT/DELETE  /api/services/baptism
GET/POST/PUT/DELETE  /api/services/marriage
GET/POST/PUT/DELETE  /api/services/special-meeting
GET/POST/PUT/DELETE  /api/services/vision-fasting
GET/POST/PUT/DELETE  /api/services/revival-prayer
GET/POST/PUT/DELETE  /api/services/fasting-40days
GET/POST/PUT/DELETE  /api/services/funeral
GET/POST/PUT/DELETE  /api/services/event-prep

POST   /api/upload/single
POST   /api/upload/multiple
```

---

## Tech Stack

- **Frontend**: Next.js 14, React 18, Axios, js-cookie
- **Backend**: Node.js, Express, JWT auth, Multer (file uploads)
- **Database**: PostgreSQL with Prisma ORM
- **Styling**: Custom CSS (no Tailwind dependency)
