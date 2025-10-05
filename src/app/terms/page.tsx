
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

export default function TermsOfServicePage() {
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
            <CardTitle className="text-4xl font-extrabold tracking-tight">Terms of Service</CardTitle>
            <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </CardHeader>
          <CardContent className="space-y-6 text-card-foreground/90 leading-relaxed">
            <section>
              <h2 className="text-2xl font-bold mb-2">1. Acceptance of Terms</h2>
              <p>By accessing or using the FessUp! application (the "Service"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you may not use the Service. These Terms apply to all visitors, users, and others who access or use the Service.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">2. User Conduct and Responsibilities</h2>
              <p>You are solely responsible for your conduct and any content you submit, post, and display on the FessUp! service. You agree to abide by the following rules of conduct:</p>
              <ul className="list-disc list-inside space-y-2 mt-2 pl-4">
                <li><strong>No Personal Information:</strong> Do not post personally identifiable information about yourself or others. This includes, but is not limited to, full names, phone numbers, addresses, social media handles, or any information that could be used to identify an individual.</li>
                <li><strong>No Harassment or Bullying:</strong> You may not engage in harassment, bullying, intimidation, or hate speech. Content that targets individuals or groups with abuse, threats, or insults is strictly prohibited.</li>
                <li><strong>No Illegal Activities:</strong> Do not use the Service for any unlawful purpose or to promote illegal activities.</li>
                <li><strong>No Spam or Misleading Content:</strong> Do not post spam, advertisements, or other commercial solicitations.</li>
                <li><strong>Respect Intellectual Property:</strong> Do not post content that infringes on the intellectual property rights of others.</li>
                <li><strong>Appropriate Content:</strong> While FessUp! is a space for open expression, content that is excessively graphic, violent, or sexually explicit may be removed at our discretion.</li>
              </ul>
              <p className="mt-2">Violation of these rules may result in the removal of your content and/or suspension or termination of your account.</p>
            </section>
            
            <section>
              <h2 className="text-2xl font-bold mb-2">3. Content and Anonymity</h2>
              <p>While we provide a platform for anonymous confessions, your account is linked to your content on our backend systems. This is necessary to provide features like "My Confessions." We will not publicly reveal your identity, but true anonymity is not guaranteed. Please refer to our <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link> for details on data handling.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">4. Content Ownership and Rights</h2>
              <p>You retain ownership of the content you create and post on FessUp!. However, by posting content, you grant us a worldwide, non-exclusive, royalty-free license to use, reproduce, display, and distribute your content within the context of operating and promoting the Service.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">5. Moderation and Enforcement</h2>
              <p>We reserve the right, but not the obligation, to monitor and review all content posted to the Service. We may remove any content and suspend or terminate any account at our sole discretion, without notice, for conduct that we believe violates these Terms or is otherwise harmful to our community.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">6. Disclaimers and Limitation of Liability</h2>
              <p>The Service is provided "as is" and "as available" without warranties of any kind. We do not guarantee the accuracy, completeness, or usefulness of any information on the Service and you rely on such information at your own risk. To the fullest extent permitted by law, FessUp! and its affiliates will not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of or related to your use of the Service.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">7. Changes to Terms</h2>
              <p>We reserve the right to modify these Terms at any time. We will notify you of any changes by posting the new Terms on this page. Your continued use of the Service after any such change constitutes your acceptance of the new Terms.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-2">8. Contact Us</h2>
              <p>If you have any questions about these Terms, please contact us at: <a href="mailto:terms@fessup.app" className="text-primary hover:underline">terms@fessup.app</a></p>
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
