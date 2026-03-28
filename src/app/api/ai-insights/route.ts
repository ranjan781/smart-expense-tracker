import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import ZAI from "z-ai-web-dev-sdk";

// POST /api/ai-insights - Generate AI-powered financial insights
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { monthlyTotal = 0, categoryWiseSpending = [], budget = 0, trendData = [] } = body;

    // Build the prompt with spending data
    const spendingBreakdown = categoryWiseSpending.length > 0
      ? categoryWiseSpending
          .map(
            (item: { category: { name: string } | null; amount: number }) =>
              `- ${item.category?.name || "Other"}: ₹${(item.amount || 0).toFixed(2)}`
          )
          .join("\n")
      : "No spending data available yet.";

    const trendInfo = trendData.length > 0
      ? trendData.map((item: { label: string; amount: number }) => `${item.label}: ₹${(item.amount || 0).toFixed(2)}`).join(", ")
      : "No trend data available yet.";

    const prompt = `You are a personal financial advisor. Analyze the following spending data and provide actionable insights.

Monthly Total Spending: ₹${monthlyTotal.toFixed(2)}
Monthly Budget: ₹${budget.toFixed(2)}
Budget Status: ${budget > 0 ? (monthlyTotal > budget ? "OVER BUDGET by ₹" + (monthlyTotal - budget).toFixed(2) : "Under budget by ₹" + (budget - monthlyTotal).toFixed(2)) : "No budget set"}

Category Breakdown:
${spendingBreakdown}

6-Month Spending Trend:
${trendInfo}

Please provide:
1. A brief summary of the spending pattern
2. Top 3 specific, actionable recommendations to save money
3. Identify any concerning spending patterns
4. Suggest one realistic savings goal for next month

Keep the response concise and practical. Use bullet points.`;

    // Create ZAI instance
    const zai = await ZAI.create();

    // Generate insights using chat completions
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      thinking: { type: "disabled" },
    });

    const insights = completion.choices[0]?.message?.content || "Unable to generate insights. Please try again.";

    return NextResponse.json({ insights });
  } catch (error) {
    console.error("Error generating AI insights:", error);
    return NextResponse.json(
      { error: "Failed to generate AI insights. Please try again." },
      { status: 500 }
    );
  }
}
