import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { GoogleLogin } from "@react-oauth/google";
import toast from "react-hot-toast";
import {
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  Bell,
  TrendingUp,
  ChevronRight,
  MessageSquare,
  Zap,
  Users,
  Cloud,
} from "lucide-react";

// ─── Left panel carousel slides ──────────────────────────────────────────────
const SLIDES = [
  {
    tag: "NEW FEATURE",
    tagColor: "bg-emerald-400/20 text-emerald-300 border border-emerald-400/30",
    icon: Zap,
    iconBg: "bg-emerald-400/20",
    iconColor: "text-emerald-300",
    headline: "Real-Time Collaboration",
    highlight: "Draw Together",
    body: "Invite your team and draw on the same canvas simultaneously. Every stroke syncs instantly across all connected devices.",
  },
  {
    tag: "TEAM TOOLS",
    tagColor: "bg-violet-400/20 text-violet-300 border border-violet-400/30",
    icon: Users,
    iconBg: "bg-violet-400/20",
    iconColor: "text-violet-300",
    headline: "Live Chat & Video",
    highlight: "Stay Connected",
    body: "Built-in chat and video calls keep your team connected without switching apps. Discuss ideas while you draw.",
  },
  {
    tag: "SMART TOOLS",
    tagColor: "bg-amber-400/20 text-amber-300 border border-amber-400/30",
    icon: MessageSquare,
    iconBg: "bg-amber-400/20",
    iconColor: "text-amber-300",
    headline: "Shape Recognition",
    highlight: "Work Smarter",
    body: "Sketch rough shapes and watch them snap into perfect circles, rectangles, and arrows automatically.",
  },
  {
    tag: "CLOUD SYNC",
    tagColor: "bg-sky-400/20 text-sky-300 border border-sky-400/30",
    icon: Cloud,
    iconBg: "bg-sky-400/20",
    iconColor: "text-sky-300",
    headline: "Google Drive Integration",
    highlight: "Save Everywhere",
    body: "Auto-save your boards to Google Drive. Access and share your work from any device, anytime.",
  },
];

const STATS = [
  { value: "10K+", label: "Active Users" },
  { value: "50K+", label: "Boards Created" },
  { value: "4.9★", label: "Avg Rating" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (!email || !password) {
        throw new Error("Please enter both email and password");
      }
      await login(email, password);
      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Login failed. Please check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    if (error) setError("");
    if (e.target.name === "email") setEmail(e.target.value);
    if (e.target.name === "password") setPassword(e.target.value);
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    setGoogleLoading(true);
    try {
      await loginWithGoogle(credentialResponse.credential);
      toast.success("Welcome!");
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Google sign-in failed. Please try again.",
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google sign-in was cancelled or failed.");
  };

  const slide = SLIDES[activeSlide];

  return (
    <div className="min-h-screen bg-[#f0f4ff] flex">
      {/* ── Left Side ── */}
      <div className="hidden lg:flex lg:w-[45%] bg-[#1c4ed8] flex-col justify-between relative overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-white/5 rounded-full" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-white/5 rounded-full" />
        <div className="absolute top-1/3 right-0 w-64 h-64 bg-white/3 rounded-full" />

        {/* Logo bar */}
        <div className="relative z-10 px-12 pt-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
              <LayoutDashboard className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">
              Whiteboard
            </span>
            <span className="ml-2 text-[10px] font-semibold uppercase tracking-widest text-blue-300 bg-white/10 px-2 py-0.5 rounded-full border border-white/15">
              Collaboration
            </span>
          </div>
        </div>

        {/* Carousel */}
        <div className="relative z-10 px-12 flex-1 flex flex-col justify-center">
          <div className="relative min-h-64">
            {/* Current slide content */}
            <div
              className="transition-all duration-700 absolute inset-0"
              style={{
                opacity: activeSlide !== undefined ? 1 : 0,
                transform:
                  activeSlide !== undefined
                    ? "translateY(0)"
                    : "translateY(16px)",
              }}
            >
              {/* Tag */}
              <span
                className={`inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest px-3 py-1 rounded-full mb-5 ${slide.tagColor}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {slide.tag}
              </span>

              {/* Icon + headline */}
              <div className="flex items-start gap-4 mb-4">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${slide.iconBg}`}
                >
                  <slide.icon className={`w-6 h-6 ${slide.iconColor}`} />
                </div>
                <div>
                  <p className="text-blue-200 text-xs font-medium mb-0.5">
                    {slide.headline}
                  </p>
                  <h2 className="text-3xl font-bold text-white leading-tight">
                    {slide.highlight}
                  </h2>
                </div>
              </div>

              {/* Body */}
              <p className="text-blue-200 text-sm leading-relaxed max-w-sm">
                {slide.body}
              </p>
            </div>
          </div>

          {/* Dots */}
          <div className="flex items-center gap-2 mt-8">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveSlide(i)}
                className={`rounded-full transition-all duration-300 ${
                  i === activeSlide
                    ? "w-6 h-2 bg-white"
                    : "w-2 h-2 bg-white/30 hover:bg-white/50"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Bottom stats strip */}
        <div className="relative z-10 px-12 pb-10">
          <div className="border-t border-white/10 pt-6 grid grid-cols-3 gap-4">
            {STATS.map(({ value, label }) => (
              <div key={label}>
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-blue-300 text-xs mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right Side ── */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 overflow-y-auto">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-2 justify-center mb-8">
            <div className="w-10 h-10 bg-[#1c4ed8] rounded-xl flex items-center justify-center">
              <LayoutDashboard className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900">Whiteboard</span>
          </div>

          {/* What's New banner */}
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className="flex items-center gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-3 mb-6 hover:border-[#1c4ed8]/30 hover:bg-blue-50/30 transition-all group"
          >
            <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[#1c4ed8]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#1c4ed8] mb-0.5">
                What&apos;s New
              </p>
              <p className="text-xs text-slate-500 truncate">
                Real-time video calls, shape snap, &amp; instant sync — now live
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#1c4ed8] shrink-0 transition-colors" />
          </a>

          {/* Header */}
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-slate-900 mb-1">
              Welcome back
            </h1>
            <p className="text-slate-500 text-sm">
              Sign in to access your whiteboard
            </p>
          </div>

          {/* Navigation to Signup */}
          <Link
            to="/register"
            className="inline-flex items-center gap-2 mb-6 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl text-emerald-700 hover:text-emerald-800 text-xs font-semibold transition-all"
          >
            <span>✨ New here? Create an account</span>
            <ArrowRight className="w-3 h-3" />
          </Link>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Email Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  name="email"
                  value={email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  required
                  autoFocus
                  className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-10 pr-4 text-slate-900 placeholder-slate-400 focus:border-[#1c4ed8]/40 focus:ring-2 focus:ring-[#1c4ed8]/10 outline-none transition-all text-sm"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="#"
                  className="text-xs font-medium text-[#1c4ed8] hover:text-[#1e40af] transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  required
                  className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-10 pr-11 text-slate-900 placeholder-slate-400 focus:border-[#1c4ed8]/40 focus:ring-2 focus:ring-[#1c4ed8]/10 outline-none transition-all text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Security trust badge */}
            <div className="bg-blue-50/60 border border-blue-100 rounded-2xl px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 bg-[#1c4ed8] rounded-xl flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-slate-800">
                  Secured Platform
                </p>
                <p className="text-[11px] text-slate-500 leading-snug">
                  JWT auth • Rate limited • Redis-backed sessions
                </p>
              </div>
              <div className="flex flex-col items-end gap-0.5 shrink-0">
                <div className="flex gap-0.5">
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-[#1c4ed8]"
                    />
                  ))}
                </div>
                <p className="text-[9px] font-bold text-[#1c4ed8] tracking-widest">
                  VERIFIED
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1c4ed8] hover:bg-[#1e40af] text-white font-semibold py-3 rounded-2xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-blue-200"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">
              or continue with
            </span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Google Sign-In */}
          <div className="flex justify-center">
            {googleLoading ? (
              <div className="w-full h-12 bg-white/60 backdrop-blur-md border border-white/40 rounded-2xl shadow-sm flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
                <span className="text-sm text-slate-500">
                  Signing in with Google...
                </span>
              </div>
            ) : (
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                width="380"
                theme="outline"
                size="large"
                text="signin_with"
                shape="rectangular"
              />
            )}
          </div>

          {/* Quick links row */}
          <div className="grid grid-cols-3 gap-2 mt-5">
            {[
              { icon: Bell, label: "Updates", href: "#" },
              { icon: TrendingUp, label: "Features", href: "#" },
              { icon: MessageSquare, label: "Help", href: "#" },
            ].map(({ icon: Icon, label, href }) => (
              <a
                key={label}
                href={href}
                onClick={(e) => e.preventDefault()}
                className="flex flex-col items-center gap-1.5 py-3 bg-white border border-slate-200 rounded-xl hover:border-[#1c4ed8]/30 hover:bg-blue-50/20 transition-all group"
              >
                <Icon className="w-4 h-4 text-slate-400 group-hover:text-[#1c4ed8] transition-colors" />
                <span className="text-[11px] font-medium text-slate-500 group-hover:text-[#1c4ed8] transition-colors">
                  {label}
                </span>
              </a>
            ))}
          </div>

          {/* Footer */}
          <p className="text-center text-slate-400 text-xs mt-6">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="text-[#1c4ed8] hover:underline">
              Create one free
            </Link>
            {" · "}
            <a href="#" className="text-[#1c4ed8] hover:underline">
              Terms
            </a>
            {" · "}
            <a href="#" className="text-[#1c4ed8] hover:underline">
              Privacy
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
