import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { authApi } from "@/lib/api";
import { toast } from "sonner";
import { Shield, Mail, KeyRound, UserPlus, ArrowLeft, ArrowRight, Loader2 } from "lucide-react";

type Step = "email" | "otp";

export default function LoginPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [ecEmail, setEcEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email");
      return;
    }
    if (!ecEmail) {
      toast.error("Please enter your emergency contact email");
      return;
    }

    setLoading(true);
    try {
      await authApi.sendOtp(email);
      toast.success("OTP sent to your email!", {
        description: "Check your inbox (or use 123456 for demo)",
      });
      setStep("otp");
    } catch (err: any) {
      toast.error("Failed to send OTP", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) {
      toast.error("Please enter the OTP");
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.verifyOtp(email, otp, ecEmail);
      setUser(data.user);
      toast.success("Welcome to Tour Guardian!", {
        description: "You're now protected. Stay safe! 🛡️",
      });
      navigate("/dashboard");
    } catch (err: any) {
      toast.error("Verification failed", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
      {/* Background effects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/8 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-500/8 rounded-full blur-[100px]" />

      <div className="w-full max-w-md relative z-10">
        {/* Back link */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        <Card className="glass border-slate-800">
          <CardHeader className="text-center pb-2">
            <div className="flex justify-center mb-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <Shield className="h-8 w-8 text-emerald-400" />
                </div>
              </div>
            </div>
            <CardTitle className="font-display text-2xl">
              {step === "email" ? "Welcome Back" : "Enter Verification Code"}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {step === "email"
                ? "Sign in or create your Tour Guardian account"
                : `We sent a 6-digit code to ${email}`}
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6">
            {step === "email" ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm text-muted-foreground">
                    <Mail className="inline h-3.5 w-3.5 mr-1.5 mb-0.5" />
                    Your Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="traveler@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-slate-900/50 border-slate-700 focus:border-emerald-500 h-11"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ecEmail" className="text-sm text-muted-foreground">
                    <UserPlus className="inline h-3.5 w-3.5 mr-1.5 mb-0.5" />
                    Emergency Contact Email
                  </Label>
                  <Input
                    id="ecEmail"
                    type="email"
                    placeholder="guardian@example.com"
                    value={ecEmail}
                    onChange={(e) => setEcEmail(e.target.value)}
                    className="bg-slate-900/50 border-slate-700 focus:border-emerald-500 h-11"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    They'll receive your guardian code to track your safety.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Mail className="h-4 w-4 mr-2" />
                  )}
                  Send Verification Code
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="otp" className="text-sm text-muted-foreground">
                    <KeyRound className="inline h-3.5 w-3.5 mr-1.5 mb-0.5" />
                    One-Time Passcode
                  </Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="bg-slate-900/50 border-slate-700 focus:border-emerald-500 h-11 text-center text-2xl tracking-[0.5em] font-mono"
                    maxLength={6}
                    required
                  />
                  <p className="text-xs text-muted-foreground text-center">
                    💡 Demo tip: Use <span className="text-emerald-400 font-mono">123456</span> if you didn't receive the email
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <ArrowRight className="h-4 w-4 mr-2" />
                  )}
                  Verify & Continue
                </Button>

                <Separator className="bg-slate-800" />

                <button
                  type="button"
                  onClick={() => { setStep("email"); setOtp(""); }}
                  className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Use a different email
                </button>
              </form>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          By continuing, you agree to Tour Guardian's Terms of Service.
        </p>
      </div>
    </div>
  );
}
