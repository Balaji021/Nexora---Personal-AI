import React, { useState } from 'react';

export const Calculator: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');

  const handlePress = (val: string) => {
    if (val === 'C') {
      setDisplay('0');
      setExpression('');
      return;
    }
    if (val === '=') {
      try {
        // eslint-disable-next-line no-eval
        const res = eval(expression); // Safe enough for this specific sandbox context
        setDisplay(String(res));
        setExpression(String(res));
      } catch (e) {
        setDisplay('Error');
      }
      return;
    }

    if (display === '0' && !isNaN(Number(val))) {
      setDisplay(val);
      setExpression(val);
    } else {
      setDisplay(expression + val);
      setExpression(expression + val);
    }
  };

  const buttons = [
    'C', '(', ')', '/',
    '7', '8', '9', '*',
    '4', '5', '6', '-',
    '1', '2', '3', '+',
    '0', '.', '=', ''
  ];

  return (
    <div className="flex items-center justify-center h-full">
      <div className="bg-slate-800 p-6 rounded-2xl shadow-2xl w-80 border border-slate-700">
        <div className="mb-4 bg-slate-900 p-4 rounded-xl text-right">
           <div className="text-slate-400 text-xs h-4">{expression}</div>
           <div className="text-3xl font-mono text-white overflow-hidden">{display}</div>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {buttons.map((btn, idx) => (
            btn ? (
              <button
                key={idx}
                onClick={() => handlePress(btn)}
                className={`h-12 rounded-lg font-bold transition ${
                  ['C', '=', '/', '*', '-', '+'].includes(btn) 
                  ? 'bg-indigo-600 text-white hover:bg-indigo-500' 
                  : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                } ${btn === '=' ? 'col-span-2 w-full' : ''}`}
              >
                {btn}
              </button>
            ) : <div key={idx} />
          ))}
        </div>
      </div>
    </div>
  );
};