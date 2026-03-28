# 🚀 Supabase + Vercel Setup Guide

## Step 1: Create Supabase Project

1. Go to **https://supabase.com**
2. Click **"Start your project"**
3. Sign in with GitHub
4. Click **"New Project"**
5. Fill details:
   - **Name**: `expense-tracker`
   - **Database Password**: (create strong password, save it!)
   - **Region**: Choose closest to you (Singapore for India)
6. Click **"Create new project"**
7. Wait 2-3 minutes for project setup

---

## Step 2: Get Database Connection Strings

1. Go to your Supabase project dashboard
2. Click **"Settings"** (gear icon) in left sidebar
3. Click **"Database"**
4. Scroll to **"Connection string"** section

### Get DATABASE_URL (with pooling - for app):
```
1. Select "URI" tab
2. Copy the connection string
3. It looks like:
   postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
```

### Get DIRECT_URL (without pooling - for migrations):
```
1. Select "URI" tab  
2. Change "pooler.supabase.com:6543" to "supabase.com:5432"
3. Or find "Connection string" > "Direct connection" in dashboard
   postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-0-ap-southeast-1.supabase.com:5432/postgres
```

**Important:** Replace `[YOUR-PASSWORD]` with the password you set during project creation!

---

## Step 3: Generate NEXTAUTH_SECRET

Run this command to generate a secure secret:
```bash
openssl rand -base64 32
```

Or use any random 32+ character string.

---

## Step 4: Vercel Environment Variables

In Vercel Dashboard, add these variables:

| Variable | Example Value |
|----------|---------------|
| `DATABASE_URL` | `postgresql://postgres.abc123:MyPass123@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres` |
| `DIRECT_URL` | `postgresql://postgres.abc123:MyPass123@aws-0-ap-southeast-1.supabase.com:5432/postgres` |
| `NEXTAUTH_SECRET` | `your-generated-32-char-secret-here` |
| `NEXTAUTH_URL` | `https://your-app-name.vercel.app` |

---

## Step 5: Deploy & Run Migrations

### Option A: Using Vercel CLI
```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Pull environment variables
vercel env pull .env.local

# Run migrations
npx prisma migrate deploy

# Push to production
vercel --prod
```

### Option B: Using Supabase SQL Editor
1. Go to Supabase Dashboard > SQL Editor
2. Copy content from `prisma/migrations/*/migration.sql`
3. Run the SQL to create tables

---

## 🎯 Quick Checklist

- [ ] Supabase project created
- [ ] Database password saved
- [ ] DATABASE_URL copied (with pooler)
- [ ] DIRECT_URL copied (direct connection)
- [ ] NEXTAUTH_SECRET generated
- [ ] Vercel project created
- [ ] All 4 env vars added to Vercel
- [ ] Deployed successfully
- [ ] Migrations run

---

## ❓ Common Issues

### "Can't reach database server"
- Check if DATABASE_URL password is correct
- Make sure you're using pooler URL for DATABASE_URL
- Check if IP restrictions are enabled (disable for Vercel)

### "Authentication failed"
- Double-check the password in connection string
- Make sure special characters in password are URL-encoded

### "Migration failed"
- Use DIRECT_URL for migrations
- Run `npx prisma migrate deploy` locally with env vars
