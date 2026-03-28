# Smart Expense Tracker 💰

A modern expense tracking application with AI-powered insights, built with Next.js 16, TypeScript, and Prisma.

## Features

- 📊 **Dashboard** - Visual overview of your spending
- 💸 **Expense Management** - Track and categorize expenses
- 📁 **Categories** - Custom expense categories
- 💰 **Budget Tracking** - Set and monitor monthly budgets
- ⏰ **Reminders** - Bill and expense reminders
- 📈 **Analysis** - Comprehensive spending analysis (yearly/monthly/quarterly)
- 🤖 **AI Insights** - AI-powered financial recommendations
- 🌙 **Dark Mode** - Light and dark theme support
- 🇮🇳 **Indian Rupee (₹)** currency support

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS 4
- **UI Components**: shadcn/ui, Lucide Icons, Recharts
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: PostgreSQL (Neon, Supabase, or PlanetScale)
- **Auth**: NextAuth.js v4

---

## 🚀 Deploy to Vercel

### Step 1: Create PostgreSQL Database

Choose one of these free options:

1. **Neon** (Recommended): https://neon.tech
   - Create free account
   - Create new project
   - Copy connection string

2. **Supabase**: https://supabase.com
   - Create free project
   - Go to Settings > Database
   - Copy connection string (enable connection pooling)

3. **PlanetScale**: https://planetscale.com
   - Create free database
   - Get connection string

### Step 2: Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/smart-expense-tracker)

Or manually:

1. Push code to GitHub
2. Go to [Vercel](https://vercel.com)
3. Import your GitHub repository
4. Add Environment Variables (see below)

### Step 3: Environment Variables

Add these in Vercel Dashboard > Settings > Environment Variables:

```env
DATABASE_URL=postgresql://user:password@host:5432/db?pgbouncer=true&connect_timeout=15
DIRECT_URL=postgresql://user:password@host:5432/db
NEXTAUTH_SECRET=your-super-secret-key-min-32-chars
NEXTAUTH_URL=https://your-app.vercel.app
```

> **Important**: 
> - `DATABASE_URL` should use connection pooling (pgbouncer)
> - `DIRECT_URL` is for migrations (no pgbouncer)
> - `NEXTAUTH_URL` is your Vercel app URL

### Step 4: Run Migrations

After deployment, run migrations:

```bash
# Using Vercel CLI
vercel env pull .env
npx prisma migrate deploy

# Or use Vercel Dashboard terminal
```

---

## 🏃‍♂️ Local Development

```bash
# Install dependencies
bun install

# Setup database
cp .env.example .env
# Edit .env with your database URL
bun run db:push

# Start dev server
bun run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
├── prisma/
│   └── schema.prisma      # Database schema
├── src/
│   ├── app/
│   │   ├── api/           # API routes
│   │   ├── layout.tsx     # Root layout
│   │   └── page.tsx       # Main app
│   ├── components/        # UI components
│   └── lib/               # Utilities
├── .env.example           # Environment template
└── package.json
```

---

## 🔒 Security Notes

- Never commit `.env` file
- Use strong `NEXTAUTH_SECRET` (min 32 characters)
- Enable 2FA on your database provider
- Use connection pooling in production

---

## 📝 License

MIT License - feel free to use for personal or commercial projects.
