const QuestionCard = ({ question, index, selectedOption, onSelect }) => {
  const options = [
    { label: 'A', text: question.option_a },
    { label: 'B', text: question.option_b },
    { label: 'C', text: question.option_c },
    { label: 'D', text: question.option_d },
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#111629] p-5 shadow-xl sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-xs font-semibold text-violet-300 tabular-nums">
          Q{index + 1}
        </span>
      </div>
      <h2 className="text-base font-semibold leading-relaxed text-slate-100 sm:text-lg">
        {question.question}
      </h2>

      <div className="mt-5 space-y-3">
        {options.map((opt) => {
          const isSelected = selectedOption === opt.label;
          return (
            <label
              key={opt.label}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 text-sm transition ${
                isSelected
                  ? 'border-violet-500 bg-violet-600/20 text-white ring-1 ring-violet-500/40'
                  : 'border-white/10 bg-[#090B16] text-slate-200 hover:border-white/25'
              }`}
            >
              <input
                type="radio"
                name={`question-${question.id}`}
                value={opt.label}
                checked={isSelected}
                onChange={() => onSelect(opt.label)}
                className="sr-only"
              />
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                  isSelected ? 'bg-violet-600 text-white' : 'bg-[#19213A] text-slate-300'
                }`}
              >
                {opt.label}
              </span>
              <span>{opt.text}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
};

export default QuestionCard;
