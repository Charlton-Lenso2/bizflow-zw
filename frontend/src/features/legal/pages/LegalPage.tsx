import { Link, useLocation } from "react-router-dom";

const OPERATOR = "Charlton Lenso, operator and developer of BizFlow ZW";
const EMAIL = "lensocharlton63@gmail.com";
const VERSION = "1.0";
const EFFECTIVE_DATE = "7 December 2026";

type SectionData = { title: string; paragraphs: string[] };

function Section({ title, paragraphs }: SectionData) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="text-sm leading-7 text-slate-600 dark:text-slate-300">
          {paragraph}
        </p>
      ))}
    </section>
  );
}

const privacySections: SectionData[] = [
  {
    title: "1. Who operates BizFlow",
    paragraphs: [
      `${OPERATOR} is responsible for operating the BizFlow ZW service. For privacy questions or requests, contact ${EMAIL}.`,
      "Businesses using BizFlow decide why they collect information about their customers, suppliers and employees. Those businesses remain responsible for having an appropriate lawful basis, providing required notices and using that information appropriately.",
    ],
  },
  {
    title: "2. Information we process",
    paragraphs: [
      "Depending on the features used, BizFlow may process account information such as names, email addresses, authentication identifiers and profile details; business information such as business names, addresses, contact details and branding; and operational information such as products, prices, inventory, sales, payments, customer accounts, credit balances, packaging records and reports.",
      "We may also process staff names, roles and permissions, information entered into the AI assistant, and technical or diagnostic information needed to operate and secure the service.",
      "Do not enter passwords, national identity numbers, payment-card details or other highly sensitive information into free-text fields or AI prompts unless a feature specifically requires it and you are authorised to provide it.",
    ],
  },
  {
    title: "3. How information is used",
    paragraphs: [
      "Information is used to create and secure accounts, provide business-management features, record transactions, calculate stock and account balances, generate reports, respond to support requests, maintain and improve the service, prevent misuse and meet applicable legal obligations.",
      "BizFlow does not sell personal information or use business records for advertising profiling.",
    ],
  },
  {
    title: "4. AI assistant and Google Gemini",
    paragraphs: [
      "When you use the AI assistant, your question, relevant conversation history and relevant business context may be sent to Google's Gemini service to generate a response. Supported requests may retrieve relevant business records, including sales summaries, inventory status, customer balances and packaging balances.",
      "Only submit information you are authorised to provide. AI responses may be incomplete or inaccurate. Check them against original business records before making financial, stock or customer decisions.",
      "Google processes information under its own applicable terms and privacy documentation. BizFlow does not make guarantees in this policy about Google's internal retention, model-training or data-location practices.",
    ],
  },
  {
    title: "5. Service providers and sharing",
    paragraphs: [
      "The current BizFlow implementation uses Supabase for authentication and database services, Vercel for application hosting and deployment, and Google Gemini when the AI assistant is used. These providers may process information as needed to provide their services.",
      "Information may also be disclosed where required by law, to respond to valid legal process, to protect users or the service, or as part of a legally permitted business transfer. We do not otherwise share business records with unrelated third parties for their own marketing.",
    ],
  },
  {
    title: "6. Storage, security and retention",
    paragraphs: [
      "Information is stored and processed using the infrastructure configured for BizFlow. We use application and infrastructure access controls, but no internet service can guarantee absolute security.",
      "We retain information for as long as reasonably needed to provide the service, maintain business records, resolve disputes, enforce agreements and comply with legal obligations. Retention periods may differ by record type.",
      "Account or business closure and deletion requests are subject to technical constraints, other users' rights, backups and applicable legal record-retention requirements. Some records may need to be retained where the law requires it.",
    ],
  },
  {
    title: "7. Your privacy rights",
    paragraphs: [
      "Subject to applicable law, individuals may have rights to be informed about processing, request access to personal information, seek correction of inaccurate information, object to or restrict certain processing, and request deletion where applicable. Individuals may also raise complaints with the relevant Zimbabwean data-protection authority.",
      `To make a request about information BizFlow controls, email ${EMAIL}. We may need to verify your identity. If a business using BizFlow entered the information, contact that business first. We may need the business owner's involvement to respond.`,
    ],
  },
  {
    title: "8. Children",
    paragraphs: [
      "BizFlow is a business operations service and is not designed for children. Do not create an account or submit a child's personal information unless legally authorised and necessary for a legitimate business purpose.",
    ],
  },
  {
    title: "9. Changes and contact",
    paragraphs: [
      "We may update this policy as the service or applicable law changes. The current version and effective date will be displayed here. Material changes may be communicated through the service where appropriate.",
      `Privacy contact: ${OPERATOR}. Email: ${EMAIL}.`,
    ],
  },
];

const termsSections: SectionData[] = [
  {
    title: "1. Agreement",
    paragraphs: [
      `These terms are between you and ${OPERATOR} ("BizFlow", "we" or "us"). By creating an account or using BizFlow ZW, you agree to these terms and the Privacy Policy. If you use BizFlow for a business, you confirm that you are authorised to accept these terms for that business.`,
    ],
  },
  {
    title: "2. The service",
    paragraphs: [
      "BizFlow provides business-management tools that may include product and inventory records, point-of-sale workflows, customer accounts, credit and payment tracking, packaging records, reports and an AI assistant. Features may change as the service develops.",
      "BizFlow is a management tool, not a bank, payment processor, tax authority, accounting firm or legal adviser. Unless expressly stated otherwise, receipts generated by BizFlow are non-fiscal operational records. They are not ZIMRA fiscal tax invoices or proof of fiscalisation.",
    ],
  },
  {
    title: "3. Accounts and access",
    paragraphs: [
      "You must provide accurate account information, keep your sign-in credentials confidential and promptly notify us if you suspect unauthorised access. You are responsible for activity carried out through your account and for managing staff roles and permissions in your business workspace.",
      "Remove access for staff who no longer need it and ensure that people using the service are authorised.",
    ],
  },
  {
    title: "4. Business data and your responsibilities",
    paragraphs: [
      "You and your business retain your rights in information and records you enter into BizFlow. You permit BizFlow to host, process, transmit and display that information as reasonably necessary to provide, secure and support the service in accordance with the Privacy Policy.",
      "You are responsible for the accuracy and legality of your records; obtaining required permissions and notices before entering personal information about customers or staff; maintaining appropriate independent records and backups; checking reports and AI-generated outputs; and complying with applicable laws.",
    ],
  },
  {
    title: "5. Acceptable use",
    paragraphs: [
      "You must not use BizFlow unlawfully, infringe another person's rights, upload malicious code, attempt unauthorised access, interfere with the service, bypass security controls or misuse personal information. You must not reverse engineer or exploit the service except where applicable law permits.",
    ],
  },
  {
    title: "6. AI features",
    paragraphs: [
      "AI features provide assistance based on the question and business context made available to them. They can produce errors, omit relevant information or misunderstand a request. Verify outputs against source records. AI output is not professional financial, legal, tax or accounting advice.",
    ],
  },
  {
    title: "7. Availability and changes",
    paragraphs: [
      "We aim to keep BizFlow available and reliable, but do not guarantee uninterrupted or error-free access. Maintenance, outages, connectivity, third-party services or events outside our reasonable control may affect availability. We may modify, suspend or discontinue features and will provide notice where reasonably practicable.",
    ],
  },
  {
    title: "8. Fees and third-party services",
    paragraphs: [
      "If paid plans or fees are introduced, applicable prices, billing periods and cancellation terms will be presented before you are charged. Third-party services used with BizFlow may have their own terms and privacy policies.",
    ],
  },
  {
    title: "9. Suspension and termination",
    paragraphs: [
      "We may restrict or suspend access where reasonably necessary to protect the service, users or data, investigate suspected misuse, comply with law or address a material breach of these terms. You may stop using BizFlow and contact us about account closure or deletion, subject to the Privacy Policy and applicable retention requirements.",
    ],
  },
  {
    title: "10. Intellectual property",
    paragraphs: [
      "BizFlow and its software, branding, design and documentation are owned by or licensed to the operator and protected by applicable intellectual-property laws. These terms give you a limited, non-exclusive right to use the service for your business while you comply with these terms. They do not transfer ownership of the software to you.",
    ],
  },
  {
    title: "11. Disclaimers and liability",
    paragraphs: [
      "To the extent permitted by law, BizFlow is provided on an available-service basis. We do not warrant that it will meet every business requirement or that records, calculations, reports or AI outputs will always be complete or error-free. Maintain independent records and verify important transactions.",
      "Nothing in these terms excludes rights or liability that cannot lawfully be excluded under applicable Zimbabwean law. To the extent permitted by law, the operator is not liable for indirect or consequential loss or decisions made without checking BizFlow outputs.",
    ],
  },
  {
    title: "12. Governing law and changes",
    paragraphs: [
      "These terms are governed by the laws of Zimbabwe, subject to mandatory legal protections that apply. We may update these terms as BizFlow evolves. The current version and effective date will be displayed here. If you do not agree with an update, stop using the service.",
      `Questions about these terms: ${EMAIL}.`,
    ],
  },
];

export function LegalPage() {
  const location = useLocation();
  const isPrivacy = location.pathname === "/privacy";
  const sections = isPrivacy ? privacySections : termsSections;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 dark:bg-slate-950 sm:py-16">
      <article className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <Link to="/" className="text-sm font-semibold text-blue-600 hover:underline">BizFlow ZW</Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Version {VERSION} · Effective {EFFECTIVE_DATE}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {isPrivacy ? "Privacy Policy" : "Terms of Service"}
        </h1>
        <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
          {isPrivacy
            ? "This policy explains how BizFlow ZW collects, uses, stores and shares information when you use the service."
            : "These terms govern your access to and use of BizFlow ZW. Please read them before creating an account or using the service."}
        </p>
        <div className="mt-10 space-y-8">
          {sections.map((section) => <Section key={section.title} {...section} />)}
        </div>
        <footer className="mt-10 border-t border-slate-200 pt-6 text-sm dark:border-slate-800">
          <nav className="flex flex-wrap gap-4">
            <Link to="/privacy" className="text-blue-600 hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="text-blue-600 hover:underline">Terms of Service</Link>
            <a href={`mailto:${EMAIL}`} className="text-blue-600 hover:underline">Contact</a>
          </nav>
          <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
            This is an initial service policy and is not a substitute for review by a Zimbabwe-qualified legal professional.
          </p>
        </footer>
      </article>
    </main>
  );
}
