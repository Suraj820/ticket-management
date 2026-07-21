import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ticket, Clock, AlertCircle, Sparkles } from 'lucide-react';
import { useSession } from '../lib/auth.client';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import Navbar from '../components/Navbar';

interface TicketStats {
  totalTickets: number;
  openTickets: number;
  ticketsResolvedByAi: number;
  percentResolvedByAi: string;
  avgResolutionTimeHours: string;
}

interface ChartData {
  date: string;
  created: number;
  resolved: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { data: session, isPending: isSessionPending } = useSession();
  const [chartDays, setChartDays] = useState('30');

  const { data: statsData, isPending: isStatsPending } = useQuery<TicketStats>({
    queryKey: ['ticketStats'],
    queryFn: async () => {
      const response = await axios.get('/api/tickets/stats');
      return response.data;
    },
    enabled: !!session,
  });

  const { data: chartData, isPending: isChartPending } = useQuery<ChartData[]>({
    queryKey: ['ticketChart', chartDays],
    queryFn: async () => {
      const response = await axios.get(`/api/tickets/chart?days=${chartDays}`);
      return response.data;
    },
    enabled: !!session,
  });

  useEffect(() => {
    if (!isSessionPending && !session) {
      navigate('/login');
    }
  }, [session, isSessionPending, navigate]);

  if (isSessionPending || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/20 transition-colors">
      <Navbar />

      {/* Main Content Dashboard */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h1 className="text-3xl font-extrabold text-foreground tracking-tight mb-2">Dashboard</h1>
            <p className="text-muted-foreground text-sm">Welcome back! Here's an overview of your support desk.</p>
          </motion.div>
        </div>

        {/* Stats Dashboard */}
        {isStatsPending ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mb-8">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-28 bg-card border border-border rounded-2xl animate-pulse"></div>
            ))}
          </div>
        ) : statsData ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mb-8"
          >
            {[
              { label: 'Total Tickets', value: statsData.totalTickets, icon: Ticket, color: 'text-primary', bg: 'bg-primary/10 border-primary/20' },
              { label: 'Open Tickets', value: statsData.openTickets, icon: AlertCircle, color: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
              { label: 'AI Resolved', value: statsData.ticketsResolvedByAi, icon: Sparkles, color: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
              { label: 'AI Resolution %', value: `${statsData.percentResolvedByAi}%`, icon: Sparkles, color: 'text-blue-500 dark:text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
              { label: 'Avg Time (hrs)', value: statsData.avgResolutionTimeHours, icon: Clock, color: 'text-purple-500 dark:text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
            ].map((stat, i) => (
              <div key={i} className={`p-5 rounded-2xl border bg-card ${stat.bg} flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5`}>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-muted-foreground text-xs font-bold uppercase tracking-wider">{stat.label}</span>
                  <stat.icon className={`w-4.5 h-4.5 ${stat.color}`} />
                </div>
                <div className="text-3xl font-extrabold text-foreground mt-3 tracking-tight">{stat.value}</div>
              </div>
            ))}
          </motion.div>
        ) : null}

        {/* Chart Section */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="bg-card border border-border rounded-2xl p-6 shadow-sm"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h2 className="text-xl font-bold text-foreground">Ticket Trends</h2>
            <select
              value={chartDays}
              onChange={(e) => setChartDays(e.target.value)}
              className="bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer shadow-sm"
            >
              <option value="7">Last 7 Days</option>
              <option value="15">Last 15 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
            </select>
          </div>
          
          <div className="h-[400px] w-full">
            {isChartPending ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : chartData && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: -15 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    stroke="var(--muted-foreground)" 
                    fontSize={11}
                    fontWeight={500}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    dy={10}
                  />
                  <YAxis 
                    stroke="var(--muted-foreground)" 
                    fontSize={11}
                    fontWeight={500}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    dx={-5}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '12px', color: 'var(--foreground)', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                    itemStyle={{ color: 'var(--foreground)', padding: '2px 0', fontSize: '12px' }}
                    labelFormatter={(value) => new Date(value).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    cursor={{ fill: 'var(--muted)', opacity: 0.15 }}
                  />
                  <Legend wrapperStyle={{ paddingTop: '20px', fontSize: '12px', fontWeight: 500 }} iconType="circle" />
                  <Bar 
                    name="Tickets Created" 
                    dataKey="created" 
                    fill="var(--primary)" 
                    radius={[4, 4, 0, 0]} 
                    maxBarSize={36}
                  />
                  <Bar 
                    name="Tickets Resolved" 
                    dataKey="resolved" 
                    fill="var(--chart-2)" 
                    radius={[4, 4, 0, 0]} 
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                No data available for the selected period.
              </div>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
