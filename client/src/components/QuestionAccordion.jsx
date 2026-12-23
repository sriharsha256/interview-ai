import { useState } from 'react';

export default function QuestionAccordion({ questions }) {
  const [openIndex, setOpenIndex] = useState(0);

  if (!questions || questions.length === 0) {
    return <p className="muted">No questions in this section.</p>;
  }

  return (
    <div className="accordion">
      {questions.map((item, index) => {
        const open = openIndex === index;
        return (
          <div key={`${item.question}-${index}`} className={`accordion-item${open ? ' open' : ''}`}>
            <button
              type="button"
              className="accordion-header"
              aria-expanded={open}
              onClick={() => setOpenIndex(open ? -1 : index)}
            >
              <span>{index + 1}. {item.question}</span>
              <span aria-hidden="true">{open ? '−' : '+'}</span>
            </button>
            {open && (
              <div className="accordion-body">
                {item.whyAsked && <p><strong>Why they ask:</strong> {item.whyAsked}</p>}
                {item.hint && <p><strong>Hint:</strong> {item.hint}</p>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
