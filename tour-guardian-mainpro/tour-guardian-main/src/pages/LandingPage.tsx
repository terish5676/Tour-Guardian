import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, MapPin, Bell, Users, Zap, Lock, ArrowRight, Globe, Navigation, Heart } from "lucide-react";

const features = [
  {
    icon: MapPin,
    title: "Live GPS Tracking",
    description: "Real-time location sharing with your emergency contacts through an interactive map.",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  {
    icon: Bell,
    title: "Instant SOS Alerts",
    description: "One-tap emergency alerts sent via email with your exact coordinates and battery status.",
    color: "text-red-400",
    bg: "bg-red-500/10",
  },
  {
    icon: Users,
    title: "Guardian Network",
    description: "Share a unique guardian code so trusted contacts can monitor your journey in real-time.",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    icon: Zap,
    title: "Safety Score",
    description: "Dynamic safety assessment based on battery level and location connectivity.",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
  },
  {
    icon: Lock,
    title: "Secure Authentication",
    description: "Email-based OTP verification ensures only you can access your safety dashboard.",
    color: "text-violet-400",
    bg: "bg-violet-500/10",
  },
  {
    icon: Globe,
    title: "Works Everywhere",
    description: "Browser-based tracking works on any device without installing additional apps.",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#020617] text-slate-50 selection:bg-emerald-500/30">
      {/* Background Hero Image */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#020617]/50 via-[#020617]/80 to-[#020617] z-10" />
        <img 
          src="/hero-bg.png" 
          alt="Map Background" 
          className="w-full h-full object-cover opacity-40 animate-subtle-zoom"
        />
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,transparent_0%,#020617_100%)] z-20" />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass-premium border-b border-white/5">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 group cursor-pointer">
            <div className="relative">
              <Shield className="h-8 w-8 text-emerald-400 group-hover:scale-110 transition-transform duration-300" />
              <div className="absolute inset-0 h-8 w-8 text-emerald-400 animate-ping opacity-20">
                <Shield className="h-8 w-8" />
              </div>
            </div>
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              Tour<span className="text-emerald-400">Guardian</span>
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
            <a href="#features" className="hover:text-emerald-400 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-emerald-400 transition-colors">How it Works</a>
            <a href="#safety" className="hover:text-emerald-400 transition-colors">Safety First</a>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="shrink-0">
              <Button variant="ghost" size="sm" className="text-slate-300 hover:text-white hover:bg-white/5 transition-all px-2 sm:px-4">
                Sign In
              </Button>
            </Link>
            <Link to="/login" className="shrink-0">
              <Button size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 px-3 sm:px-6 text-xs sm:text-sm">
                Get Started <ArrowRight className="ml-1 sm:ml-2 h-3 w-3 sm:h-4 sm:w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-48 pb-32 overflow-hidden z-30">
        <div className="container mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-8 animate-fade-in-up">
            <Badge variant="success" className="bg-emerald-500 text-white hover:bg-emerald-500 border-none">NEW</Badge>
            <span className="text-sm font-medium text-emerald-400">Trusted by over 50,000+ travelers</span>
          </div>
          
          <h1 className="font-display text-4xl sm:text-6xl md:text-8xl font-black tracking-tighter mb-8 leading-[0.9] animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            YOUR JOURNEY,<br />
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent italic">
              SAFEGUARDED.
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl text-slate-400 max-w-3xl mx-auto mb-12 leading-relaxed animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            The world's most intuitive travel safety platform. 
            Real-time tracking, autonomous SOS, and a network of guardians who have your back.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center flex-wrap animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <Link to="/login">
              <Button size="xl" className="h-16 px-10 text-lg bg-emerald-500 hover:bg-emerald-600 text-white shadow-2xl shadow-emerald-500/40 glow-green rounded-full group transition-all">
                Start Your Safe Journey
                <ArrowRight className="ml-3 h-6 w-6 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link to="/guardian">
              <Button size="xl" variant="outline" className="h-16 px-10 text-lg border-white/10 bg-white/5 hover:bg-white/10 hover:border-emerald-500/50 rounded-full backdrop-blur-xl transition-all">
                <Users className="mr-3 h-6 w-6 text-emerald-400" />
                I'm a Guardian
              </Button>
            </Link>
          </div>

          {/* Floaters/Decorations */}
          <div className="mt-24 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
            {[
              { value: "99.99%", label: "System Uptime", icon: Zap },
              { value: "Instant", label: "SOS Response", icon: Bell },
              { value: "24/7", label: "Live Tracking", icon: MapPin },
              { value: "AES-256", label: "Secure Data", icon: Lock },
            ].map((stat, idx) => (
              <div key={idx} className="glass-premium rounded-3xl p-6 border border-white/5 group hover:border-emerald-500/30 transition-all duration-500 hover:-translate-y-2">
                <div className="mb-3 flex justify-center">
                  <stat.icon className="h-6 w-6 text-emerald-400 opacity-60 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="text-3xl font-black font-display text-white mb-1">{stat.value}</div>
                <div className="text-sm font-medium text-slate-500 group-hover:text-emerald-400 transition-colors">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-32 relative z-30">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center mb-24">
            <h2 className="font-display text-4xl md:text-6xl font-bold mb-6 tracking-tight">
              Safety features for the <br/>
              <span className="text-emerald-400 italic">modern nomad</span>
            </h2>
            <div className="w-24 h-1 bg-emerald-500 mx-auto rounded-full mb-8 opacity-50" />
            <p className="text-slate-400 text-xl">
              From the deep wilderness to urban exploration, Tour Guardian provides the peace of mind you deserve.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, i) => (
              <Card
                key={feature.title}
                className="group glass-premium border-white/5 hover:border-emerald-500/30 transition-all duration-500 overflow-hidden"
              >
                <CardContent className="p-8">
                  <div className={`${feature.bg} w-16 h-16 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500`}>
                    <feature.icon className={`h-8 w-8 ${feature.color}`} />
                  </div>
                  <h3 className="font-display text-2xl font-bold mb-4 text-white">{feature.title}</h3>
                  <p className="text-slate-400 text-lg leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Safety Process */}
      <section id="how-it-works" className="py-32 bg-emerald-500/5 relative z-30 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
        <div className="container mx-auto px-6">
          <div className="flex flex-col lg:flex-row items-center gap-20">
            <div className="lg:w-1/2">
              <Badge variant="secondary" className="mb-6 bg-emerald-500/10 text-emerald-400 border-emerald-500/20 px-4 py-1">Process</Badge>
              <h2 className="font-display text-5xl md:text-6xl font-bold mb-10 leading-tight">
                Three steps to <br/>
                <span className="text-emerald-400">unrivaled safety</span>
              </h2>
              <div className="space-y-10">
                {[
                  {
                    step: "01",
                    title: "One-Click Activation",
                    desc: "Quick sign-in with your email. No complex setup required."
                  },
                  {
                    step: "02",
                    title: "Deploy Guardians",
                    desc: "Share your secure tracking code with trusted friends or family."
                  },
                  {
                    step: "03",
                    title: "Real-time Monitoring",
                    desc: "Your location and safety status are tracked 24/7 globally."
                  }
                ].map((item, idx) => (
                  <div key={idx} className="flex gap-6">
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-white shadow-lg shadow-emerald-500/30">
                      {item.step}
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-white mb-2">{item.title}</h4>
                      <p className="text-slate-400 text-lg">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:w-1/2 relative">
              <div className="relative z-10 glass-premium rounded-[2rem] p-4 border border-white/10 shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=1000" 
                  alt="Safety Tracking" 
                  className="rounded-[1.5rem] w-full aspect-video object-cover grayscale opacity-80"
                />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center animate-pulse cursor-pointer shadow-2xl shadow-emerald-500/50">
                  <Shield className="h-10 w-10 text-white" />
                </div>
              </div>
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/20 rounded-full blur-3xl animate-float" />
              <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-40 relative z-30">
        <div className="container mx-auto px-6">
          <div className="relative glass-premium rounded-[3rem] p-12 md:p-24 text-center overflow-hidden border border-white/10">
            <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-[100px] -mr-48 -mt-48" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px] -ml-48 -mb-48" />
            
            <div className="relative z-10">
              <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mx-auto mb-10 border border-emerald-500/20 animate-float">
                <Heart className="h-10 w-10 text-emerald-400 fill-emerald-400/20" />
              </div>
              <h2 className="font-display text-4xl sm:text-5xl md:text-7xl font-bold mb-8 tracking-tighter">
                Explore the world, <br/>
                <span className="text-emerald-400 italic">we've got you.</span>
              </h2>
              <p className="text-slate-400 text-xl md:text-2xl max-w-2xl mx-auto mb-12 leading-relaxed">
                Join thousands of solo travelers and adventurers who trust Tour Guardian for their safety.
              </p>
              <Link to="/login" className="inline-block w-full sm:w-auto">
                <Button size="xl" className="w-full sm:w-auto h-14 sm:h-16 px-6 sm:px-12 text-base sm:text-xl bg-emerald-500 hover:bg-emerald-600 text-white shadow-2xl shadow-emerald-500/40 rounded-full group whitespace-normal sm:whitespace-nowrap">
                  Secure Your Account Now
                  <ArrowRight className="ml-3 h-5 w-5 sm:h-6 sm:w-6 group-hover:translate-x-1 transition-transform shrink-0" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 border-t border-white/5 relative z-30 bg-[#020617]">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-10">
            <div className="flex items-center gap-3">
              <Shield className="h-8 w-8 text-emerald-400" />
              <span className="font-display text-2xl font-bold tracking-tight">
                Tour<span className="text-emerald-400">Guardian</span>
              </span>
            </div>
            
            <div className="flex gap-10 text-slate-400 font-medium">
              <a href="#" className="hover:text-emerald-400 transition-colors">Privacy</a>
              <a href="#" className="hover:text-emerald-400 transition-colors">Terms</a>
              <a href="#" className="hover:text-emerald-400 transition-colors">Support</a>
              <a href="#" className="hover:text-emerald-400 transition-colors">API</a>
            </div>

            <div className="text-slate-500 text-sm">
              © {new Date().getFullYear()} Tour Guardian. Crafted for safety.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
