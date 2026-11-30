import { useEffect } from "react";
import { CampaignPlanner } from "../components/CampaignPlanner";
import { VideoPreview } from "../components/VideoPreview";

export function Pricing() {
  useEffect(() => {
    function redirectRegistration() {
      if (window.location.hash === "#registration")
        window.location.replace("register/");
    }
    redirectRegistration();
    window.addEventListener("hashchange", redirectRegistration);
    return () => window.removeEventListener("hashchange", redirectRegistration);
  }, []);

  return (
    <>
      <div className="pricing-page">
        <section className="campaign-heading wrap">
          <span className="eyebrow">CAB SCREEN ADVERTISING · HYDERABAD</span>
          <h1>Plan your campaign</h1>
          <p>
            Choose how many times your ad plays each day and how long your
            campaign runs. Get an estimated budget before you start.
          </p>
        </section>
        <CampaignPlanner />
        <VideoPreview />
      </div>
      <section
        className="wrap section tight"
        aria-labelledby="pricing-note-title"
      >
        <div className="callout">
          <h3 id="pricing-note-title">Before you book</h3>
          <p>
            Your estimate is not a booking. Taxes and final placement details
            are confirmed at checkout, and scheduling is subject to availability.
            When you register your ad, select your video again: files chosen for
            this preview are not transferred.
          </p>
          <a className="button" href="register/">
            Register your ad
          </a>
        </div>
      </section>
    </>
  );
}
