"use client";

import { signIn } from "next-auth/react";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [loadingRole, setLoadingRole] = useState<string | null>(null);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError("");
        setLoading(true);

        const res = await signIn("credentials", {
            redirect: false,
            email,
            password,
        });

        setLoading(false);

        if (res?.error) {
            setError("Invalid credentials. Please try again.");
        } else {
            router.push("/dashboard");
        }
    }

    async function quickLogin(role: "patient" | "clinician") {
        setLoadingRole(role);
        setError("");
        const demoEmail = role === "clinician" ? "clinician@zyntra.com" : "demo@zyntra.com";
        const res = await signIn("credentials", {
            redirect: false,
            email: demoEmail,
            password: "hackathon-demo",
        });
        setLoadingRole(null);
        if (res?.error) {
            setError("Demo login failed. Try manual credentials.");
        } else {
            router.push("/dashboard");
        }
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-zyntra-navy px-4 py-8 font-sans relative overflow-hidden">
            {/* Background gradient orbs */}
            <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-zyntra-teal/10 blur-3xl pointer-events-none" />
            <div className="absolute bottom-[-15%] right-[-5%] w-[400px] h-[400px] rounded-full bg-zyntra-green/5 blur-3xl pointer-events-none" />
            
            {/* Logo Section */}
            <div className="text-center mb-6 sm:mb-8 relative z-10">
                <div className="flex items-center justify-center gap-3 mb-3">
                    <img src="/zyntra-logo.svg" alt="Zyntra" className="h-8 sm:h-10 w-auto" />
                </div>
                <p className="text-slate-400 text-xs sm:text-sm tracking-wide">Predictive metabolic intelligence for diabetes care.</p>
            </div>

            {/* Login Card */}
            <div className="bg-white rounded-[1.5rem] sm:rounded-[2rem] p-6 sm:p-10 w-full max-w-md shadow-2xl relative z-10">
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 mb-1 sm:mb-2">Welcome back</h2>
                <p className="text-slate-600 text-sm sm:text-base mb-6 sm:mb-8">Please enter your details to continue.</p>

                <form onSubmit={handleSubmit} className="space-y-6">
                    
                    {/* Email Input */}
                    <div className="relative">
                        <label 
                            htmlFor="email" 
                            className="absolute -top-2.5 left-4 bg-white px-1 text-xs font-bold text-slate-900"
                        >
                            Email Address
                        </label>
                        <input
                            id="email"
                            type="email"
                            placeholder="name@clinical.com"
                            className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:outline-none focus:border-zyntra-navy focus:ring-2 focus:ring-zyntra-navy/10 transition-all text-slate-900"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    {/* Password Input */}
                    <div className="relative">
                        <label 
                            htmlFor="password" 
                            className="absolute -top-2.5 left-4 bg-white px-1 text-xs font-bold text-slate-900"
                        >
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            placeholder="••••••••"
                            className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:outline-none focus:border-zyntra-navy focus:ring-2 focus:ring-zyntra-navy/10 transition-all text-slate-900"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && <p className="text-red-500 text-sm text-center font-medium">{error}</p>}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-zyntra-teal hover:bg-zyntra-teal-hover text-zyntra-green font-bold text-lg py-3.5 rounded-xl transition-all mt-2 active:scale-[0.98]"
                    >
                        {loading ? "Signing in..." : "Sign in"}
                    </button>
                    
                    {/* Divider */}
                    <div className="relative flex items-center justify-center my-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-slate-200"></div>
                        </div>
                        <div className="relative bg-white px-4">
                            <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                                Hackathon Demo
                            </span>
                        </div>
                    </div>

                    {/* Quick Demo Buttons */}
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => quickLogin("patient")}
                            disabled={loadingRole !== null}
                            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 transition-all text-sm font-bold text-slate-700 active:scale-[0.97]"
                        >
                            <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            {loadingRole === "patient" ? "Loading..." : "Patient View"}
                        </button>
                        <button
                            type="button"
                            onClick={() => quickLogin("clinician")}
                            disabled={loadingRole !== null}
                            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-slate-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-sm font-bold text-slate-700 active:scale-[0.97]"
                        >
                            <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                            {loadingRole === "clinician" ? "Loading..." : "Clinician View"}
                        </button>
                    </div>
                </form>
            </div>

            {/* Footer */}
            <div className="mt-6 sm:absolute sm:bottom-8 flex items-center gap-2 text-slate-500 text-[10px] sm:text-xs font-bold tracking-widest uppercase text-center">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 1.944A11.954 11.954 0 012.166 5C2.056 5.649 2 6.319 2 7c0 5.225 3.34 9.67 8 11.317C14.66 16.67 18 12.225 18 7c0-.682-.057-1.35-.166-2.001A11.954 11.954 0 0110 1.944zM11 14a1 1 0 11-2 0 1 1 0 012 0zm0-7a1 1 0 10-2 0v3a1 1 0 102 0V7z" clipRule="evenodd" />
                </svg>
                HSIL Harvard Hackathon 2026 — Madrid Hub
            </div>
        </div>
    );
}
