import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

// GET /api/analysis - Get detailed spending analysis
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const year = searchParams.get("year") ? parseInt(searchParams.get("year")!) : new Date().getFullYear();

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();

    // Get all expenses for the user
    const allExpenses = await db.expense.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        category: true,
      },
      orderBy: { date: "asc" },
    });

    // Get all categories
    const categories = await db.category.findMany({
      where: {
        OR: [{ userId: session.user.id }, { userId: null }],
      },
    });

    // Calculate overall stats
    const overallTotal = allExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const firstExpense = allExpenses[0];
    const lastExpense = allExpenses[allExpenses.length - 1];
    const totalDays = firstExpense 
      ? Math.ceil((lastExpense?.date.getTime() - firstExpense.date.getTime()) / (1000 * 60 * 60 * 24)) + 1 
      : 0;
    const avgDailySpending = totalDays > 0 ? overallTotal / totalDays : 0;
    const avgMonthlySpending = overallTotal / (firstExpense ? Math.max(1, (currentYear - firstExpense.date.getFullYear()) * 12 + (currentMonth - firstExpense.date.getMonth()) + 1) : 1);

    // Yearly breakdown (last 5 years or all available)
    const yearlyData: { year: number; total: number; months: { month: number; total: number }[] }[] = [];
    const startYear = firstExpense ? Math.max(firstExpense.date.getFullYear(), currentYear - 4) : currentYear;

    for (let y = startYear; y <= currentYear; y++) {
      const yearExpenses = allExpenses.filter(exp => exp.date.getFullYear() === y);
      const yearTotal = yearExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      
      const monthsData: { month: number; total: number }[] = [];
      for (let m = 0; m < 12; m++) {
        const monthExpenses = yearExpenses.filter(exp => exp.date.getMonth() === m);
        if (monthExpenses.length > 0) {
          monthsData.push({
            month: m + 1,
            total: monthExpenses.reduce((sum, exp) => sum + exp.amount, 0),
          });
        }
      }
      
      if (yearTotal > 0) {
        yearlyData.push({ year: y, total: yearTotal, months: monthsData });
      }
    }

    // Monthly breakdown for selected year
    const selectedYearExpenses = allExpenses.filter(exp => exp.date.getFullYear() === year);
    const monthlyData: { month: number; monthName: string; total: number; categories: { name: string; amount: number; color: string }[] }[] = [];
    
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let m = 0; m < 12; m++) {
      const monthExpenses = selectedYearExpenses.filter(exp => exp.date.getMonth() === m);
      if (monthExpenses.length > 0) {
        const monthTotal = monthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        
        // Category breakdown for month
        const categoryMap = new Map<string, { name: string; amount: number; color: string }>();
        monthExpenses.forEach(exp => {
          const catId = exp.categoryId;
          const existing = categoryMap.get(catId) || { name: exp.category?.name || 'Other', amount: 0, color: exp.category?.color || '#6b7280' };
          existing.amount += exp.amount;
          categoryMap.set(catId, existing);
        });
        
        monthlyData.push({
          month: m + 1,
          monthName: monthNames[m],
          total: monthTotal,
          categories: Array.from(categoryMap.values()).sort((a, b) => b.amount - a.amount),
        });
      }
    }

    // Quarterly breakdown
    const quarterlyData: { quarter: string; total: number }[] = [];
    for (let q = 0; q < 4; q++) {
      const quarterExpenses = selectedYearExpenses.filter(exp => Math.floor(exp.date.getMonth() / 3) === q);
      const quarterTotal = quarterExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      if (quarterTotal > 0) {
        quarterlyData.push({
          quarter: `Q${q + 1}`,
          total: quarterTotal,
        });
      }
    }

    // Category-wise yearly breakdown
    const categoryYearlyBreakdown: { name: string; color: string; total: number; percentage: number; monthlyTrend: number[] }[] = [];
    const categoryMap = new Map<string, { name: string; color: string; expenses: { month: number; amount: number }[] }>();
    
    selectedYearExpenses.forEach(exp => {
      const catId = exp.categoryId;
      const cat = categoryMap.get(catId) || { 
        name: exp.category?.name || 'Other', 
        color: exp.category?.color || '#6b7280',
        expenses: []
      };
      cat.expenses.push({ month: exp.date.getMonth(), amount: exp.amount });
      categoryMap.set(catId, cat);
    });

    const selectedYearTotal = selectedYearExpenses.reduce((sum, exp) => sum + exp.amount, 0);

    categoryMap.forEach((data, catId) => {
      const total = data.expenses.reduce((sum, e) => sum + e.amount, 0);
      const monthlyTrend = new Array(12).fill(0);
      data.expenses.forEach(e => {
        monthlyTrend[e.month] += e.amount;
      });
      
      categoryYearlyBreakdown.push({
        name: data.name,
        color: data.color,
        total,
        percentage: selectedYearTotal > 0 ? (total / selectedYearTotal) * 100 : 0,
        monthlyTrend,
      });
    });

    categoryYearlyBreakdown.sort((a, b) => b.total - a.total);

    // Top spending months
    const topSpendingMonths = monthlyData
      .sort((a, b) => b.total - a.total)
      .slice(0, 5)
      .map(m => ({ month: m.monthName, total: m.total }));

    // Spending patterns by day of week
    const dayOfWeekSpending: { day: string; total: number; count: number }[] = [];
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    for (let d = 0; d < 7; d++) {
      const dayExpenses = allExpenses.filter(exp => exp.date.getDay() === d);
      if (dayExpenses.length > 0) {
        dayOfWeekSpending.push({
          day: dayNames[d],
          total: dayExpenses.reduce((sum, exp) => sum + exp.amount, 0),
          count: dayExpenses.length,
        });
      }
    }

    // Highest/lowest spending days
    const dailySpending = new Map<string, number>();
    allExpenses.forEach(exp => {
      const dateKey = exp.date.toISOString().split('T')[0];
      dailySpending.set(dateKey, (dailySpending.get(dateKey) || 0) + exp.amount);
    });

    const sortedDailySpending = Array.from(dailySpending.entries())
      .map(([date, total]) => ({ date, total }))
      .sort((a, b) => b.total - a.total);

    const highestSpendingDays = sortedDailySpending.slice(0, 5);
    const lowestSpendingDays = sortedDailySpending.filter(d => d.total > 0).slice(-5).reverse();

    return NextResponse.json({
      overallStats: {
        totalExpenses: overallTotal,
        totalTransactions: allExpenses.length,
        avgDailySpending,
        avgMonthlySpending,
        firstExpenseDate: firstExpense?.date || null,
        lastExpenseDate: lastExpense?.date || null,
        totalDays,
      },
      yearlyData,
      selectedYear: year,
      monthlyData,
      quarterlyData,
      categoryYearlyBreakdown,
      topSpendingMonths,
      dayOfWeekSpending,
      highestSpendingDays,
      lowestSpendingDays,
    });
  } catch (error) {
    console.error("Error fetching analysis:", error);
    return NextResponse.json(
      { error: "Failed to fetch analysis" },
      { status: 500 }
    );
  }
}
