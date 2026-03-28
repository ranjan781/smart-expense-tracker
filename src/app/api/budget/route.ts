import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

// GET /api/budget - Get budget for the current month or specified month/year
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month");
    const year = searchParams.get("year");

    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    const budget = await db.budget.findFirst({
      where: {
        userId: session.user.id,
        month: targetMonth,
        year: targetYear,
        categoryId: null, // Overall budget
      },
    });

    // Calculate total spent for the month
    const startDate = new Date(targetYear, targetMonth - 1, 1);
    const endDate = new Date(targetYear, targetMonth, 0);

    const expenses = await db.expense.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        amount: true,
      },
    });

    const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);

    return NextResponse.json({
      budget: budget?.amount || 0,
      totalSpent,
      remaining: (budget?.amount || 0) - totalSpent,
      month: targetMonth,
      year: targetYear,
    });
  } catch (error) {
    console.error("Error fetching budget:", error);
    return NextResponse.json(
      { error: "Failed to fetch budget" },
      { status: 500 }
    );
  }
}

// POST /api/budget - Set budget for a month
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { amount, month, year, categoryId } = body;

    if (!amount || !month || !year) {
      return NextResponse.json(
        { error: "Amount, month, and year are required" },
        { status: 400 }
      );
    }

    const targetMonth = parseInt(month);
    const targetYear = parseInt(year);
    const budgetAmount = parseFloat(amount);

    // Find existing budget first
    const existingBudget = await db.budget.findFirst({
      where: {
        userId: session.user.id,
        month: targetMonth,
        year: targetYear,
        categoryId: categoryId || null,
      },
    });

    let budget;
    if (existingBudget) {
      // Update existing budget
      budget = await db.budget.update({
        where: { id: existingBudget.id },
        data: { amount: budgetAmount },
      });
    } else {
      // Create new budget
      budget = await db.budget.create({
        data: {
          amount: budgetAmount,
          month: targetMonth,
          year: targetYear,
          userId: session.user.id,
          categoryId: categoryId || null,
        },
      });
    }

    return NextResponse.json(budget);
  } catch (error) {
    console.error("Error setting budget:", error);
    return NextResponse.json(
      { error: "Failed to set budget" },
      { status: 500 }
    );
  }
}
