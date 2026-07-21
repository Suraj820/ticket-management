import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowDown, Send, Sparkles, Trash2, Clock, User, AlertCircle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useSession } from '../lib/auth.client';
import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';

interface TicketMessage {
  id: string;
  bodyText: string;
  senderType: string;
  senderId: string;
  createdAt: string;
}

interface TicketDetailData {
  id: string;
  subject: string;
  status: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  customer: {
    name: string | null;
    email: string;
  };
  assignedTo: {
    id: string;
    name: string;
    email: string;
  } | null;
  messages: TicketMessage[];
}

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string | null;
}

export default function TicketDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: session, isPending: isSessionPending } = useSession();
  
  const [isUpdating, setIsUpdating] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [ticketSummary, setTicketSummary] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const { data: ticket, isPending: isTicketPending, error } = useQuery<TicketDetailData>({
    queryKey: ['ticket', id],
    queryFn: async () => {
      const response = await axios.get(`/api/tickets/${id}`);
      return response.data;
    },
    enabled: !!session && !!id,
  });

  const { data: users } = useQuery<UserData[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await axios.get('/api/users');
      return response.data;
    },
    enabled: !!session,
  });

  const agents = users?.filter(u => u.role === 'admin' || u.role === 'agent') || [];

  const updateTicketMutation = useMutation({
    mutationFn: async (data: { assignedToId?: string | null; status?: string; category?: string }) => {
      setIsUpdating(true);
      const response = await axios.patch(`/api/tickets/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', id] });
    },
    onSettled: () => {
      setIsUpdating(false);
    }
  });

  const handleAssignAgent = (agentId: string) => {
    updateTicketMutation.mutate({ assignedToId: agentId === 'unassigned' ? null : agentId });
  };

  const addMessageMutation = useMutation({
    mutationFn: async (bodyText: string) => {
      const response = await axios.post(`/api/tickets/${id}/messages`, { bodyText });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', id] });
      setReplyText('');
    }
  });

  const polishMutation = useMutation({
    mutationFn: async (text: string) => {
      const response = await axios.post('/api/ai/polish', { text });
      return response.data.polishedText as string;
    },
    onSuccess: (polishedText) => {
      setReplyText(polishedText);
    }
  });

  const summarizeMutation = useMutation({
    mutationFn: async (data: { subject: string; messages: TicketMessage[] }) => {
      const response = await axios.post('/api/ai/summarize', data);
      return response.data.summary as string;
    },
    onSuccess: (summary) => {
      setTicketSummary(summary);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await axios.delete(`/api/tickets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      navigate('/tickets');
    },
    onError: (error: any) => {
      const msg = error.response?.data?.error || 'Failed to delete ticket.';
      alert(`Error: ${msg}`);
    }
  });

  const handleDelete = () => {
    deleteMutation.mutate();
  };

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (replyText.trim() === '' || addMessageMutation.isPending) return;
    addMessageMutation.mutate(replyText);
  };

  useEffect(() => {
    if (!isSessionPending && !session) {
      navigate('/login');
    }
  }, [session, isSessionPending, navigate]);

  if (isSessionPending || isTicketPending) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-foreground p-6">
        <h2 className="text-2xl font-bold mb-2">Ticket Not Found</h2>
        <p className="text-muted-foreground mb-6">The ticket you are looking for does not exist or you don't have access.</p>
        <button 
          onClick={() => navigate('/')}
          className="bg-secondary hover:bg-muted px-6 py-2.5 rounded-xl border border-border transition-colors font-semibold"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/20 pb-24 transition-colors">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <button
          onClick={() => navigate('/tickets')}
          className="flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-all cursor-pointer w-fit mb-6 bg-secondary/50 hover:bg-secondary px-3 py-1.5 rounded-lg border border-border shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to tickets
        </button>

        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Main Content Column */}
          <div className="flex-1 min-w-0">
            {/* Header / Meta */}
            <div className="mb-8 flex justify-between items-start gap-4 bg-card border border-border p-6 rounded-2xl shadow-sm">
              <div className="min-w-0">
                <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded text-muted-foreground font-bold">
                  #{ticket.id.slice(-6).toUpperCase()}
                </span>
                <h1 className="text-2xl md:text-3xl font-extrabold text-foreground mt-2 mb-4 leading-tight">
                  {ticket.subject}
                </h1>
                <div className="text-xs sm:text-sm text-muted-foreground space-y-1.5 font-medium">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span>From:</span> 
                    <span className="text-foreground font-semibold">{ticket.customer.name || 'Unknown'}</span> 
                    <span className="text-muted-foreground/60">({ticket.customer.email})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Created: {new Date(ticket.createdAt).toLocaleString()}</span>
                  </div>
                  {ticket.updatedAt && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Updated: {new Date(ticket.updatedAt).toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </div>
              
              {session?.user?.role === 'admin' && (
                <button
                  onClick={() => setShowDeleteModal(true)}
                  disabled={deleteMutation.isPending}
                  className="text-muted-foreground hover:text-destructive bg-secondary/80 hover:bg-destructive/10 border border-border hover:border-destructive/20 p-3 rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                  title="Delete Ticket"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Messages Thread */}
            <div className="space-y-6">
              {ticket.messages.length > 0 ? (
                <h3 className="text-lg font-bold text-foreground">Replies Thread</h3>
              ) : (
                <div className="text-muted-foreground italic text-sm py-4">No messages yet. Be the first to reply.</div>
              )}
              
              {ticket.messages.map((message, index) => {
                const isCustomer = message.senderType === 'CUSTOMER';
                let senderName = isCustomer ? ticket.customer.name || 'Customer' : 'Support Agent';
                
                if (!isCustomer) {
                  const agent = users?.find(u => u.id === message.senderId);
                  if (agent) {
                    senderName = agent.name;
                  }
                }

                return (
                  <motion.div 
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.3 }}
                    className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow transition-all"
                  >
                    <div className="flex justify-between items-start gap-4 mb-3">
                      <div>
                        <div className="font-bold text-foreground">
                          {senderName}
                        </div>
                        <div className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">
                          {isCustomer ? 'Customer' : 'Agent'}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground font-semibold">
                        {new Date(message.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                      {message.bodyText}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Summarize Action & Output */}
            {ticket.messages.length > 0 && (
              <div className="mt-6">
                {summarizeMutation.error && (
                  <div className="mb-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 p-3.5 rounded-xl flex items-start gap-2 font-medium">
                    <span className="font-bold">Error:</span>
                    {(summarizeMutation.error as any).response?.data?.error || 'Failed to generate summary. Please try again.'}
                  </div>
                )}
                
                {!ticketSummary && (
                  <button
                    onClick={() => summarizeMutation.mutate({ subject: ticket.subject, messages: ticket.messages })}
                    disabled={summarizeMutation.isPending}
                    className="flex items-center gap-2 text-sm font-semibold bg-primary/10 hover:bg-primary/20 text-primary disabled:opacity-50 px-4 py-2.5 rounded-xl transition-all border border-primary/20 cursor-pointer shadow-sm"
                  >
                    {summarizeMutation.isPending ? (
                      <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    Generate AI Summary
                  </button>
                )}
                
                {ticketSummary && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="bg-primary/10 border border-primary/20 rounded-2xl p-5 shadow-sm"
                  >
                    <div className="flex items-center gap-2 text-primary font-bold mb-2.5">
                      <Sparkles className="w-4 h-4" />
                      AI Summary
                    </div>
                    <div className="text-sm text-foreground/90 leading-relaxed font-medium">
                      {ticketSummary}
                    </div>
                    <button
                      onClick={() => summarizeMutation.mutate({ subject: ticket.subject, messages: ticket.messages })}
                      disabled={summarizeMutation.isPending}
                      className="mt-3 text-xs font-semibold text-primary/80 hover:text-primary transition-colors flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      {summarizeMutation.isPending ? 'Regenerating...' : 'Regenerate'}
                    </button>
                  </motion.div>
                )}
              </div>
            )}

            {/* Reply Form */}
            <div className="mt-8 bg-card border border-border p-6 rounded-2xl shadow-sm">
              <h3 className="text-lg font-bold text-foreground mb-4">Add a Reply</h3>
              
              {polishMutation.error && (
                <div className="mb-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 p-3.5 rounded-xl flex items-start gap-2 font-medium">
                  <span className="font-bold">Error:</span>
                  {(polishMutation.error as any).response?.data?.error || 'Failed to polish text. Please try again.'}
                </div>
              )}
              
              <form onSubmit={handleReplySubmit} className="relative">
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your reply here..."
                  className="w-full bg-background border border-border hover:border-muted-foreground/40 focus:border-primary rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all resize-none min-h-[140px] placeholder:text-muted-foreground/60 pb-16"
                  disabled={addMessageMutation.isPending || polishMutation.isPending}
                />
                <div className="absolute bottom-3 left-3 right-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => polishMutation.mutate(replyText)}
                    disabled={replyText.trim() === '' || polishMutation.isPending || addMessageMutation.isPending}
                    className="bg-primary/10 hover:bg-primary/20 text-primary disabled:opacity-40 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 border border-primary/10 cursor-pointer"
                  >
                    {polishMutation.isPending ? (
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    AI Polish
                  </button>

                  <button
                    type="submit"
                    disabled={replyText.trim() === '' || addMessageMutation.isPending || polishMutation.isPending}
                    className="bg-primary hover:bg-primary/95 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    {addMessageMutation.isPending ? (
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Send Reply
                  </button>
                </div>
              </form>
            </div>
          </div>
 
          {/* Right Sidebar Column */}
          <div className="w-full lg:w-64 shrink-0 space-y-6">
            
            {/* Status */}
            <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
              <label className="text-xs text-muted-foreground font-bold uppercase tracking-wider mb-2 block">Status</label>
              <div className="relative">
                <select
                  disabled={isUpdating}
                  value={ticket.status}
                  onChange={(e) => updateTicketMutation.mutate({ status: e.target.value })}
                  className="w-full appearance-none bg-background border border-border hover:border-muted-foreground/40 rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed pr-8 font-semibold capitalize"
                >
                  <option value="open">Open</option>
                  <option value="pending">Pending</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-60">
                  <ArrowDown className="w-4 h-4 text-foreground" />
                </div>
              </div>
            </div>

            {/* Category */}
            <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
              <label className="text-xs text-muted-foreground font-bold uppercase tracking-wider mb-2 block">Category</label>
              <div className="relative">
                <select
                  disabled={isUpdating}
                  value={ticket.category || 'general'}
                  onChange={(e) => updateTicketMutation.mutate({ category: e.target.value })}
                  className="w-full appearance-none bg-background border border-border hover:border-muted-foreground/40 rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed pr-8 font-semibold capitalize"
                >
                  <option value="technical">Technical</option>
                  <option value="refund">Refund</option>
                  <option value="renewal">Renewal</option>
                  <option value="general">General</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-60">
                  <ArrowDown className="w-4 h-4 text-foreground" />
                </div>
              </div>
            </div>

            {/* Assigned To */}
            <div className="bg-card border border-border p-5 rounded-2xl shadow-sm">
              <label className="text-xs text-muted-foreground font-bold uppercase tracking-wider mb-2 block">Assigned To</label>
              <div className="relative">
                <select
                  disabled={isUpdating}
                  value={ticket.assignedTo?.id || 'unassigned'}
                  onChange={(e) => handleAssignAgent(e.target.value)}
                  className="w-full appearance-none bg-background border border-border hover:border-muted-foreground/40 rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed pr-8 font-semibold"
                >
                  <option value="unassigned">Unassigned</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-60">
                  <ArrowDown className="w-4 h-4 text-foreground" />
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget && !deleteMutation.isPending) {
                setShowDeleteModal(false);
              }
            }}
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-border p-6 rounded-2xl w-full max-w-md shadow-2xl"
            >
              <h3 className="text-xl font-bold text-foreground mb-2">Delete Ticket?</h3>
              <p className="text-muted-foreground mb-6 text-sm font-medium">
                Are you sure you want to permanently delete this ticket and all its replies? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleteMutation.isPending}
                  className="px-4 py-2.5 text-sm font-semibold text-foreground bg-secondary hover:bg-muted border border-border rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  disabled={deleteMutation.isPending}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
