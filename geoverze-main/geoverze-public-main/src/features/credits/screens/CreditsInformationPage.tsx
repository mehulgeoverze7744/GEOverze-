import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Coins } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CREDIT_RULES } from "@/features/progression/data/credits";
import { useStoreCreditsState } from "@/features/store/lib/useStoreCredits";

import {
  CREDITS_EARNING_METHODS,
  CREDITS_FAQ,
  CREDITS_FAIR_PLAY,
  CREDITS_PAGE_TAGLINE,
  CREDITS_USAGE_POINTS,
} from "../data/creditsInformationContent";

import "../styles/credits-information.css";

export function CreditsInformationPage() {
  const router = useRouter();
  const { balance, signedIn, authReady } = useStoreCreditsState();

  return (
    <div id="gvrze-credits-info" className="min-h-[60vh]">
      <div className="credits-info-shell">
        <button
          type="button"
          className="credits-info-back"
          onClick={() => {
            if (typeof window !== "undefined" && window.history.length > 1) {
              router.history.back();
            } else {
              void router.navigate({ to: "/gstore" });
            }
          }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back
        </button>

        <p className="credits-info-eyebrow">GVRZE Credits</p>
        <h1 className="credits-info-title">GVRZE Credits</h1>
        <p className="credits-info-subtitle">{CREDITS_PAGE_TAGLINE}</p>

        <section className="credits-info-hero" aria-labelledby="credits-hero-heading">
          <h2 id="credits-hero-heading">Your Games. Your Rewards.</h2>
          <p>
            Every competitive session is an opportunity to grow your wallet. Play duels and
            multiplayer rooms, complete eligible quizzes, and spend credits across Gstore when
            products support them.
          </p>

          <div className="credits-info-balance-card">
            <div>
              <p className="credits-info-balance-label">Available balance</p>
              <p className="credits-info-balance-value">
                {!authReady ? (
                  "—"
                ) : !signedIn ? (
                  "Sign in to view"
                ) : balance === null ? (
                  "—"
                ) : (
                  balance.toLocaleString("en-IN")
                )}
              </p>
            </div>
            <div className="credits-info-token" aria-hidden>
              <Coins className="h-7 w-7" strokeWidth={1.8} />
            </div>
          </div>
        </section>

        <section className="credits-info-section" aria-labelledby="credits-earn-heading">
          <h2 id="credits-earn-heading">How to earn credits</h2>
          {CREDITS_EARNING_METHODS.map((method) => (
            <article
              key={method.id}
              className={
                method.status === "unavailable"
                  ? "credits-info-card credits-info-card--muted"
                  : "credits-info-card"
              }
            >
              <h3>{method.title}</h3>
              <p>{method.description}</p>
              {method.detail ? <p>{method.detail}</p> : null}
              {method.status === "unavailable" ? (
                <span className="credits-info-badge">Not a credit earn path today</span>
              ) : null}
            </article>
          ))}
        </section>

        <section className="credits-info-section" aria-labelledby="credits-rules-heading">
          <h2 id="credits-rules-heading">Credit earning rules</h2>
          <div className="credits-info-card">
            <ul className="credits-info-list">
              <li>
                PvP credits use a monthly opponent ledger:{" "}
                {CREDIT_RULES.map((r) => `${r.award} (${r.condition.toLowerCase()})`).join("; ")}.
              </li>
              <li>
                Multiplayer placement credits are granted at match settlement for 1st (+5), 2nd
                (+3), and 3rd (+2) — not for lower ranks.
              </li>
              <li>
                Solo quiz credits depend on the quiz set and your graded score when the server
                accepts your submitted attempt.
              </li>
              <li>Membership grants post as separate ledger entries when billing confirms a plan.</li>
              <li>
                Monthly tracking resets each calendar month for duel opponent tiers; your wallet
                total still follows rollover rules for unused credits.
              </li>
              <li>
                Abandoned or invalid sessions may not settle — rewards require a completed,
                server-validated outcome.
              </li>
              <li>
                Idempotent settlement reduces duplicate payouts for the same room or attempt.
              </li>
            </ul>
          </div>
        </section>

        <section className="credits-info-section" aria-labelledby="credits-use-heading">
          <h2 id="credits-use-heading">Where can you use credits?</h2>
          {CREDITS_USAGE_POINTS.map((point) => (
            <article key={point.id} className="credits-info-card">
              <h3>{point.title}</h3>
              <p>{point.description}</p>
            </article>
          ))}
        </section>

        <section className="credits-info-section" aria-labelledby="credits-fair-heading">
          <h2 id="credits-fair-heading">Important rules & fair play</h2>
          <div className="credits-info-card">
            <ul className="credits-info-list">
              {CREDITS_FAIR_PLAY.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <Link to="/terms-of-service" className="credits-info-cta">
              Read terms
            </Link>
          </div>
        </section>

        <section className="credits-info-section" aria-labelledby="credits-faq-heading">
          <h2 id="credits-faq-heading">Frequently asked questions</h2>
          <Accordion type="single" collapsible className="credits-info-faq">
            {CREDITS_FAQ.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger className="text-[15px] font-semibold text-[#111] hover:no-underline">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-[14px] leading-relaxed text-[#555]">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <p className="mt-6 text-center text-[14px] text-[#555]">
            Full ledger &amp; XP table:{" "}
            <Link to="/ggaming/credit-history" className="credits-info-accent underline-offset-2 hover:underline">
              Credit history
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}