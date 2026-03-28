"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Wallet, Moon, Sun, Plus, Trash2, Edit, TrendingUp, Calendar, AlertTriangle, Target, Receipt, IndianRupee, ChevronRight, Clock, Brain, Sparkles, Bell, PieChart, BarChart3, Activity, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { useTheme } from "next-themes";
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Area, AreaChart } from "recharts";
import React from "react";

const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

// Error Boundary
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100">
          <div className="text-center p-8">
            <AlertTriangle className="h-16 w-16 mx-auto mb-4 text-amber-500" />
            <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
            <p className="mb-4 text-slate-500">Please refresh the page</p>
            <Button onClick={() => window.location.reload()}>Refresh Page</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Auth Page
function AuthPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const { theme, setTheme } = useTheme();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email, password,
        name: isSignUp ? name : undefined,
        isSignUp: isSignUp ? "true" : undefined,
        redirect: false,
      });
      if (res?.error) {
        alert(isSignUp ? "Failed to create account" : "Invalid credentials");
      } else {
        window.location.reload();
      }
    } catch { alert("An error occurred"); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-emerald-50 to-teal-50">
      <div className="absolute top-4 right-4">
        <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>
      </div>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25 mb-4">
            <Wallet className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">Smart Expense Tracker</h1>
          <p className="text-slate-500 mt-2">Track expenses, manage budgets, get AI insights</p>
        </div>
        <Card className="border-0 shadow-xl">
          <CardHeader>
            <CardTitle>{isSignUp ? "Create Account" : "Welcome Back"}</CardTitle>
            <CardDescription>{isSignUp ? "Start tracking today" : "Sign in to your account"}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAuth} className="space-y-4">
              {isSignUp && (
                <div><Label>Name</Label><Input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
              )}
              <div><Label>Email</Label><Input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              <div><Label>Password</Label><Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
              <Button type="submit" className="w-full bg-gradient-to-r from-emerald-500 to-teal-600" disabled={loading}>
                {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
              </Button>
            </form>
            <div className="mt-4 text-center">
              <Button variant="link" onClick={() => setIsSignUp(!isSignUp)}>
                {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Main App
function MainApp() {
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [budgetData, setBudgetData] = useState<any>(null);
  const [reminders, setReminders] = useState<any[]>([]);
  const [insights, setInsights] = useState<any>(null);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [expRes, catRes, budRes, remRes, insRes] = await Promise.all([
        fetch('/api/expenses'), fetch('/api/categories'), fetch('/api/budget'), fetch('/api/reminders'), fetch('/api/insights')
      ]);
      if (expRes.status === 401) { signOut({ redirect: false }); return; }
      if (expRes.ok) setExpenses(await expRes.json());
      if (catRes.ok) setCategories(await catRes.json());
      if (budRes.ok) setBudgetData(await budRes.json());
      if (remRes.ok) setReminders(await remRes.json());
      if (insRes.ok) setInsights(await insRes.json());
    } catch { setError('Failed to load data'); }
    finally { setLoading(false); }
  }, []);

  const fetchAnalysis = useCallback(async (year: number) => {
    try {
      const res = await fetch(`/api/analysis?year=${year}`);
      if (res.ok) setAnalysisData(await res.json());
    } catch { }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (activeTab === 'analysis') fetchAnalysis(selectedYear); }, [activeTab, selectedYear, fetchAnalysis]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="text-center p-8">
          <AlertTriangle className="h-16 w-16 mx-auto mb-4 text-amber-500" />
          <h1 className="text-2xl font-bold mb-2">Error Loading Data</h1>
          <p className="mb-4 text-slate-500">{error}</p>
          <Button onClick={fetchData}>Try Again</Button>
        </div>
      </div>
    );
  }

  // Dashboard Tab
  const DashboardTab = () => {
    const categoryData = insights?.categoryWiseSpending?.map((item: any, i: number) => ({
      name: item.category?.name || 'Other', value: item.amount || 0, color: item.category?.color || COLORS[i % COLORS.length]
    })) || [];
    const trendData = insights?.trendData?.map((item: any) => ({ name: item.label, amount: item.amount })) || [];
    const dailyData = insights?.dailySpendingPattern?.map((item: any) => ({ date: new Date(item.date).getDate().toString(), amount: item.amount })) || [];

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div><h2 className="text-2xl font-bold">Welcome back! 👋</h2><p className="text-slate-500">Here&apos;s your financial overview</p></div>
          <Badge variant="outline" className="px-3 py-1 w-fit"><Calendar className="h-3 w-3 mr-1" />{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</Badge>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="shadow-lg"><CardContent className="p-6"><p className="text-sm text-slate-500">Today&apos;s Spending</p><p className="text-3xl font-bold text-emerald-600">₹{insights?.dailyTotal?.toFixed(2) || '0.00'}</p></CardContent></Card>
          <Card className="shadow-lg"><CardContent className="p-6"><p className="text-sm text-slate-500">This Week</p><p className="text-3xl font-bold text-blue-600">₹{insights?.weeklyTotal?.toFixed(2) || '0.00'}</p></CardContent></Card>
          <Card className="shadow-lg"><CardContent className="p-6"><p className="text-sm text-slate-500">This Month</p><p className="text-3xl font-bold text-purple-600">₹{insights?.monthlyTotal?.toFixed(2) || '0.00'}</p></CardContent></Card>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-lg">
            <CardHeader><CardTitle className="flex items-center gap-2"><PieChart className="h-5 w-5 text-emerald-500" />Category Breakdown</CardTitle></CardHeader>
            <CardContent>
              {categoryData.length > 0 ? (
                <div className="flex items-center gap-4">
                  <ResponsiveContainer width="50%" height={180}>
                    <RechartsPieChart>
                      <Pie data={categoryData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={3}>
                        {categoryData.map((entry: any, index: number) => <Cell key={index} fill={entry.color} stroke="none" />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => `₹${v.toFixed(2)}`} />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                  <div className="flex-1 space-y-2">
                    {categoryData.slice(0, 4).map((item: any, i: number) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} /><span className="text-slate-500">{item.name}</span></div>
                        <span className="font-medium">₹{item.value.toFixed(0)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : <div className="h-[180px] flex items-center justify-center text-slate-400">No spending data yet</div>}
            </CardContent>
          </Card>
          <Card className="shadow-lg">
            <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-blue-500" />Spending Trend</CardTitle></CardHeader>
            <CardContent>
              {trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={trendData}>
                    <defs><linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v: number) => `₹${v.toFixed(2)}`} />
                    <Area type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2} fill="url(#colorAmount)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div className="h-[180px] flex items-center justify-center text-slate-400">No trend data yet</div>}
            </CardContent>
          </Card>
        </div>
        <Card className="shadow-lg">
          <CardHeader><CardTitle className="flex items-center gap-2"><Receipt className="h-5 w-5 text-orange-500" />Recent Transactions</CardTitle></CardHeader>
          <CardContent>
            {insights?.recentTransactions?.length > 0 ? (
              <div className="space-y-3">
                {insights.recentTransactions.slice(0, 5).map((exp: any) => (
                  <div key={exp.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                    <div><p className="font-medium">{exp.category?.name || 'Uncategorized'}</p><p className="text-xs text-slate-500">{exp.note || new Date(exp.date).toLocaleDateString()}</p></div>
                    <span className="font-bold text-lg">-₹{exp.amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            ) : <div className="py-8 text-center text-slate-400">No transactions yet</div>}
          </CardContent>
        </Card>
      </div>
    );
  };

  // Expenses Tab
  const ExpensesTab = () => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [amount, setAmount] = useState("");
    const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [note, setNote] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => { if (categories.length > 0 && !categoryId) setCategoryId(categories[0].id); }, [categories, categoryId]);

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!amount || !categoryId) return;
      setSaving(true);
      try {
        const res = await fetch('/api/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: parseFloat(amount), categoryId, date, note: note || null }) });
        if (res.ok) { setDialogOpen(false); setAmount(""); setNote(""); fetchData(); }
        else alert('Failed to save');
      } catch { alert('Error'); }
      finally { setSaving(false); }
    };

    const handleDelete = async (id: string) => {
      if (!confirm('Delete?')) return;
      await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      fetchData();
    };

    const grouped = expenses.reduce((acc: any, exp: any) => {
      const key = new Date(exp.date).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
      if (!acc[key]) acc[key] = [];
      acc[key].push(exp);
      return acc;
    }, {});

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div><h2 className="text-2xl font-bold">Expenses</h2><p className="text-slate-500">{expenses.length} transactions</p></div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button className="bg-gradient-to-r from-emerald-500 to-teal-600"><Plus className="h-4 w-4 mr-2" />Add</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div><Label>Amount (₹)</Label><div className="relative"><IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" /><Input type="number" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} required className="pl-9" /></div></div>
                <div><Label>Category</Label>
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{categories.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
                <div><Label>Note</Label><Input value={note} onChange={(e) => setNote(e.target.value)} /></div>
                <Button type="submit" disabled={saving} className="w-full bg-gradient-to-r from-emerald-500 to-teal-600">{saving ? 'Saving...' : 'Save'}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        {Object.keys(grouped).length > 0 ? (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {Object.entries(grouped).map(([date, exps]: [string, any]) => (
              <Card key={date} className="shadow-lg">
                <p className="text-sm text-slate-500 p-2 bg-slate-50">{date}</p>
                <div className="divide-y">
                  {exps.map((exp: any) => (
                    <div key={exp.id} className="flex items-center justify-between p-4 hover:bg-slate-50 group">
                      <div><p className="font-medium">{exp.category?.name || 'Other'}</p><p className="text-sm text-slate-500">{exp.note || '-'}</p></div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">-₹{exp.amount.toFixed(2)}</span>
                        <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100" onClick={() => handleDelete(exp.id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        ) : <Card className="shadow-lg"><CardContent className="py-16 text-center text-slate-400"><Receipt className="h-12 w-12 mx-auto mb-2" /><p>No expenses yet</p></CardContent></Card>}
      </div>
    );
  };

  // Categories Tab
  const CategoriesTab = () => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [name, setName] = useState("");
    const [color, setColor] = useState("#10b981");
    const [saving, setSaving] = useState(false);

    const handleCreate = async (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      const res = await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, color }) });
      if (res.ok) { setDialogOpen(false); setName(""); fetchData(); }
      setSaving(false);
    };

    const handleDelete = async (id: string) => {
      if (!confirm('Delete?')) return;
      await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      fetchData();
    };

    const getStats = (id: string) => {
      const catExp = expenses.filter((e: any) => e.categoryId === id);
      return { total: catExp.reduce((s: number, e: any) => s + e.amount, 0), count: catExp.length };
    };

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div><h2 className="text-2xl font-bold">Categories</h2><p className="text-slate-500">{categories.length} categories</p></div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button className="bg-gradient-to-r from-emerald-500 to-teal-600"><Plus className="h-4 w-4 mr-2" />Add</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Category</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div><Label>Color</Label><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-10" /></div>
                <Button type="submit" disabled={saving} className="w-full bg-gradient-to-r from-emerald-500 to-teal-600">{saving ? 'Creating...' : 'Create'}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat: any) => {
            const stats = getStats(cat.id);
            return (
              <Card key={cat.id} className="shadow-lg group">
                <div className="h-2 rounded-t-lg" style={{ backgroundColor: cat.color }} />
                <CardContent className="p-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: cat.color + '20' }}><Wallet className="h-5 w-5" style={{ color: cat.color }} /></div>
                      <div><p className="font-medium">{cat.name}</p><p className="text-xs text-slate-500">{stats.count} expenses</p></div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">₹{stats.total.toFixed(0)}</p>
                      {!cat.isDefault && <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 h-6 w-6" onClick={() => handleDelete(cat.id)}><Trash2 className="h-3 w-3 text-red-500" /></Button>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  };

  // Budget Tab
  const BudgetTab = () => {
    const [budget, setBudget] = useState(budgetData?.budget?.toString() || "");
    const [saving, setSaving] = useState(false);

    const handleSave = async (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      await fetch('/api/budget', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: parseFloat(budget) }) });
      fetchData();
      setSaving(false);
    };

    const currentBudget = budgetData?.budget || 0;
    const spent = insights?.monthlyTotal || 0;
    const pct = currentBudget > 0 ? (spent / currentBudget) * 100 : 0;

    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Budget</h2>
        <Card className="shadow-lg">
          <CardHeader><CardTitle>Monthly Budget</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div><Label>Amount (₹)</Label><Input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} /></div>
              <Button type="submit" disabled={saving} className="w-full bg-gradient-to-r from-emerald-500 to-teal-600">{saving ? 'Saving...' : 'Save'}</Button>
            </form>
          </CardContent>
        </Card>
        {currentBudget > 0 && (
          <Card className="shadow-lg">
            <CardHeader><CardTitle>Progress</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between text-sm"><span>Spent</span><span>₹{spent.toFixed(2)} / ₹{currentBudget.toFixed(2)}</span></div>
              <Progress value={Math.min(pct, 100)} />
              <p className="text-sm text-slate-500">Remaining: ₹{(currentBudget - spent).toFixed(2)}</p>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  // Reminders Tab
  const RemindersTab = () => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [time, setTime] = useState("09:00");
    const [type, setType] = useState("daily_expense");
    const [saving, setSaving] = useState(false);

    const handleCreate = async (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      const res = await fetch('/api/reminders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, time, type }) });
      if (res.ok) { setDialogOpen(false); setTitle(""); fetchData(); }
      setSaving(false);
    };

    const handleDelete = async (id: string) => {
      await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
      fetchData();
    };

    const handleToggle = async (id: string, isActive: boolean) => {
      await fetch(`/api/reminders/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: !isActive }) });
      fetchData();
    };

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div><h2 className="text-2xl font-bold">Reminders</h2><p className="text-slate-500">{reminders.length} reminders</p></div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button className="bg-gradient-to-r from-emerald-500 to-teal-600"><Plus className="h-4 w-4 mr-2" />Add</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Reminder</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div><Label>Type</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily_expense">📊 Daily</SelectItem>
                      <SelectItem value="bill_reminder">📄 Bill</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
                <div><Label>Time</Label><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} required /></div>
                <Button type="submit" disabled={saving} className="w-full bg-gradient-to-r from-emerald-500 to-teal-600">{saving ? 'Creating...' : 'Create'}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reminders.map((rem: any) => (
            <Card key={rem.id} className="shadow-lg">
              <div className={`h-1 ${rem.isActive ? 'bg-emerald-500' : 'bg-slate-200'}`} />
              <CardContent className="p-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <Bell className={`h-5 w-5 ${rem.isActive ? 'text-emerald-500' : 'text-slate-300'}`} />
                    <div><p className="font-medium">{rem.title}</p><p className="text-xs text-slate-500">{rem.time}</p></div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={rem.isActive} onCheckedChange={() => handleToggle(rem.id, rem.isActive)} />
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(rem.id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  // Analysis Tab
  const AnalysisTab = () => {
    useEffect(() => { if (!analysisData) fetchAnalysis(selectedYear); }, []);

    if (!analysisData) return <div className="flex items-center justify-center h-64"><p className="animate-pulse">Loading analysis...</p></div>;

    const { overallStats, monthlyData, categoryYearlyBreakdown } = analysisData;
    const monthChart = monthlyData?.map((m: any) => ({ name: m.monthName, total: m.total })) || [];

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div><h2 className="text-2xl font-bold">Spending Analysis</h2><p className="text-slate-500">Comprehensive overview</p></div>
          <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>{[2026, 2025, 2024, 2023].map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="shadow-lg"><CardContent className="p-4"><p className="text-sm text-slate-500">Total Spent</p><p className="text-2xl font-bold text-emerald-600">₹{overallStats?.totalExpenses?.toFixed(0) || 0}</p></CardContent></Card>
          <Card className="shadow-lg"><CardContent className="p-4"><p className="text-sm text-slate-500">Transactions</p><p className="text-2xl font-bold text-blue-600">{overallStats?.totalTransactions || 0}</p></CardContent></Card>
          <Card className="shadow-lg"><CardContent className="p-4"><p className="text-sm text-slate-500">Avg Daily</p><p className="text-2xl font-bold text-purple-600">₹{overallStats?.avgDailySpending?.toFixed(0) || 0}</p></CardContent></Card>
          <Card className="shadow-lg"><CardContent className="p-4"><p className="text-sm text-slate-500">Avg Monthly</p><p className="text-2xl font-bold text-orange-600">₹{overallStats?.avgMonthlySpending?.toFixed(0) || 0}</p></CardContent></Card>
        </div>
        {monthChart.length > 0 && (
          <Card className="shadow-lg">
            <CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5 text-blue-500" />Monthly ({selectedYear})</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip formatter={(v: number) => `₹${v.toFixed(0)}`} /><Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} /></BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
        {categoryYearlyBreakdown?.length > 0 && (
          <Card className="shadow-lg">
            <CardHeader><CardTitle className="flex items-center gap-2"><PieChart className="h-5 w-5 text-purple-500" />Category Spending</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {categoryYearlyBreakdown.slice(0, 5).map((cat: any, i: number) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }} />
                    <div className="flex-1">
                      <div className="flex justify-between mb-1"><span className="text-sm">{cat.name}</span><span className="text-sm">₹{cat.total.toFixed(0)} ({cat.percentage.toFixed(1)}%)</span></div>
                      <div className="h-2 bg-slate-100 rounded-full"><div className="h-full rounded-full" style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }} /></div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  // AI Insights Tab
  const AIInsightsTab = () => {
    const [response, setResponse] = useState("");
    const [generating, setGenerating] = useState(false);

    const generate = async () => {
      setGenerating(true);
      try {
        const res = await fetch('/api/ai-insights', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ monthlyTotal: insights?.monthlyTotal || 0, budget: budgetData?.budget || 0 }) });
        if (res.ok) { const data = await res.json(); setResponse(data.insights || "No insights"); }
      } catch { setResponse("Error generating insights"); }
      setGenerating(false);
    };

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div><h2 className="text-2xl font-bold">AI Insights</h2><p className="text-slate-500">Personalized recommendations</p></div>
          <Button onClick={generate} disabled={generating} className="bg-gradient-to-r from-purple-500 to-pink-600"><Sparkles className="h-4 w-4 mr-2" />{generating ? 'Analyzing...' : 'Generate'}</Button>
        </div>
        <Card className="shadow-lg">
          <CardHeader><CardTitle className="flex items-center gap-2"><Brain className="h-5 w-5 text-purple-500" />Analysis</CardTitle></CardHeader>
          <CardContent>
            {response ? <p className="whitespace-pre-wrap">{response}</p> : <div className="py-8 text-center text-slate-400">Click Generate to get insights</div>}
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="sticky top-0 z-50 border-b bg-white/90 backdrop-blur">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center"><Wallet className="h-5 w-5 text-white" /></div>
            <div><span className="font-bold">Expense Tracker</span><p className="text-xs text-slate-500">Smart Financial Management</p></div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</Button>
            <Button variant="ghost" onClick={() => signOut()} className="text-red-600">Logout</Button>
          </div>
        </div>
      </header>
      <main className="flex-1 container mx-auto px-4 py-6">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center"><div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 animate-pulse flex items-center justify-center"><Wallet className="h-8 w-8 text-white" /></div><p className="mt-4 text-slate-500">Loading...</p></div>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-7 mb-6 h-12 bg-slate-200">
              <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
              <TabsTrigger value="expenses">Expenses</TabsTrigger>
              <TabsTrigger value="categories">Categories</TabsTrigger>
              <TabsTrigger value="budget">Budget</TabsTrigger>
              <TabsTrigger value="reminders">Reminders</TabsTrigger>
              <TabsTrigger value="analysis">Analysis</TabsTrigger>
              <TabsTrigger value="insights">AI</TabsTrigger>
            </TabsList>
            <TabsContent value="dashboard"><DashboardTab /></TabsContent>
            <TabsContent value="expenses"><ExpensesTab /></TabsContent>
            <TabsContent value="categories"><CategoriesTab /></TabsContent>
            <TabsContent value="budget"><BudgetTab /></TabsContent>
            <TabsContent value="reminders"><RemindersTab /></TabsContent>
            <TabsContent value="analysis"><AnalysisTab /></TabsContent>
            <TabsContent value="insights"><AIInsightsTab /></TabsContent>
          </Tabs>
        )}
      </main>
      <footer className="border-t bg-white/50 mt-auto">
        <div className="container mx-auto px-4 py-4"><p className="text-sm text-slate-500 text-center">Smart Expense Tracker • Track • Analyze • Save</p></div>
      </footer>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 animate-pulse flex items-center justify-center"><Wallet className="h-8 w-8 text-white" /></div>
        <p className="mt-4 text-slate-500">Loading...</p>
      </div>
    </div>
  );
}

export default function Page() {
  const { data: session, status } = useSession();
  if (status === "loading") return <LoadingScreen />;
  if (!session) return <AuthPage />;
  return <ErrorBoundary><MainApp /></ErrorBoundary>;
}
