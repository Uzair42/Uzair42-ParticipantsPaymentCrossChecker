import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { getParticipantSession } from "@/lib/participant-session";
import { useLocation } from "wouter";
import { ArrowRight, CalendarDays, CheckCircle2, MapPin, ShieldCheck, Sparkles, Ticket, Users } from "lucide-react";

function formatDateTime(value?: string) {
  if (!value) return "To be announced";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function Home() {
  const [, navigate] = useLocation();
  const participantSession = getParticipantSession();
  const eventSettingsQuery = trpc.admin.getEventSettings.useQuery();
  const settings = eventSettingsQuery.data?.settings;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a_0%,transparent_22%),linear-gradient(180deg,#f6efe1_0%,#f8fafc_35%,#eefbf4_100%)] text-slate-900">
      <header className="sticky top-0 z-50 border-b border-white/40 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#173f31] text-white shadow-lg">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-800">Bicho Gang 7.0</p>
              <p className="text-lg font-black uppercase tracking-[0.08em]">Murray College Pass Desk</p>
            </div>
          </div>
          <div className="rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
             MK20:MA21:HA34:HH37:MU42:AR45:MD49 
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <div className="mb-5 inline-flex items-center rounded-full border border-amber-300 bg-amber-100/80 px-4 py-1 text-xs font-bold uppercase tracking-[0.24em] text-amber-900">
              Fast registration • QR cards • Downloadable passes
            </div>
            <h1 className="max-w-3xl text-5xl font-black uppercase leading-[0.95] tracking-[0.06em] sm:text-6xl">
              Register once. Submit proof. Carry your event pass.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              Students can register in seconds, reopen their dashboard later, and download a verified invitation card in both image and PDF after approval.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Button
                onClick={() => navigate("/register")}
                className="h-14 rounded-2xl bg-[#173f31] px-8 text-base font-semibold text-white hover:bg-[#0f2b21]"
              >
                Start registration
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button
                onClick={() => navigate(participantSession ? "/dashboard" : "/participant-login")}
                variant="outline"
                className="h-14 rounded-2xl border-2 border-slate-300 bg-white px-8 text-base font-semibold"
              >
                {participantSession ? "Continue your dashboard" : "Open existing dashboard"}
              </Button>
              <Button
                onClick={() => navigate("/verify-pass")}
                variant="outline"
                className="h-14 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-8 text-base font-semibold text-emerald-900"
              >
                Verify QR pass
              </Button>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-white/60 bg-white/75 p-5 shadow-lg backdrop-blur">
                <Users className="h-7 w-7 text-blue-600" />
                <p className="mt-4 text-sm font-black uppercase tracking-[0.18em]">Student profile</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">Collect participant details clearly with no password wall.</p>
              </div>
              <div className="rounded-3xl border border-white/60 bg-white/75 p-5 shadow-lg backdrop-blur">
                <CheckCircle2 className="h-7 w-7 text-green-600" />
                <p className="mt-4 text-sm font-black uppercase tracking-[0.18em]">Payment review</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">Admins verify submitted proofs before enabling entry.</p>
              </div>
              <div className="rounded-3xl border border-white/60 bg-white/75 p-5 shadow-lg backdrop-blur">
                <ShieldCheck className="h-7 w-7 text-amber-600" />
                <p className="mt-4 text-sm font-black uppercase tracking-[0.18em]">QR invitation</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">Approved participants download branded passes in PNG or PDF.</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <Card className="overflow-hidden border-0 bg-[linear-gradient(135deg,#10261c_0%,#1c5b43_52%,#c0841c_100%)] text-white shadow-[0_24px_80px_rgba(20,37,28,0.25)]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl font-black uppercase tracking-[0.12em]">
                  <Sparkles className="h-5 w-5 text-amber-200" />
                  Live event
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-100/80">Title</p>
                  <h2 className="mt-2 text-3xl font-black uppercase tracking-[0.05em]">
                    {settings?.eventTitle || "Awaiting admin setup"}
                  </h2>
                  {settings?.eventSubtitle ? <p className="mt-2 text-sm text-emerald-50/85">{settings.eventSubtitle}</p> : null}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                    <div className="flex items-center gap-2 text-amber-100">
                      <CalendarDays className="h-4 w-4" />
                      <span className="text-xs font-bold uppercase tracking-[0.18em]">Schedule</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold">{formatDateTime(settings?.eventDate)}</p>
                    <p className="mt-1 text-xs text-white/70">{formatDateTime(settings?.eventTime)}</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                    <div className="flex items-center gap-2 text-amber-100">
                      <MapPin className="h-4 w-4" />
                      <span className="text-xs font-bold uppercase tracking-[0.18em]">Venue</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold">{settings?.venue || "To be announced"}</p>
                  </div>
                </div>
                <div className="rounded-2xl bg-black/15 p-4 text-sm text-emerald-50/90">
                  {settings?.instructions || "Register now and check back after payment approval to download your final QR invitation card."}
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-white/80 shadow-xl backdrop-blur">
              <CardHeader>
                <CardTitle className="text-lg font-black uppercase tracking-[0.1em]">How it works</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">1. Register</p>
                  <p className="mt-2 text-sm text-slate-600">Enter your profile details and create your participant record.</p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">2. Submit payment</p>
                  <p className="mt-2 text-sm text-slate-600">Upload proof once you have completed the payment.</p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">3. Download pass</p>
                  <p className="mt-2 text-sm text-slate-600">After approval, your card becomes available in image and PDF format.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <footer className="border-t border-white/40 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#173f31] text-white">
            <Ticket className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-800">Bicho Gang 7.0</p>
            <p className="text-sm font-black uppercase tracking-[0.08em]">Murray College Pass Desk</p>
          </div>
        </div>
        <div className="text-center sm:text-right">
          <p className="text-xs text-slate-600">© 2026 Bicho Gang. All rights reserved.</p>
          <p className="mt-1 text-xs text-slate-500"> MK20:MA21:HA34:HH37:MU42:AR45:MD49  </p>
        </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
