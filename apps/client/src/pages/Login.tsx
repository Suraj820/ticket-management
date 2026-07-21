import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ticket, Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { signIn, useSession } from '../lib/auth.client';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function Login() {
  const navigate = useNavigate();
  const { data: session, isPending } = useSession();

  const [error, setError] = useState('');

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
        email: '',
        password: '',
    }
  });

  // Redirect if already logged in
  useEffect(() => {
    if (!isPending && session) {
      navigate('/');
    }
  }, [session, isPending, navigate]);

  const onSubmit = async (data: LoginFormData) => {
    setError('');

    const { error: authError } = await signIn.email({
      email: data.email,
      password: data.password,
    });

    if (authError) {
      setError(authError.message || 'Failed to sign in');
    } else {
      navigate('/');
    }
  };

  if (isPending) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 font-sans text-foreground relative overflow-hidden transition-colors">
      {/* Background gradients */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[30%] -left-[10%] w-[60%] h-[60%] rounded-full bg-primary/10 blur-[130px] animate-pulse-slow"></div>
        <div className="absolute -bottom-[30%] -right-[10%] w-[60%] h-[60%] rounded-full bg-violet-600/10 blur-[130px] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass-card p-8 rounded-3xl shadow-2xl">
          <div className="flex justify-center mb-6">
            <div className="bg-primary/10 p-3.5 rounded-2xl border border-primary/20 shadow-inner">
              <Ticket className="w-8 h-8 text-primary" />
            </div>
          </div>

          <h1 className="text-3xl font-extrabold text-center text-foreground mb-2 tracking-tight">Welcome back</h1>
          <p className="text-muted-foreground text-center mb-8 text-sm">Sign in to manage your tickets</p>

          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-destructive/10 border border-destructive/20 text-destructive p-3.5 rounded-xl mb-6 text-sm text-center font-medium"
            >
              {error}
            </motion.div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel className="text-sm font-semibold text-foreground/80 ml-1">Email address</FormLabel>
                            <FormControl>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
                                        <Mail className="h-5 w-5" />
                                    </div>
                                    <Input {...field} className="pl-11 h-12 bg-background/50 border-border rounded-xl focus:ring-primary focus:border-primary placeholder:text-muted-foreground/50 text-foreground transition-all" placeholder="admin@example.com" />
                                </div>
                            </FormControl>
                            <FormMessage className="text-xs text-destructive ml-1 mt-1 font-medium" />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel className="text-sm font-semibold text-foreground/80 ml-1">Password</FormLabel>
                            <FormControl>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
                                        <Lock className="h-5 w-5" />
                                    </div>
                                    <Input {...field} type="password" className="pl-11 h-12 bg-background/50 border-border rounded-xl focus:ring-primary focus:border-primary placeholder:text-muted-foreground/50 text-foreground transition-all" placeholder="••••••••" />
                                </div>
                            </FormControl>
                            <FormMessage className="text-xs text-destructive ml-1 mt-1 font-medium" />
                        </FormItem>
                    )}
                />

                <Button
                  type="submit"
                  disabled={form.formState.isSubmitting}
                  className="w-full flex items-center justify-center py-6 mt-4 bg-primary text-primary-foreground hover:bg-primary/95 transition-all font-semibold rounded-xl shadow-md shadow-primary/10 hover:shadow-lg hover:shadow-primary/20 cursor-pointer text-base"
                >
                  {form.formState.isSubmitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="ml-2 w-5 h-5" />
                    </>
                  )}
                </Button>
            </form>
          </Form>
        </div>
      </motion.div>
    </div>
  );
}
