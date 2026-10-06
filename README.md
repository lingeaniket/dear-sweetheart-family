# Dear Sweetheart Family Tree (4-5 Families)

A next-generation, luxury multi-generational family tree visualization and heritage management application built with **Next.js**, **React 19**, **TypeScript**, and **SheetJS (XLSX)**.

---

## 🌟 Key Features

### 1. Dedicated Public View Page (`/`)
- **Family Selector**: Switch effortlessly between 5 pre-loaded, richly detailed historical families:
  1. *The Kapoor & Sharma Heritage* (4 generations, Delhi & London)
  2. *The Montgomery Dynastic Heritage* (4 generations, Boston & Edinburgh)
  3. *The Sterling & Vance Family* (3 generations, San Francisco)
  4. *The Al-Mansoor Lineage* (4 generations, Dubai & Paris)
  5. *The Chen & Lin Union* (3 generations, Singapore & Vancouver)
- **Visual Color Grading**:
  - ♂ **Men**: Sapphire Blue / Azure gradient (`#38bdf8`), cyan border, and distinct badge.
  - ♀ **Women**: Ruby Rose / Coral gradient (`#fb7185`), pink border, and distinct badge.
- **Generation-by-Generation Hierarchy**: Clear tier banners (Generation I, II, III, IV), married couples displayed side-by-side with heart connectors (`⚭`), and parent-child vertical links.
- **Interactive Controls**: Zoom in, Zoom out, Reset zoom, gender filters (Men only, Women only, All), and instant live search by name, maiden name, or profession.
- **1-Click Export to Excel**: Download the complete active family tree as an `.xlsx` file anytime.

### 2. Responsive Member Details
- **Laptop & Desktop Screens (≥ 900px)**:
  - Sleek, fixed glassmorphism **Sidebar** on the right.
  - Full details: avatar with gender ring, maiden name, living/deceased badge, birth date, birthplace, profession, biography, and immediate kinship links (spouse, father, mother, children, siblings) that allow navigating the tree instantly.
- **Mobile Phones (< 900px)**:
  - Touch-friendly, animated **Bottom-Sheet Modal Popup** with full details and direct action buttons.

### 3. Dedicated Admin Authentication (`/login`)
- Dedicated login page to authenticate administrators.
- **Secure Database Authentication**: Authenticated directly against MongoDB `users` collection using salted `bcrypt` password hashes (Username: `aniket.linge`).
- Session cookie stored securely with JWT token verification.

### 4. Excel (XLSX) Upload Page (`/upload`)
- Drag-and-drop or select any `.xlsx`, `.xls`, or `.csv` spreadsheet.
- **Real-time Spreadsheet Parser & Preview**: Inspect parsed rows, genders, generation tiers, and kinship relationships before confirming.
- **Sample Excel Template Download**: 1-click download of a pre-formatted template with all supported columns.
- Multiple import modes:
  - Create as a brand new Family Tree
  - Replace an existing Family Tree
  - Append to an existing Family Tree

### 5. Dedicated Member Management Dashboard (`/manage`)
- Roster table with live filters by generation, gender, and search.
- Add new members with modal form.
- Edit existing member details (name, gender, generation, dates, kinship, profession, bio).
- Delete members with relationship cleanup.

---

## 🚀 Running the Project

```bash
# Navigate to the project
cd dear-sweetheart-family

# Install dependencies (already installed)
npm install

# Start development server
npm run dev
```

Server starts on `http://localhost:3005` (or `3000`).

---

## 🛠 Tech Stack
- **Framework**: Next.js 16 (App Router)
- **Library**: React 19 & React DOM 19
- **Database**: MongoDB with Mongoose (dedicated database: `dear-sweetheart-family`)
- **Icons**: `react-icons`
- **Spreadsheets**: `xlsx` (SheetJS)
- **Auth**: `jsonwebtoken` & `bcryptjs`
- **Styling**: Vanilla CSS Design System with dark glassmorphism & responsive breakpoints

---

## 🗄 Database Configuration

Connecting to the dedicated MongoDB database using `.env.local`:

```env
MONGODB_URI="mongodb://lingeaniket10_db_user:laWQEgLcFadJkQLe@ac-zrg046h-shard-00-00.nenoktu.mongodb.net:27017,ac-zrg046h-shard-00-01.nenoktu.mongodb.net:27017,ac-zrg046h-shard-00-02.nenoktu.mongodb.net:27017/dear-sweetheart-family?ssl=true&replicaSet=atlas-mabf6y-shard-0&authSource=admin"
```

- **Cluster**: Same Atlas replica set as `finance-master`
- **Dedicated Database**: `dear-sweetheart-family`
- **Mongoose Models**: `Family` (with embedded `FamilyMember` records) and `User`
- **Auto-Seeding**: Automatically seeds all 5 multi-generational family trees on first connection

