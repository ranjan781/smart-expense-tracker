import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { db } from "@/lib/db";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET || "fallback-secret-for-development",
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        name: { label: "Name", type: "text" },
        isSignUp: { label: "Is Sign Up", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email) {
          return null;
        }

        // Sign up flow
        if (credentials.isSignUp === "true") {
          if (!credentials.name || !credentials.password) {
            throw new Error("Name and password are required for sign up");
          }

          const existingUser = await db.user.findUnique({
            where: { email: credentials.email },
          });

          if (existingUser) {
            throw new Error("User already exists");
          }

          // Create new user
          const user = await db.user.create({
            data: {
              email: credentials.email,
              name: credentials.name,
              password: credentials.password, // In production, hash this with bcrypt
            },
          });

          // Create default categories for new user
          const defaultCategories = [
            { name: "Food", icon: "Utensils", color: "#ef4444", isDefault: true },
            { name: "Travel", icon: "Car", color: "#3b82f6", isDefault: true },
            { name: "Bills", icon: "Receipt", color: "#eab308", isDefault: true },
            { name: "Shopping", icon: "ShoppingBag", color: "#8b5cf6", isDefault: true },
            { name: "Others", icon: "MoreHorizontal", color: "#6b7280", isDefault: true },
          ];

          await db.category.createMany({
            data: defaultCategories.map((cat) => ({
              ...cat,
              userId: user.id,
            })),
          });

          return {
            id: user.id,
            email: user.email,
            name: user.name,
          };
        }

        // Sign in flow
        const user = await db.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.password) {
          throw new Error("Invalid credentials");
        }

        // In production, use bcrypt.compare
        if (credentials.password !== user.password) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async session({ token, session }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.name = token.name as string;
        session.user.email = token.email as string;
        session.user.image = token.picture as string;
      }
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
  },
};

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
  }
}
