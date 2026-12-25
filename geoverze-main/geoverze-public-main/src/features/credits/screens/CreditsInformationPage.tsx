import { Link, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  Coins,
  Crown,
  ListChecks,
  Medal,
  Swords,
  Users,
} from "lucide-react";

import { CREDIT_RULES } from "@/features/progression/data/credits";
import { usePricingCatalog } from "@/features/pricing/hooks/usePricingCatalog";
import { useStoreCreditsState } from "@/features/store/lib/useStoreCredits";

import {
  CREDITS_EARN_HEADING,
  CREDITS_EARN_INTRO,
  CREDITS_IMPORTANT_RULES,
  CREDITS_MEMBERSHIP_POINTS,
  CREDITS_MULTIPLAYER_EXPLANATION,
  CREDITS_MULTIPLAYER_PLACEMENTS,
  CREDITS_PAGE_TAGLINE,
  CREDITS_PVP_NOTE,
  CREDITS_SOLO_QUIZ_NOTE,
  CREDITS_SOLO_QUIZ_POINTS,
  CREDITS_USAGE_POINTS,
} from "../data/creditsInformationContent";

import "../styles/credits-information.css";

function pvpAwards() {
  const first = CREDIT_RULES.find((r) => r.id === "first");
  const repeat = CREDIT_RULES.find((r) => r.id === "repeat");
  return {
    newOpponent: first?.award ?? "+5 Credits",
    rematch: repeat?.award ?? "+1 Credit",
  };
}

export function CreditsInformationPage() {
  const router = useRouter();
  const { balance, signedIn, authReady } = useStoreCreditsState();
  const { plans } = usePricingCatalog();
  const membershipGrants = plans.filter((plan) => plan.monthlyCreditGrant > 0);
  const { newOpponent, rematch } = pvpAwards();

  return (
    <div id="gvrze-credits-info" className="gvrze-content-page min-h-[60vh]">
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

        <div className="credits-info-balance-card credits-info-balance-card--hero">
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

        <header className="credits-info-intro">
          <h2>{CREDITS_EARN_HEADING}</h2>
          <p>{CREDITS_EARN_INTRO}</p>
        </header>

        <div className="credits-info-grid">
          <article className="credits-info-tile">
            <div className="credits-info-tile__icon" aria-hidden>
              <Swords className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <h3>PvP Duel Rewards</h3>
            <ul className="credits-info-awards">
              <li>
                <span>Win against a new opponent</span>
                <strong>{newOpponent}</strong>
              </li>
              <li>
                <span>Beat the same opponent again this month</span>
                <strong>{rematch}</strong>
              </li>
            </ul>
            <p className="credits-info-tile__note">{CREDITS_PVP_NOTE}</p>
          </article>

          <article className="credits-info-tile">
            <div className="credits-info-tile__icon" aria-hidden>
              <Users className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <h3>Multiplayer Rewards</h3>
            <ul className="credits-info-awards credits-info-awards--podium">
              {CREDITS_MULTIPLAYER_PLACEMENTS.map((row) => (
                <li key={row.place}>
                  <span>{row.place}</span>
                  <strong>{row.award}</strong>
                </li>
              ))}
            </ul>
            <p className="credits-info-tile__body">{CREDITS_MULTIPLAYER_EXPLANATION}</p>
          </article>

          <article className="credits-info-tile">
            <div className="credits-info-tile__icon" aria-hidden>
              <ListChecks className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <h3>Solo Quiz Rewards</h3>
            <ul className="credits-info-bullets">
              {CREDITS_SOLO_QUIZ_POINTS.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="credits-info-tile__note">{CREDITS_SOLO_QUIZ_NOTE}</p>
          </article>

          <article className="credits-info-tile">
            <div className="credits-info-tile__icon" aria-hidden>
              <Crown className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <h3>Membership Rewards</h3>
            <ul className="credits-info-bullets">
              {CREDITS_MEMBERSHIP_POINTS.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {membershipGrants.length > 0 ? (
              <ul className="credits-info-awards credits-info-awards--compact">
                {membershipGrants.map((plan) => (
                  <li key={plan.id}>
                    <span>{plan.name}</span>
                    <strong>
                      {plan.monthlyCreditGrant.toLocaleString("en-IN")} / month
                    </strong>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="credits-info-tile__body">
              <Link to="/pricing" className="credits-info-inline-link">
                View plans on Pricing
              </Link>
            </p>
          </article>
        </div>

        <section className="credits-info-rules" aria-labelledby="credits-rules-heading">
          <div className="credits-info-rules__head">
            <Medal className="h-5 w-5" strokeWidth={1.6} aria-hidden />
            <h2 id="credits-rules-heading">Important Rules</h2>
          </div>
          <ul className="credits-info-bullets credits-info-bullets--rules">
            {CREDITS_IMPORTANT_RULES.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        <section className="credits-info-section credits-info-section--usage" aria-labelledby="credits-use-heading">
          <h2 id="credits-use-heading">Where to spend credits</h2>
          <div className="credits-info-usage-row">
            {CREDITS_USAGE_POINTS.map((point) => (
              <article key={point.id} className="credits-info-usage-card">
                <h3>{point.title}</h3>
                <p>{point.description}</p>
              </article>
            ))}
          </div>
          <p className="credits-info-footer-link">
            Full ledger:{" "}
            <Link to="/ggaming/credit-history" className="credits-info-inline-link">
              Credit history
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}