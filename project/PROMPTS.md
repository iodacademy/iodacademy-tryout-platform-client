I have a dummy React file attached (#file:TOKopdes.jsx or #editor).
This is a single-file prototype of a client-side web app for an online
tryout platform called "TryoutIn" by Ioda Academy.

Please refactor this into a proper Next.js 14 (App Router) project structure.

TECH STACK:

Next.js 14 (App Router)
TypeScript
Tailwind CSS
Zustand (exam state management)
Firebase Firestore (replace dummy data later — for now keep dummy data)
NextAuth.js v5 with Google SSO (replace custom login later)
CURRENT FILE STRUCTURE (all in one file):

QUESTIONS: dummy data for TWK, TIU, TKP questions
SUBTEST_INFO: subtest metadata (passing scores, colors)
INITIAL_TRYOUTS: dummy tryout list
App: main component with state-based routing (activeView)
LoginScreen: custom form login (NIK, name, unit) — will be replaced with Google SSO later
Sidebar: desktop navigation
KompetisiView: national competition/event listing page
MandiriView: package/paywall page (Silver, Gold, Diamond)
PaketSayaView: user dashboard with chart + tryout list
ExamScreen: CAT BKN-style exam engine (intro phase + exam phase)
ExamResult: exam result page
PageHeader, StatCard: shared UI components
TARGET FOLDER STRUCTURE:

src/
├── app/
│ ├── page.tsx ← Landing page (from MandiriView packages section)
│ ├── dashboard/
│ │ └── page.tsx ← PaketSayaView
│ └── app/
│ ├── kompetisi/
│ │ └── page.tsx ← KompetisiView
│ ├── tryout/
│ │ └── [tryoutId]/
│ │ ├── intro/page.tsx ← ExamScreen phase=intro
│ │ ├── exam/page.tsx ← ExamScreen phase=exam
│ │ └── result/page.tsx ← ExamResult
│ └── my-packages/
│ └── page.tsx ← PaketSayaView tryout list only
│
├── components/
│ ├── layout/
│ │ ├── Sidebar.tsx ← Sidebar component
│ │ ├── BottomNav.tsx ← NEW: mobile bottom navigation
│ │ └── AppShell.tsx ← NEW: wrapper (Sidebar on desktop, BottomNav on mobile)
│ ├── exam/
│ │ ├── ExamIntro.tsx ← ExamScreen intro phase UI
│ │ ├── ExamEngine.tsx ← ExamScreen exam phase UI
│ │ ├── SubtestTabs.tsx ← Subtest tabs + timer header
│ │ ├── QuestionNavigator.tsx ← Grid question navigator (sticky bottom mobile)
│ │ └── SubmitDialog.tsx ← Submit confirmation dialog
│ ├── tryout/
│ │ ├── TryoutCard.tsx ← Single tryout card
│ │ └── TryoutList.tsx ← List of tryout cards
│ ├── packages/
│ │ ├── PackageCard.tsx ← PackageCard component
│ │ └── CompetitionCard.tsx ← CompetitionCard component
│ └── ui/
│ ├── PageHeader.tsx ← PageHeader shared component
│ └── StatCard.tsx ← StatCard shared component
│
├── lib/
│ └── utils/
│ └── scoring.ts ← Extract scoring logic from handleSubmit in ExamScreen
│
├── store/
│ └── examStore.ts ← Zustand store for: answers, flagged, timeLeft,
│ currentSubtest, currentQuestion, phase
│
└── data/
└── dummy.ts ← Move QUESTIONS, SUBTEST_INFO, INITIAL_TRYOUTS here

ROUTING CHANGES:
Current (state-based): Target (URL-based):
activeView = 'kompetisi' → /app/kompetisi
activeView = 'mandiri' → / (landing page)
activeView = 'paket' → /dashboard
exam phase = 'intro' → /app/tryout/[tryoutId]/intro
exam phase = 'exam' → /app/tryout/[tryoutId]/exam
examResult → /app/tryout/[tryoutId]/result

SPECIFIC INSTRUCTIONS:

data/dummy.ts

Move QUESTIONS, SUBTEST_INFO, INITIAL_TRYOUTS here
Add proper TypeScript interfaces for each
store/examStore.ts (Zustand)

State: answers, flagged, timeLeft, currentSubtest, currentQuestion, phase
Actions: selectAnswer, toggleFlag, goNext, goPrev, setPhase, resetExam
Move all exam state from ExamScreen useState into this store
lib/utils/scoring.ts

Extract handleSubmit scoring logic from ExamScreen
Export function: calculateScore(answers, questions, subtestInfo) → SubtestResults
components/layout/AppShell.tsx

Desktop (lg+): show Sidebar on left
Mobile (<lg): hide Sidebar, show BottomNav at bottom
BottomNav items: Kompetisi, Tryout Mandiri, Paket Saya (same as Sidebar navItems)
Keep ALL existing UI/styling exactly as-is — do not redesign anything

Same Tailwind classes
Same colors (blue-700, slate, etc.)
Same fonts (Plus Jakarta Sans)
For login: keep LoginScreen as-is for now in a separate component
src/components/auth/LoginScreen.tsx
We will replace it with NextAuth Google SSO later

For data: keep all dummy data for now
We will replace with Firestore fetches later

Each page should use 'use client' directive since they rely on state

Please generate all files one by one, starting with:

data/dummy.ts
store/examStore.ts
lib/utils/scoring.ts
components/ui/PageHeader.tsx and StatCard.tsx
components/layout/Sidebar.tsx, BottomNav.tsx, AppShell.tsx
Then the rest of components and pages
For each file, show the complete file content.


I’m scanning the generated UI files for brand mismatches first so I can make a targeted pass instead of randomly restyling the app.

I found the brand drift mostly in the UI-heavy files: shared primitives, layout, cards/lists, and the exam/result surfaces. I’m reading those files now so I can normalize weights, semantic colors, button shadows, and navigator states without touching the logic files.

I’ve isolated the first set of drift: shared headers/stats, navigation, and the package/competition cards. Next I’m reading the list, dashboard, and exam/result files so I can normalize the rest in one consistent pass.

I’ve got enough context to start the first concrete pass. I’m beginning with the shared UI/layout and package/list surfaces because they define most of the inconsistent weights and button styles.

The first pass is in. I’m validating those six files now, then I’ll move to the tryout list and exam surfaces with the same brand rules.

The shared primitives and layout pass is clean. I’m reading the remaining page and exam files now so I can finish the typography/color normalization and the navigator state fix.

Files that still need brand updates: src/components/auth/LoginScreen.tsx, src/components/tryout/TryoutCard.tsx, src/components/tryout/TryoutList.tsx, src/components/exam/SubmitDialog.tsx, src/components/exam/SubtestTabs.tsx, src/components/exam/QuestionNavigator.tsx, src/components/exam/ExamIntro.tsx, src/components/exam/ExamEngine.tsx, src/app/page.tsx, src/app/dashboard/page.tsx, src/app/app/kompetisi/page.tsx, and src/app/app/tryout/[tryoutId]/result/page.tsx. I’m taking the next pass through the list/card and exam components first, because that’s where most of the semantic color and navigator-state mismatches are.

The second pass is applied. I’m validating these files now, then I’ll finish with the login screen, landing/dashboard pages, exam engine, and result screen.

I’m on the last pass now: login, landing/dashboard, the exam engine, and the result page. This should clear the remaining font-extrabold, bg-blue-600, text-slate-600, and shadow inconsistencies.

The last code pass is in. I’m validating the touched files first, then I’ll do one repo-wide grep to catch any leftover guideline violations like font-extrabold, bg-blue-600, or shadow-lg.

There are only a few leftovers now: three fallback pages still use text-slate-600, and I want one quick semantic-color cleanup for the remaining amber-50/emerald-50 status surfaces before I do the final build check.

I found one last semantic-color mismatch set: a few amber/emerald surfaces are still using the older -50/-700 palette, and the tryout fallback pages still use text-slate-600. I’m normalizing those before the final validation run.

The semantic cleanup is applied. I’m doing the final checks now: diagnostics on the last touched files, one repo-wide grep for leftover style violations, and then a full typecheck to confirm nothing regressed.

The grep only shows allowed semantic emerald-500 and amber-500 usages now. I’m running a full typecheck and build as the last step so this brand pass is verified across the whole app.

I updated the generated UI files to match the brand guide and verified the app still typechecks and builds cleanly.

I updated the files that needed brand alignment and left the logic-only files alone.

Files changed:

src/components/ui/PageHeader.tsx
src/components/ui/StatCard.tsx
src/components/layout/Sidebar.tsx
src/components/layout/BottomNav.tsx
src/components/packages/PackageCard.tsx
src/components/packages/CompetitionCard.tsx
src/components/auth/LoginScreen.tsx
src/components/tryout/TryoutCard.tsx
src/components/tryout/TryoutList.tsx
src/components/exam/SubmitDialog.tsx
src/components/exam/SubtestTabs.tsx
src/components/exam/QuestionNavigator.tsx
src/components/exam/ExamIntro.tsx
src/components/exam/ExamEngine.tsx
src/app/page.tsx
src/app/dashboard/page.tsx
src/app/app/kompetisi/page.tsx
src/app/app/tryout/[tryoutId]/result/page.tsx
src/app/app/tryout/[tryoutId]/intro/page.tsx
src/app/app/tryout/[tryoutId]/exam/page.tsx
What changed:

Normalized typography to the requested weights: bold for titles and CTAs, semibold for secondary actions, medium for labels/navigation, normal for paragraphs/descriptions.
Standardized primary actions and active navigation to blue-700 and blue-800 hover, and aligned card surfaces to white with slate-200 borders.
Cleaned up slate text usage so titles use slate-900, body text uses slate-700, labels/descriptions use slate-500, and icon/placeholder tones use slate-400.
Updated semantic success and warning colors to the emerald-500/600 and amber-500/600 palette with 100-level backgrounds.
Fixed the exam navigator states so unanswered is slate, answered is emerald, flagged is amber, and current is blue-700 with white text.
Replaced oversized button/card shadows with the requested shadow-md treatment, and added backdrop-blur-sm where the premium gradient areas needed it.
Validation:

Typecheck passed.
Next production build passed.
If you want, the next useful step is to extract these brand tokens into a shared theme layer so future components stop drifting from the guideline.