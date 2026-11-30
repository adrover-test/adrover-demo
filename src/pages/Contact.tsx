import { EnquiryForm } from "../components/EnquiryForm";
export function Contact() {
  return (
    <>
      <section className="campaign-heading wrap">
        <h1>Contact us</h1>
        <p>Tell us about your campaign and send an enquiry to our team.</p>
      </section>
      <section className="wrap section tight contact-content">
        <div className="split">
          <div>
            <h2>Your next campaign</h2>
            <p className="muted">
              Use the form to share your campaign plans with our team.
            </p>
            <div className="contacts">
              <article className="contact-card">
                <span className="pending">CONTACT PENDING</span>
                <h3>Call Adrover</h3>
                <span className="placeholder">[Add business phone number]</span>
                <p>Business hours: [to be confirmed].</p>
              </article>
              <article className="contact-card">
                <span className="pending">CONTACT PENDING</span>
                <h3>Business email</h3>
                <span className="placeholder">
                  [Add verified business email]
                </span>
                <p>
                  For campaign briefs, creative requirements and quotations.
                </p>
              </article>
              <article className="contact-card">
                <span className="pending">HYDERABAD FOCUS</span>
                <h3>Service city</h3>
                <span className="placeholder">Hyderabad, Telangana, India</span>
                <p>Office / meeting address: [to be added].</p>
              </article>
            </div>
            <div className="callout" style={{ marginTop: "23px" }}>
              <strong>Prefer to plan first?</strong>
              <br />
              Explore an illustrative cost and playback estimate, then bring
              those numbers into your enquiry.
              <br />
              <a
                className="text-link"
                href="pricing.html#planner"
                style={{ marginTop: "11px" }}
              >
                Open the campaign planner →
              </a>
            </div>
          </div>
          <EnquiryForm />
        </div>
      </section>
      <section className="wrap section tight" id="launch-notes">
        <div className="callout">
          <h3>What happens next</h3>
          <p>
            Send your brief, confirm available options and review a quote
            before booking.
          </p>
          <p className="fine">
            Contact details, Privacy and Terms, and campaign commitments are
            pending confirmation.
          </p>
        </div>
      </section>
    </>
  );
}
