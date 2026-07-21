import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, AlertCircle, ArrowUpDown, ArrowDown, ArrowUp, Search } from 'lucide-react';
import { useSession } from '../lib/auth.client';
import { useEffect, useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  SortingState
} from '@tanstack/react-table';
import Navbar from '../components/Navbar';

interface TicketData {
  id: string;
  subject: string;
  status: string;
  category: string;
  createdAt: string;
  customer: {
    name: string | null;
    email: string;
  };
  assignedTo: {
    name: string;
    email: string;
  } | null;
}

interface PaginatedTickets {
  data: TicketData[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

const columnHelper = createColumnHelper<TicketData>();

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'open': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20';
    case 'pending': return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/20';
    case 'resolved': return 'bg-primary/10 text-primary dark:text-primary border-primary/20';
    case 'closed': return 'bg-muted text-muted-foreground border-border';
    default: return 'bg-secondary text-foreground border-border';
  }
};

const getCategoryColor = (category: string) => {
  switch (category?.toLowerCase()) {
    case 'technical': return 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-200 dark:border-red-500/10';
    case 'refund': return 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-200 dark:border-orange-500/10';
    case 'renewal': return 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-200 dark:border-blue-500/10';
    case 'general': return 'text-muted-foreground bg-muted border-border';
    default: return 'text-muted-foreground bg-muted border-border';
  }
};

export default function Tickets() {
  const navigate = useNavigate();
  const { data: session, isPending: isSessionPending } = useSession();

  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }]);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1); // Reset to first page on search
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Reset page to 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [statusFilter, categoryFilter, sorting]);

  const { data: ticketsResponse, isPending: isTicketsPending } = useQuery<PaginatedTickets>({
    queryKey: ['tickets', sorting, debouncedSearch, statusFilter, categoryFilter, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (sorting.length > 0) {
        params.append('sortField', sorting[0].id);
        params.append('sortOrder', sorting[0].desc ? 'desc' : 'asc');
      }
      if (debouncedSearch) params.append('search', debouncedSearch);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (categoryFilter !== 'all') params.append('category', categoryFilter);
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const response = await axios.get(`/api/tickets?${params.toString()}`);
      return response.data;
    },
    enabled: !!session,
  });

  const columns = useMemo(() => [
    columnHelper.accessor('subject', {
      header: 'Subject',
      cell: info => (
        <div className="flex flex-col">
          <div className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
            {info.getValue()}
          </div>
          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5 font-medium">
            <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-[10px]">#{info.row.original.id.slice(-6).toUpperCase()}</span>
          </div>
        </div>
      ),
    }),
    columnHelper.accessor('customer', {
      header: 'Customer',
      cell: info => {
        const customer = info.getValue();
        return (
          <div className="flex flex-col">
            <div className="text-sm font-semibold text-foreground">{customer.name || 'Unknown'}</div>
            <div className="text-xs text-muted-foreground font-medium">{customer.email}</div>
          </div>
        );
      },
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusColor(info.getValue())} capitalize flex items-center gap-1.5 w-fit shadow-sm`}>
          <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80"></span>
          {info.getValue()}
        </span>
      ),
    }),
    columnHelper.accessor('category', {
      header: 'Category',
      cell: info => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize flex items-center gap-1.5 w-fit border border-transparent ${getCategoryColor(info.getValue())}`}>
          <AlertCircle className="w-3.5 h-3.5" />
          {info.getValue() || 'General'}
        </span>
      ),
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created',
      cell: info => {
        const date = new Date(info.getValue());
        return (
          <div className="flex flex-col items-end gap-1 font-medium">
            <div className="text-sm text-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
              {date.toLocaleDateString()}
            </div>
            <div className="text-xs text-muted-foreground">
              {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        );
      },
    }),
  ], []);

  const table = useReactTable({
    data: ticketsResponse?.data || [],
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true, // Server-side sorting
  });

  // Redirect to login if not authenticated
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
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h1 className="text-3xl font-extrabold text-foreground tracking-tight mb-2">Tickets List</h1>
            <p className="text-muted-foreground text-sm">View and manage all customer support tickets.</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="w-full lg:w-auto flex flex-col sm:flex-row gap-3"
          >
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search tickets..." 
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-muted-foreground/60 shadow-sm"
              />
            </div>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-40 bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all cursor-pointer shadow-sm font-semibold"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <select 
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full sm:w-40 bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all cursor-pointer shadow-sm font-semibold"
            >
              <option value="all">All Categories</option>
              <option value="technical">Technical</option>
              <option value="refund">Refund</option>
              <option value="renewal">Renewal</option>
              <option value="general">General</option>
            </select>
          </motion.div>
        </div>

        {isTicketsPending ? (
          <div className="bg-card border border-border rounded-2xl overflow-hidden animate-pulse">
            <div className="h-16 border-b border-border bg-muted/40"></div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 border-b border-border/60 flex items-center px-6 gap-4">
                <div className="h-4 w-1/4 bg-muted rounded"></div>
                <div className="h-4 w-1/3 bg-muted rounded"></div>
                <div className="h-6 w-20 bg-muted rounded-full"></div>
                <div className="h-6 w-20 bg-muted rounded-full ml-auto"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  {table.getHeaderGroups().map(headerGroup => (
                    <tr key={headerGroup.id} className="border-b border-border bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {headerGroup.headers.map(header => (
                        <th 
                          key={header.id} 
                          className={`p-5 font-bold whitespace-nowrap ${header.column.getCanSort() ? 'cursor-pointer hover:text-foreground select-none' : ''} ${header.id === 'createdAt' ? 'text-right' : ''}`}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <div className={`flex items-center gap-1.5 ${header.id === 'createdAt' ? 'justify-end' : ''}`}>
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                            {{
                              asc: <ArrowUp className="w-3.5 h-3.5 text-primary" />,
                              desc: <ArrowDown className="w-3.5 h-3.5 text-primary" />,
                            }[header.column.getIsSorted() as string] ?? (
                              header.column.getCanSort() ? <ArrowUpDown className="w-3.5 h-3.5 opacity-40" /> : null
                            )}
                          </div>
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row, index) => (
                    <motion.tr 
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(index * 0.02, 0.2), duration: 0.3 }}
                      key={row.id} 
                      className="border-b border-border/60 hover:bg-muted/20 transition-colors group cursor-pointer"
                      onClick={() => navigate(`/tickets/${row.original.id}`)}
                    >
                      {row.getVisibleCells().map(cell => (
                        <td key={cell.id} className={`p-5 ${cell.column.id === 'createdAt' ? 'text-right' : ''}`}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </motion.tr>
                  ))}
                  {table.getRowModel().rows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-16 text-center">
                        <div className="flex flex-col items-center justify-center gap-4">
                          <div className="bg-muted p-5 rounded-full border border-border shadow-inner">
                            <Search className="w-8 h-8 text-muted-foreground" />
                          </div>
                          <div className="text-foreground font-semibold text-lg">No tickets found</div>
                          <p className="text-muted-foreground text-sm max-w-sm">
                            We couldn't find any tickets matching your search or filter criteria. Try adjusting them.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Pagination Controls */}
            {ticketsResponse && ticketsResponse.totalPages > 1 && (
              <div className="border-t border-border bg-muted/10 p-4 flex items-center justify-between">
                <div className="text-sm text-muted-foreground font-medium">
                  Showing <span className="font-semibold text-foreground">{((ticketsResponse.page - 1) * ticketsResponse.limit) + 1}</span> to <span className="font-semibold text-foreground">{Math.min(ticketsResponse.page * ticketsResponse.limit, ticketsResponse.totalCount)}</span> of <span className="font-semibold text-foreground">{ticketsResponse.totalCount}</span> tickets
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={ticketsResponse.page === 1}
                    className="px-3 py-2 text-sm font-semibold text-foreground bg-secondary border border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    Previous
                  </button>
                  <div className="flex items-center gap-1">
                    {[...Array(Math.min(5, ticketsResponse.totalPages))].map((_, i) => {
                      let pageNum = ticketsResponse.page - 2 + i;
                      if (ticketsResponse.page <= 3) pageNum = i + 1;
                      else if (ticketsResponse.page >= ticketsResponse.totalPages - 2) pageNum = ticketsResponse.totalPages - 4 + i;
                      
                      if (pageNum > 0 && pageNum <= ticketsResponse.totalPages) {
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setPage(pageNum)}
                            className={`w-9 h-9 flex items-center justify-center text-sm font-semibold rounded-xl transition-all border border-transparent cursor-pointer ${pageNum === ticketsResponse.page ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                          >
                            {pageNum}
                          </button>
                        );
                      }
                      return null;
                    })}
                  </div>
                  <button
                    onClick={() => setPage(p => Math.min(ticketsResponse.totalPages, p + 1))}
                    disabled={ticketsResponse.page === ticketsResponse.totalPages}
                    className="px-3 py-2 text-sm font-semibold text-foreground bg-secondary border border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
