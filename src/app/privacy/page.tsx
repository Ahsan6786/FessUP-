
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
       <header className="py-4 border-b">
            <div className="container mx-auto px-4 flex justify-between items-center">
                <Link href="/" className="text-2xl font-bold text-foreground tracking-wider">FessUp!</Link>
                <Button asChild variant="outline">
                    <Link href="/">Back to Home</Link>
                </Button>
            </div>
        </header>
      <main className="container mx-auto max-w-4xl px-4 py-12">
        <Card>
          <CardHeader>
            <CardTitle className="text-4xl font-extrabold tracking-tight">Privacy Policy</CardTitle>
            <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </CardHeader>
          <CardContent className="space-y-6 text-card-foreground/90 leading-relaxed">
            <section>
              <h2 className="text-2xl font-bold mb-2">Introduction</h2>
              <p>Welcome to FessUp! ("we," "our," or "us"). We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our anonymous college confession application (the "Service"). Please read this privacy policy carefully. If you do not agree with the terms of this privacy policy, please do not access the service.</p>
            </section>
            
            <section>
              <h2 className="text-2xl font-bold mb-2">1. Information We Collect</h2>
              <p>We may collect information about you in a variety of ways. The information we may collect via the Service includes:</p>
              <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
                <li><strong>Account Information:</strong> To create an account, you provide an email address and password. We also associate your account with your selected college and assign you a unique user ID and an anonymous display ID (e.g., "Mystry12345").</li>
                <li><strong>User-Generated Content:</strong> We collect the confessions you post, the likes you give, the bookmarks you save, and any other content you generate on the Service. While your confessions are posted under your anonymous ID, this content is linked to your actual user account in our backend system to enable functionality like "My Confessions".</li>
                <li><strong>Technical Data:</strong> We automatically collect certain information when you access the Service, such as your IP address, browser type, operating system, and access times. This data is used for security, analytics, and service maintenance.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">2. How We Use Your Information</h2>
              <p>Having accurate information about you permits us to provide you with a smooth, efficient, and customized experience. Specifically, we may use information collected about you via the Service to:</p>
              <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
                <li>Create and manage your account.</li>
                <li>Display your confessions anonymously on your college-specific feed.</li>
                <li>Enable features like "My Confessions" and "My Bookmarks" by linking content to your user ID.</li>
                <li>Operate the token and referral system.</li>
                <li>Monitor and analyze usage and trends to improve your experience with the Service.</li>
                <li>Prevent fraudulent transactions, monitor against theft, and protect against criminal activity.</li>
                <li>Enforce our Terms of Service and maintain the safety and integrity of our community.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">3. Anonymity and Data Disclosure</h2>
              <p>Your privacy and anonymity are at the core of FessUp!. Here’s how we handle it:</p>
              <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
                <li><strong>Public Anonymity:</strong> Your real email address and user ID are never displayed publicly. All your activity (confessions, comments) is shown using your randomly generated anonymous ID.</li>
                <li><strong>No Sale of Data:</strong> We will not sell your personal data to third parties.</li>
                <li><strong>Law Enforcement:</strong> We may disclose your information if required to do so by law or in the good faith belief that such action is necessary to (i) comply with a legal obligation, (ii) protect and defend our rights or property, (iii) act in urgent circumstances to protect the personal safety of users of the Service or the public, or (iv) protect against legal liability. We will attempt to limit any disclosure to the necessary minimum.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">4. Data Security</h2>
              <p>We use administrative, technical, and physical security measures to help protect your personal information. We use industry-standard services like Firebase Authentication and Firestore Security Rules to secure your data. While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable, and no method of data transmission can be guaranteed against any interception or other type of misuse.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">5. Your Data Rights</h2>
              <p>You have the right to access, update, or delete your account information. You can manage your confessions and bookmarks directly within the app. If you wish to permanently delete your account, please contact us at the email address below. Please note that for security and integrity reasons, we may retain certain data as required by law or for legitimate business purposes.</p>
            </section>

            <section>
                <h2 className="text-2xl font-bold mb-2">6. Children's Privacy</h2>
                <p>Our service is not intended for individuals under the age of 13. We do not knowingly collect personal information from children under 13. If we become aware that a child under 13 has provided us with personal information, we will take steps to delete such information.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">7. Changes to This Privacy Policy</h2>
              <p>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page. You are advised to review this Privacy Policy periodically for any changes. Changes to this Privacy Policy are effective when they are posted on this page.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">8. Contact Us</h2>
              <p>If you have any questions about this Privacy Policy, please contact us at: <a href="mailto:privacy@fessup.app" className="text-primary hover:underline">privacy@fessup.app</a></p>
            </section>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

// Simple button for the header
function Button({ children, ...props }: React.ComponentProps<typeof Link> & { variant?: 'outline' | 'default' }) {
  return (
    <Link {...props} className="inline-block bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-md text-sm font-medium transition-colors">
      {children}
    </Link>
  )
}
