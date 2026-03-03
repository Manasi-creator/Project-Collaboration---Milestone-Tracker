import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Lock, Mail } from 'lucide-react';
import logo from '@/assets/logo.png';

export default function Login() {
  // FIX 1: Change state name from 'username' to 'email'
  const [email, setEmail] = useState(''); 
  const [password, setPassword] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate inputs
    if (!email || !password) {
      toast({
        title: 'Validation Error',
        description: 'Please provide both email and password',
        variant: 'destructive'
      });
      return;
    }
    
    // FIX 2: Pass the email state to the login function
    const success = await login(email, password); 
    
    if (success) {
      navigate('/dashboard');
    } else {
      toast({
        title: 'Login Failed',
        description: 'Invalid email/username or password. Please check your credentials and ensure the backend server is running.',
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Side - Form */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-12">
        <div className="w-full max-w-md space-y-8">
          {/* Logo */}
          <div className="flex items-center gap-3">
              <img src={logo} alt="Logo" className="w-20 h-20" />
            <span className="text-3xl font-bold text-foreground">Project Collaboration and Milestone Tracker</span>
          </div>

          {/* Welcome Text */}
          <div className="space-y-3">
            <h1 className="text-2xl font-bold text-foreground font-display">
              Hello,<br />Welcome Back! <br/> 
            </h1>
            <p className="text-muted-foreground text-sm">Please enter your email/username and password to access your projects and collaborate with your team.</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-md font-medium text-foreground">
                Email or Username
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="email" // Changed htmlFor to 'email' for better semantics
                  type="text"
                  placeholder="      email or username"
                  // FIX 3: Use the email state value
                  value={email} 
                  // FIX 4: Set the email state
                  onChange={(e) => setEmail(e.target.value)} 
                  required
                  className="pl-8 h-12 bg-card border-border rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-md font-medium text-foreground">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-8 h-12 bg-card border-border rounded-xl"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox id="remember" className="border-primary data-[state=checked]:bg-primary" />
                <Label htmlFor="remember" className="text-sm text-foreground cursor-pointer">
                  Remember me
                </Label>
              </div>
              <Link to="/forgot-password" className="text-sm text-muted-foreground hover:text-primary">
                Forgot Password?
              </Link>
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl shadow-button"
            >
              Sign In
            </Button>
          </form>

          {/* Sign Up Link */}
          <p className="text-center text-sm text-muted-foreground">
            Don't have an account?{' '}
            <Link to="/signup" className="text-primary font-semibold hover:underline">
              Sign Up
            </Link>
          </p>
        </div>
      </div>

      {/* Right Side - Illustration */}
      <div className="hidden lg:flex flex-1 items-center justify-center bg-gradient-to-b from-secondary via-primary to-primary/80 p-12 relative overflow-hidden">
        {/* Decorative Clouds */}
        <div className="absolute top-10 right-20 w-32 h-20 bg-white/90 rounded-full blur-sm" />
        <div className="absolute top-10 right-32 w-20 h-16 bg-white/80 rounded-full blur-sm" />
        <div className="absolute bottom-20 left-10 w-40 h-24 bg-white/90 rounded-full blur-sm" />
        <div className="absolute bottom-20 left-24 w-24 h-20 bg-white/80 rounded-full blur-sm" />
        <div className="absolute top-1/2 left-20 w-28 h-20 bg-white/70 rounded-full blur-sm" />
        
        {/* Center Content */}
        <div className="relative z-10 text-center text-white space-y-6">
          <div className="w-64 h-64 mx-auto bg-white/10 backdrop-blur-sm rounded-3xl flex items-center justify-center border-4 border-white/20 shadow-2xl">
            <Calendar className="w-32 h-32 text-white/90" />
          </div>
          <p className="text-lg font-medium text-white/90">Create, Discuss and Collaborate with your Team!</p>
        </div>
      </div>
    </div>
  );
}