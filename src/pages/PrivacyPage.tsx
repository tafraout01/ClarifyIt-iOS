import { Link } from 'react-router-dom'
import '../styles/legal.css'

export default function PrivacyPage() {
  return (
    <div className="legal-page">
      <header>
        <Link to="/" className="legal-back">
          <span className="material-symbols-outlined">arrow_back</span>
          Back
        </Link>
        <div>
          <h1>Privacy Policy</h1>
          <p className="legal-meta">Effective Date: October 25, 2025</p>
        </div>
      </header>

      <section className="legal-section">
        <p>
          Welcome to ClarifyIt (“we”, “our”, or “us”). We are committed to protecting your privacy. This Privacy Policy
          explains how we collect, use, disclose, and safeguard your information when you use our application (the
          “Service”).
        </p>
      </section>

      <section className="legal-section">
        <h2>1. Information We Collect</h2>
        <p>We collect information that is essential to providing and improving our Service. This includes:</p>
        <ul>
          <li>
            <strong>Account Information:</strong> When you register, we collect your name, email address, and
            authentication credentials.
          </li>
          <li>
            <strong>User-Generated Content:</strong> We collect and process the documents, text, images, audio files, and
            math problems you upload or input into the Service (&quot;Your Content&quot;). This is necessary to provide
            the core functionality, such as generating summaries, quizzes, and solutions.
          </li>
          <li>
            <strong>Payment Information:</strong> For subscription services, we use third-party payment processors
            (e.g., Apple App Store, Google Play Billing). We do not collect or store your full payment card details
            ourselves.
          </li>
          <li>
            <strong>Usage &amp; Diagnostics Data:</strong> We log pseudonymous analytics events (for example, which
            features are used, whether an analysis/chat/math action succeeded or failed, and subscription attempts). These
            events never include the actual content you upload or type; they only capture high-level metadata needed to
            understand reliability and improve the experience.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>2. How We Use Your Information</h2>
        <p>Your information is used for the following purposes:</p>
        <ul>
          <li>
            <strong>To Provide and Maintain the Service:</strong> We use Your Content to generate AI-powered summaries,
            quizzes, flashcards, and math solutions. We use your account information to manage your access and
            subscription.
          </li>
          <li>
            <strong>To Improve the Service:</strong> We analyze anonymized usage events (stored in Supabase) to
            understand which features are helpful, diagnose reliability issues, and prioritize enhancements. Analytics does
            not include your raw notes, chat transcripts, or other personal content.
          </li>
          <li>
            <strong>AI Model Processing:</strong> To provide our core features, Your Content is sent to third-party
            Artificial Intelligence service providers for processing. These providers are
            contractually obligated to handle your data securely and do not have permission to use your data for
            training their models or for any purpose other than providing the service to us.
          </li>
          <li>
            <strong>Communication:</strong> We may use your email to send important service updates, security alerts, or
            support messages.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>3. Data Sharing and Disclosure</h2>
        <p>We do not sell your personal information. We may share your information only in the following circumstances:</p>
        <ul>
          <li>
            <strong>With Service Providers:</strong> We share information with third-party vendors that help us operate
            our Service, such as Supabase (authentication, storage, and analytics infrastructure), our Hostinger VPS
            infrastructure, AI service providers, and payment processors. These vendors are bound by strict data
            protection terms, and analytics data remains within our Supabase environment—it is not sold or shared with
            outside parties.
          </li>
          <li>
            <strong>For Legal Reasons:</strong> We may disclose your information if required by law, subpoena, or other
            legal process, or if we believe in good faith that disclosure is necessary to protect our rights, your
            safety, or the safety of others.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Data Security</h2>
        <p>
          We implement commercially reasonable administrative, technical, and physical security measures to protect your
          information from unauthorized access, use, or disclosure. However, no internet-based service can be 100%
          secure, and we cannot guarantee absolute security.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Data Retention</h2>
        <p>
          We retain your personal information for as long as your account is active or as needed to provide you with the
          Service. You can delete your account and associated data at any time by contacting our support.
        </p>
        <p>
          Analytics events are retained only for the time necessary to evaluate feature usage and reliability trends.
          Aggregated statistics may be stored longer, but they never contain your uploaded content or personally
          identifiable information.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. Your Rights and Choices</h2>
        <p>
          You have the right to access, update, or delete your personal information. You can manage most of your
          information through your account settings or by contacting us directly at <a href="mailto:info@clarifyit.app">info@clarifyit.app</a>.
        </p>
      </section>

      <section className="legal-section">
        <h2>7. Children&apos;s Privacy</h2>
        <p>
          The Service is not intended for individuals under the age of 13. We do not knowingly collect personal
          information from children under 13. If we become aware that we have, we will take steps to delete such
          information.
        </p>
      </section>

      <section className="legal-section">
        <h2>8. Changes to This Policy</h2>
        <p>
          We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new
          policy on this page and updating the &quot;Effective Date&quot; at the top.
        </p>
      </section>

      <section className="legal-section">
        <h2>9. Contact Us</h2>
        <p>
          If you have any questions about this Privacy Policy, please contact us at:{' '}
          <a href="mailto:info@clarifyit.app">info@clarifyit.app</a>
        </p>
      </section>
    </div>
  )
}

