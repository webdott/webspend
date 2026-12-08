import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo.tsx';

const CONTACT = 'web.uchechukwu@gmail.com';
const UPDATED = '8 December 2026';

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · WebSpend`;
    return () => {
      document.title = 'WebSpend';
    };
  }, [title]);

  return (
    <div className="legal">
      <article className="legal__body">
        <Link to="/" className="wordmark">
          <Logo size={28} />
          WebSpend
        </Link>
        <h1>{title}</h1>
        <p className="muted small">Last updated {UPDATED}</p>
        {children}
        <nav className="legal__links small">
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms of service</Link>
          <Link to="/">Open WebSpend</Link>
        </nav>
      </article>
    </div>
  );
}

const contact = <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;

export function Privacy() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        WebSpend is a personal spending tracker. It reads bank alert emails in your Gmail inbox and
        turns them into a list of your transactions. This policy explains what WebSpend collects,
        why, and what you can do about it. It covers the website at spend.webdotuchechukwu.com and
        the WebSpend apps for iPhone and Mac.
      </p>

      <h2>What WebSpend collects</h2>
      <ul>
        <li>
          <strong>Your Google account email address</strong>, to know who you are when you sign in.
        </li>
        <li>
          <strong>Permission to read your Gmail inbox</strong> (the read-only Gmail scope). WebSpend
          keeps the access tokens Google issues so it can check for new alerts while you are away.
        </li>
        <li>
          <strong>Bank alert emails, and only those.</strong> WebSpend only asks Gmail for messages
          from the banks it supports (currently OPay, Moniepoint, GTBank and Grey), and only for
          banks you have switched on, and only messages that arrived after you switched them on. For
          each of those messages it stores the sender, subject, time received and text, and the
          transaction it read from them. It never reads, stores or looks at any other email.
        </li>
        <li>
          <strong>What you enter yourself</strong>: transactions you add or edit, categories, the
          names and account numbers of your accounts, a monthly budget, display settings, and any
          files you import.
        </li>
        <li>
          <strong>A sign-in session.</strong> The website sets one cookie, <code>ws_session</code>,
          that keeps you signed in. The apps store the same kind of token on your device. WebSpend
          does not use advertising or analytics cookies or trackers.
        </li>
      </ul>

      <h2>How your Google data is used</h2>
      <p>
        WebSpend uses Gmail access for one purpose: finding bank alert emails and reading the
        transactions in them, so it can show you your income and spending. It never sends, changes
        or deletes email. It does not use your Google data for advertising, does not sell it, does
        not use it to train AI or machine learning models, and does not let any person read it. The
        only exceptions are when you ask for help with a specific message, when security requires
        it, or when the law requires it.
      </p>
      <p>
        WebSpend&apos;s use and transfer of information received from Google APIs adheres to the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>

      <h2>Who else handles your data</h2>
      <p>
        WebSpend does not sell or share your data with anyone. It runs on a small number of service
        providers that store and serve it for WebSpend and nothing else: Render, which hosts the
        website and server, and Supabase, which hosts the database. Exchange rates come from a
        public rates service, and no information about you is sent to it. Data travels over
        encrypted connections (HTTPS).
      </p>

      <h2>How long it is kept</h2>
      <p>
        Your data is kept while you use WebSpend, so your history stays complete. If Google stops
        letting WebSpend read your inbox, WebSpend deletes its stored Google access and signs you
        out. You can delete individual transactions, categories and accounts in the app at any time.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>
          You can remove WebSpend&apos;s access to your Google account at any time at{' '}
          <a href="https://myaccount.google.com/permissions">myaccount.google.com/permissions</a>.
          WebSpend then stops reading your inbox.
        </li>
        <li>
          To get a copy of your data, export it from the app. To have your account and all its data
          deleted, email {contact}. Deletion is completed within 30 days.
        </li>
      </ul>

      <h2>Children</h2>
      <p>WebSpend is not meant for anyone under 18 and does not knowingly collect their data.</p>

      <h2>Changes</h2>
      <p>
        If this policy changes, the new version will be posted here with a new date. A change to how
        your Google data is used will not take effect until you have been told about it.
      </p>

      <h2>Contact</h2>
      <p>Questions about this policy or your data: {contact}.</p>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage title="Terms of service">
      <p>
        These terms apply when you use WebSpend: the website at spend.webdotuchechukwu.com and the
        WebSpend apps for iPhone and Mac. By signing in you agree to them. If you do not agree, do
        not use WebSpend.
      </p>

      <h2>What WebSpend does</h2>
      <p>
        WebSpend reads bank alert emails in the Gmail inbox you connect and turns them into a list
        of transactions, totals and categories. How your data is handled is set out in the{' '}
        <Link to="/privacy">privacy policy</Link>.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>
          You sign in with your own Google account, and you may only connect an inbox you are
          allowed to read.
        </li>
        <li>You are responsible for keeping your Google account and your devices secure.</li>
        <li>
          You must not misuse WebSpend. That includes trying to reach other people&apos;s data,
          interfering with the service or overloading it, or using it for anything unlawful.
        </li>
      </ul>

      <h2>Not financial advice</h2>
      <p>
        WebSpend shows figures taken from your bank&apos;s emails and from what you enter. Banks
        sometimes change their emails, skip them or send them late, and exchange rates are
        estimates. So the figures may be incomplete or wrong. Check anything important with your
        bank. Nothing in WebSpend is financial, tax or legal advice.
      </p>

      <h2>The service</h2>
      <p>
        WebSpend is a personal project, provided free of charge &quot;as is&quot; and &quot;as
        available&quot;, without warranties of any kind. It may change, pause or stop. Where you
        can, export your data so you have your own copy.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, WebSpend and the person who runs it are not liable for
        indirect or consequential losses, or for decisions made on the strength of figures shown in
        WebSpend. Nothing in these terms limits liability that cannot be limited by law.
      </p>

      <h2>Ending your use</h2>
      <p>
        You can stop at any time by signing out and removing WebSpend&apos;s access to your Google
        account. To have your data deleted, email {contact}. Access may be suspended for anyone who
        breaks these terms.
      </p>

      <h2>Changes and law</h2>
      <p>
        These terms may be updated. The current version is always on this page, with its date. They
        are governed by the laws of the Federal Republic of Nigeria.
      </p>

      <h2>Contact</h2>
      <p>Questions about these terms: {contact}.</p>
    </LegalPage>
  );
}
