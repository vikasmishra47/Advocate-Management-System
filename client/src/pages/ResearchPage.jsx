import { useSearchParams } from 'react-router-dom';
import ResearchNav from '../components/ResearchNav';
import JudgmentSearchPanel from '../components/JudgmentSearchPanel';

export default function ResearchPage() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const court = params.get('court') || '';

  return (
    <>
      <div className="section-header">
        <h2 className="section-title">Legal research</h2>
      </div>
      <ResearchNav />
      <p className="caveat">
        Official court portals open in a new tab unless that court has been verified for direct, public PDF
        access — then you can read, highlight, and download the judgment in the app. LegalHelp does not bypass
        CAPTCHA or scrape gated search forms. Headnotes, relevance ranking, and citation graphs stay off until
        a research data subscription is configured.
      </p>
      <JudgmentSearchPanel initialQuery={q} initialCourt={court} showHistory />
    </>
  );
}
