import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

// GET /api/insights - Get insights data
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "all";
    const year = searchParams.get("year");
    const month = searchParams.get("month");

    const currentDate = new Date();
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;

    // Calculate date ranges
    const monthStart = new Date(targetYear, targetMonth - 1, 1);
    const monthEnd = new Date(targetYear, targetMonth, 0);
    const weekStart = new Date(currentDate);
    weekStart.setDate(currentDate.getDate() - currentDate.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    const todayStart = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      currentDate.getDate()
    );
    const todayEnd = new Date(todayStart);
    todayEnd.setHours(23, 59, 59, 999);

    // Daily total
    const dailyExpenses = await db.expense.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
      select: { amount: true },
    });
    const dailyTotal = dailyExpenses.reduce((sum, exp) => sum + exp.amount, 0);

    // Weekly total
    const weeklyExpenses = await db.expense.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: weekStart,
          lte: weekEnd,
        },
      },
      select: { amount: true },
    });
    const weeklyTotal = weeklyExpenses.reduce((sum, exp) => sum + exp.amount, 0);

    // Monthly total
    const monthlyExpenses = await db.expense.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
      select: { amount: true },
    });
    const monthlyTotal = monthlyExpenses.reduce(
      (sum, exp) => sum + exp.amount,
      0
    );

    // Category-wise breakdown for the month
    const categoryBreakdown = await db.expense.groupBy({
      by: ["categoryId"],
      where: {
        userId: session.user.id,
        date: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
      _sum: {
        amount: true,
      },
    });

    const categories = await db.category.findMany({
      where: {
        OR: [{ userId: session.user.id }, { userId: null }],
      },
    });

    const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));

    const categoryWiseSpending = categoryBreakdown.map((item) => ({
      category: categoryMap.get(item.categoryId),
      amount: item._sum.amount || 0,
    }));

    // Top spending category
    const topCategory =
      categoryWiseSpending.length > 0
        ? categoryWiseSpending.reduce((max, item) =>
            item.amount > max.amount ? item : max
          )
        : null;

    // Monthly trend (last 6 months)
    const trendData: { month: number; year: number; label: string; amount: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const trendDate = new Date(targetYear, targetMonth - 1 - i, 1);
      const trendMonth = trendDate.getMonth() + 1;
      const trendYear = trendDate.getFullYear();
      const trendStart = new Date(trendYear, trendMonth - 1, 1);
      const trendEnd = new Date(trendYear, trendMonth, 0);

      const monthExpenses = await db.expense.findMany({
        where: {
          userId: session.user.id,
          date: {
            gte: trendStart,
            lte: trendEnd,
          },
        },
        select: { amount: true },
      });

      const monthTotal = monthExpenses.reduce(
        (sum, exp) => sum + exp.amount,
        0
      );

      trendData.push({
        month: trendMonth,
        year: trendYear,
        label: trendDate.toLocaleDateString("en-US", {
          month: "short",
          year: "2-digit",
        }),
        amount: monthTotal,
      });
    }

    // Daily spending pattern (current month)
    const dailyPattern = await db.expense.groupBy({
      by: ["date"],
      where: {
        userId: session.user.id,
        date: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
      _sum: {
        amount: true,
      },
    });

    const dailySpendingPattern = dailyPattern.map((item) => ({
      date: item.date,
      amount: item._sum.amount || 0,
    }));

    // Recent transactions
    const recentTransactions = await db.expense.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        category: true,
      },
      orderBy: { date: "desc" },
      take: 5,
    });

    return NextResponse.json({
      dailyTotal,
      weeklyTotal,
      monthlyTotal,
      categoryWiseSpending,
      topCategory,
      trendData,
      dailySpendingPattern,
      recentTransactions,
    });
  } catch (error) {
    console.error("Error fetching insights:", error);
    return NextResponse.json(
      { error: "Failed to fetch insights" },
      { status: 500 }
    );
  }
}
