import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { DEFAULT_FAQS } from '../../utils/faq';
import RichContent from '../common/RichContent';

export default function FaqSection({
  items,
  showHeading = true,
  showViewAll = false,
  idPrefix = 'faq',
}) {
  const [openFaq, setOpenFaq] = useState(0);
  const faqList = items && items.length > 0 ? items : DEFAULT_FAQS;

  return (
    <>
      {showHeading && (
        <div className="section-head">
          <div>
            <span className="section-eyebrow">FAQ</span>
            <h2>Frequently Asked Questions</h2>
            <p>Answers about publishing workflows, draft protection, themes, and architecture.</p>
          </div>
          {showViewAll && (
            <Link to="/faqs" className="btn btn-secondary">
              <span>View FAQs Page</span>
              <ArrowRight size={15} />
            </Link>
          )}
        </div>
      )}

      <div className="faq-list">
        {faqList.map((item, idx) => {
          const isOpen = openFaq === idx;
          return (
            <div key={item.q} className={`faq-item ${isOpen ? 'open' : ''}`}>
              <button
                type="button"
                className="faq-trigger"
                aria-expanded={isOpen}
                aria-controls={`${idPrefix}-panel-${idx}`}
                onClick={() => setOpenFaq(isOpen ? -1 : idx)}
              >
                <span>{item.q}</span>
                <ChevronDown size={18} className="faq-chevron" />
              </button>
              {isOpen && (
                <div id={`${idPrefix}-panel-${idx}`} className="faq-answer">
                  <RichContent content={item.a} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
