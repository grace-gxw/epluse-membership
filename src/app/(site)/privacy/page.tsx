export const metadata = { title: 'Privacy · E+E' }

// Draft. It only states what this app does with data; E+E still has to check it and fill in how to reach them.
export default function PrivacyPage() {
  return (
    <div className="wrap pgx acc ac-narrow ac-text">
      <h1 className="sf">Privacy</h1>
      <p>This page says what the E+E Members Club app keeps about you and why.</p>
      <section><h2>What we keep</h2>
        <ul>
          <li><b>Your phone number</b>, to sign you in and to reach you about an order.</li>
          <li><b>Your name</b>, so the outlet can call you when your order is ready.</li>
          <li><b>Your email and birthday</b>, only if you fill them in. The birthday is used for your birthday reward.</li>
          <li><b>Your orders, receipts, points and stamps</b>, so your balance is right and you can look things up.</li>
        </ul>
      </section>
      <section><h2>Who sees it</h2>
        <ul>
          <li>Staff of the outlet where you order see your name, phone number and that order. When you show your code at the counter, they also see your points and stamps.</li>
          <li>E+E management sees the orders of all outlets.</li>
          <li>Midtrans handles online payments. It gets your name, phone number and the amount. We never see or keep your card or e-wallet details.</li>
          <li>We do not sell your data.</li>
        </ul>
      </section>
      <section><h2>On your device</h2><p>The app keeps your sign-in and what is in your bag on your phone or computer. It uses no advertising trackers.</p></section>
      <section><h2>Change or remove it</h2><p>You can change your name, email and birthday under My details. To have your account removed, ask at any E+E outlet. Orders stay in our books without your name and phone number.</p></section>
    </div>
  )
}
