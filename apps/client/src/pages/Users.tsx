import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { useSession, authClient } from '../lib/auth.client';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Plus, X, Loader2, Pencil, Trash2 } from 'lucide-react';
import { signOut } from '../lib/auth.client';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import Navbar from '../components/Navbar';

interface User {
  id: string;
  name: string;
  email: string;
  role: string | null;
  createdAt: string;
}

const userFormSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().optional(),
  role: z.string(),
});

type UserFormData = z.infer<typeof userFormSchema>;

export default function Users() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: session, isPending: isSessionPending } = useSession();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const form = useForm<UserFormData>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'agent',
    }
  });

  const { data: users, isPending: isUsersPending, error } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await axios.get('/api/users');
      return response.data;
    },
    enabled: !!session && (session.user as any).role === 'admin',
  });

  useEffect(() => {
    if (!isSessionPending) {
      if (!session) {
        navigate('/login');
      } else if ((session.user as any).role !== 'admin') {
        navigate('/');
      }
    }
  }, [session, isSessionPending, navigate]);

  const handleCreateClick = () => {
    setUserToEdit(null);
    form.reset({
      name: '',
      email: '',
      password: '',
      role: 'agent'
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleEditClick = (user: User) => {
    setUserToEdit(user);
    form.reset({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role || 'agent'
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    setErrorMsg('');
    try {
      await axios.delete(`/api/users/${userToDelete.id}`);
      setUserToDelete(null);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.message || 'Failed to delete user');
    } finally {
      setIsDeleting(false);
    }
  };

  const onSubmit = async (data: UserFormData) => {
    setErrorMsg('');
    if (!userToEdit && (!data.password || data.password.length < 8)) {
      setErrorMsg('Password must be at least 8 characters for new users');
      return;
    }

    if (userToEdit && data.password && data.password.length > 0 && data.password.length < 8) {
      setErrorMsg('New password must be at least 8 characters');
      return;
    }

    setIsCreating(true);
    try {
      if (userToEdit) {
        // Update existing user
        await axios.put(`/api/users/${userToEdit.id}`, {
          name: data.name,
          email: data.email,
          role: data.role,
          password: data.password // Pass the password along
        });
        setIsModalOpen(false);
        setUserToEdit(null);
        form.reset();
        queryClient.invalidateQueries({ queryKey: ['users'] });
      } else {
        // Create new user
        const { error: authError } = await authClient.admin.createUser({
          email: data.email,
          name: data.name,
          password: data.password!,
          role: data.role as "admin" | "user"
        });

        if (authError) {
          setErrorMsg(authError.message || 'Failed to create user');
        } else {
          setIsModalOpen(false);
          form.reset();
          queryClient.invalidateQueries({ queryKey: ['users'] });
        }
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.message || 'An unexpected error occurred');
    } finally {
      setIsCreating(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isModalOpen) {
          setIsModalOpen(false);
          setUserToEdit(null);
          form.reset();
          setErrorMsg('');
        }
        if (userToDelete) {
          setUserToDelete(null);
          setErrorMsg('');
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, form, userToDelete]);

  if (isSessionPending || isUsersPending) {
    return (
      <div className="min-h-screen bg-background text-foreground p-12">
        <div className="flex justify-between items-center mb-8">
          <div className="h-9 w-32 bg-muted animate-pulse rounded-md"></div>
          <div className="h-10 w-36 bg-muted animate-pulse rounded-xl"></div>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="p-4"><div className="h-5 w-24 bg-muted animate-pulse rounded"></div></th>
              <th className="p-4"><div className="h-5 w-32 bg-muted animate-pulse rounded"></div></th>
              <th className="p-4"><div className="h-5 w-16 bg-muted animate-pulse rounded"></div></th>
              <th className="p-4"><div className="h-5 w-24 bg-muted animate-pulse rounded"></div></th>
              <th className="p-4"><div className="h-5 w-10 bg-muted animate-pulse rounded"></div></th>
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i} className="border-b border-border/60">
                <td className="p-4"><div className="h-4 w-3/4 bg-muted/65 animate-pulse rounded"></div></td>
                <td className="p-4"><div className="h-4 w-full bg-muted/65 animate-pulse rounded"></div></td>
                <td className="p-4"><div className="h-4 w-1/2 bg-muted/65 animate-pulse rounded"></div></td>
                <td className="p-4"><div className="h-4 w-2/3 bg-muted/65 animate-pulse rounded"></div></td>
                <td className="p-4"><div className="h-4 w-6 bg-muted/65 animate-pulse rounded"></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (error) {
    return <div className="min-h-screen flex items-center justify-center text-destructive">Error loading users</div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/20 transition-colors">
      <Navbar />

      {/* Main Content Dashboard */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Users Management</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage system administrators and support agents.</p>
          </div>
          <button
            onClick={handleCreateClick}
            data-testid="create-user-btn"
            className="flex items-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground px-5 py-2.5 rounded-xl font-semibold transition-all cursor-pointer shadow-sm shadow-primary/10"
          >
            <Plus className="w-5 h-5" />
            Create User
          </button>
        </div>
        
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <th className="p-5 font-bold">Name</th>
                  <th className="p-5 font-bold">Email</th>
                  <th className="p-5 font-bold">Role</th>
                  <th className="p-5 font-bold">Created At</th>
                  <th className="p-5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users?.map((user) => (
                  <tr key={user.id} className="border-b border-border/60 hover:bg-muted/20 transition-colors group">
                    <td className="p-5 font-semibold text-foreground">{user.name}</td>
                    <td className="p-5 text-foreground/90 font-medium">{user.email}</td>
                    <td className="p-5">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border ${user.role === 'admin' ? 'bg-primary/10 text-primary border-primary/20' : 'bg-secondary text-muted-foreground border-border'}`}>
                        {user.role || 'N/A'}
                      </span>
                    </td>
                    <td className="p-5 text-muted-foreground font-medium">{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td className="p-5 text-right flex justify-end gap-1.5">
                      <button
                        onClick={() => handleEditClick(user)}
                        className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
                        aria-label={`Edit ${user.name}`}
                        data-testid={`edit-btn-${user.id}`}
                      >
                        <Pencil className="w-4.5 h-4.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (user.role !== 'admin') {
                            setUserToDelete(user);
                            setErrorMsg('');
                          }
                        }}
                        disabled={user.role === 'admin'}
                        className={`p-2 rounded-lg transition-colors ${user.role === 'admin' ? 'text-muted-foreground/30 cursor-not-allowed' : 'text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer'}`}
                        aria-label={`Delete ${user.name}`}
                        data-testid={`delete-btn-${user.id}`}
                        title={user.role === 'admin' ? 'Cannot delete admin users' : `Delete ${user.name}`}
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {users?.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">No users found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {userToDelete && (
            <div 
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              data-testid="delete-modal-backdrop"
              onClick={(e) => {
                if (e.target === e.currentTarget && !isDeleting) {
                  setUserToDelete(null);
                  setErrorMsg('');
                }
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden p-6"
              >
                <h3 className="text-xl font-bold mb-2 text-foreground">Delete User</h3>
                <p className="text-muted-foreground text-sm mb-6 font-medium">
                  Are you sure you want to delete <span className="text-foreground font-semibold">{userToDelete.name}</span>? This action cannot be undone.
                </p>
                
                {errorMsg && (
                  <div className="bg-destructive/10 border border-destructive/20 text-destructive p-3.5 rounded-xl text-sm mb-4 font-semibold">
                    {errorMsg}
                  </div>
                )}

                <div className="flex justify-end gap-3">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setUserToDelete(null);
                      setErrorMsg('');
                    }}
                    disabled={isDeleting}
                    className="text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleDeleteConfirm}
                    disabled={isDeleting}
                    className="bg-destructive hover:bg-destructive/90 text-destructive-foreground min-w-[100px] cursor-pointer font-bold"
                  >
                    {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
                  </Button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isModalOpen && (
            <div 
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              data-testid="modal-backdrop"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setIsModalOpen(false);
                  setUserToEdit(null);
                  form.reset();
                  setErrorMsg('');
                }
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="flex justify-between items-center p-6 border-b border-border">
                  <h2 className="text-xl font-bold text-foreground">{userToEdit ? 'Edit User' : 'Create New User'}</h2>
                  <button
                    onClick={() => {
                      setIsModalOpen(false);
                      setUserToEdit(null);
                      form.reset();
                    }}
                    className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-secondary/80 hover:bg-secondary p-2 rounded-full border border-border"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 flex flex-col gap-5">
                    {errorMsg && (
                      <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl text-sm font-semibold flex items-center gap-2">
                        {errorMsg}
                      </div>
                    )}
                    
                    <FormField
                      control={form.control as any}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-semibold text-foreground/80 ml-1">Full Name</FormLabel>
                          <FormControl>
                            <Input {...field} className="bg-background/50 border-border rounded-xl px-4 py-3 text-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10 transition-all placeholder:text-muted-foreground/50 h-auto" placeholder="John Doe" />
                          </FormControl>
                          <FormMessage className="text-xs text-destructive ml-1 mt-1 font-semibold" />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control as any}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-semibold text-foreground/80 ml-1">Email Address</FormLabel>
                          <FormControl>
                            <Input {...field} type="email" className="bg-background/50 border-border rounded-xl px-4 py-3 text-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10 transition-all placeholder:text-muted-foreground/50 h-auto" placeholder="john@example.com" />
                          </FormControl>
                          <FormMessage className="text-xs text-destructive ml-1 mt-1 font-semibold" />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control as any}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-semibold text-foreground/80 ml-1">Role</FormLabel>
                          <FormControl>
                            <select 
                              {...field} 
                              className="w-full bg-background border border-border rounded-xl px-4 py-3 text-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10 transition-all h-auto cursor-pointer font-semibold"
                            >
                              <option value="agent">Agent</option>
                              <option value="admin">Admin</option>
                            </select>
                          </FormControl>
                          <FormMessage className="text-xs text-destructive ml-1 mt-1 font-semibold" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control as any}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-semibold text-foreground/80 ml-1">Password</FormLabel>
                          <FormControl>
                            <Input {...field} type="password" className="bg-background/50 border-border rounded-xl px-4 py-3 text-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10 transition-all placeholder:text-muted-foreground/50 h-auto" placeholder={userToEdit ? "Leave blank to keep current password" : "Minimum 8 characters"} />
                          </FormControl>
                          <FormMessage className="text-xs text-destructive ml-1 mt-1 font-semibold" />
                        </FormItem>
                      )}
                    />

                    <div className="mt-4 flex justify-end gap-3 pt-4 border-t border-border">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setIsModalOpen(false);
                          setUserToEdit(null);
                          form.reset();
                          setErrorMsg('');
                        }}
                        className="px-5 py-2.5 rounded-xl font-bold text-foreground hover:bg-muted transition-colors cursor-pointer h-auto"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={form.formState.isSubmitting || isCreating}
                        className="flex items-center justify-center min-w-[120px] gap-2 bg-primary hover:bg-primary/95 text-primary-foreground px-6 py-2.5 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-sm shadow-primary/10 h-auto"
                      >
                        {form.formState.isSubmitting || isCreating ? <Loader2 className="w-5 h-5 animate-spin" /> : (userToEdit ? 'Save Changes' : 'Create User')}
                      </Button>
                    </div>
                  </form>
                </Form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
